# Quick Task: Re-scrape Competitor Sources - Research

**Researched:** 2026-03-28
**Domain:** Firecrawl web scraping + Sanity CMS bulk import
**Confidence:** HIGH

## Summary

The existing scraper (`scripts/scrape-sources.ts`) discovered URLs but extracted zero content -- all fields (name, description, highlights, itinerary, images, price) are empty across all 3 sources. The script used `batchScrape` with JSON extraction schemas but the data came back blank, likely due to Firecrawl API issues at scrape time or the sites requiring JavaScript rendering.

The re-scrape needs to: (1) install `@mendable/firecrawl-js` (not currently in package.json despite being imported by the existing script), (2) scrape ~115 individual detail pages with structured extraction, (3) transform to Sanity document format, (4) import to a staging dataset, (5) verify, (6) swap to production.

**Primary recommendation:** Use `batchScrape` with `formats: [{type: "json", schema: zodSchema}]` for structured extraction. Import to Sanity via `client.transaction().createOrReplace()` batches of 10 documents with `deferred` visibility. Use `sanity dataset create staging` for safe testing.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Both sites**: Scrape Indochina (tours) + VietnamEscape (tours + cruises)
- Deduplicate by location + duration + attractions when overlap found, keeping the richer listing
- Filter out category/listing pages (already identified ~36 from VietnamEscape)
- **Store URLs only**: Save source image URLs in a metadata field on each Sanity doc; mainImage/gallery stay empty; temporary adapter may be needed for rendering
- **Staging dataset first**: Import to separate Sanity dataset, verify in Studio, then swap to production

### Claude's Discretion
- Scraping approach (Firecrawl extract vs crawl vs batchScrape)
- Content normalization rules (reuse from scrape-sources.ts)
- Region mapping logic (reuse from smart-match-tours.ts)
- Schema for storing source image URLs

### Deferred Ideas (OUT OF SCOPE)
- Batch-upload images to Sanity assets (separate future task)
</user_constraints>

## Firecrawl Approach: Use `batchScrape` with JSON extraction

**Confidence: HIGH** (verified via official docs)

### Why `batchScrape` over `extract` or `crawl`

| Method | Use Case | Verdict |
|--------|----------|---------|
| `batchScrape` | Scrape a known list of URLs with structured extraction | **Best fit** -- we already have URL lists |
| `extract` | AI-powered extraction from wildcard URL patterns | Overkill, more credits, less control |
| `crawl` | Follow links from a seed URL | Already used to discover URLs; not needed again |
| `scrape` | Single page | Too slow for 115+ pages |

The existing scraper already uses `batchScrape` with the right pattern. The issue was likely that:
1. The scrape ran but extraction returned empty (Firecrawl LLM failed to parse the page structure)
2. The `formats` option syntax may have changed between Firecrawl SDK versions

### Recommended approach

```typescript
// Install: pnpm add -D @mendable/firecrawl-js
import FirecrawlApp from "@mendable/firecrawl-js"

const app = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY })

// For tours - batch scrape with structured extraction
const result = await app.batchScrape(tourUrls, {
  formats: ["json", "markdown"],  // Get BOTH: structured + raw markdown fallback
  jsonOptions: {
    schema: TourExtractSchema,    // Zod schema
    prompt: "Extract tour details..."
  }
})

// Check: result.data[i].json for structured data
// Fallback: result.data[i].markdown for raw content if json is empty
```

**Key insight:** Request `markdown` format alongside `json` as a fallback. If structured extraction fails for a page, the raw markdown can be parsed manually or with a local LLM pass.

### Firecrawl not installed

`@mendable/firecrawl-js` is NOT in package.json (neither dependencies nor devDependencies) and NOT in node_modules. The existing scraper references it but it must have been installed transiently. Need: `pnpm add -D @mendable/firecrawl-js`.

Current latest version: **4.18.0** (verified via npm registry).

### API format note (SDK v4.x vs existing code)

The existing scraper uses this format (may be outdated):
```typescript
formats: [{ type: "json" as const, schema: TourExtractSchema, prompt: "..." }]
```

The current Firecrawl docs show:
```typescript
formats: ["json", "markdown"],
jsonOptions: { schema: zodSchema, prompt: "..." }
```

Verify the actual SDK v4 API when installing. Both patterns may work but the newer format is preferred.

## Content Extraction Schemas

### Tour schema (maps to tour + tourTranslation)

```typescript
const TourExtractSchema = z.object({
  name: z.string().describe("Full tour name"),
  price: z.number().optional().describe("Price in USD"),
  durationDays: z.number().optional().describe("Number of days"),
  durationString: z.string().optional().describe("Duration e.g. '5 Days / 4 Nights'"),
  description: z.string().optional().describe("Short description, 1-3 sentences"),
  highlights: z.array(z.string()).optional().describe("Key highlights or features"),
  includes: z.array(z.string()).optional().describe("What is included"),
  excludes: z.array(z.string()).optional().describe("What is NOT included"),
  images: z.array(z.string()).optional().describe("All image URLs on the page"),
  itinerary: z.array(z.object({
    dayNumber: z.number(),
    title: z.string(),
    description: z.string(),
    meals: z.string().optional(),
    accommodation: z.string().optional(),
  })).optional().describe("Day-by-day itinerary"),
  groupSize: z.string().optional().describe("Group size range"),
  rating: z.number().optional().describe("Star rating out of 5"),
  reviewCount: z.number().optional().describe("Number of reviews"),
})
```

### Cruise schema (maps to cruise + cruiseTranslation)

```typescript
const CruiseExtractSchema = z.object({
  name: z.string().describe("Cruise ship name"),
  description: z.string().optional().describe("Short description"),
  fullDescription: z.string().optional().describe("Full detailed description"),
  duration: z.string().optional().describe("e.g. '2 Days / 1 Night'"),
  location: z.string().optional().describe("Ha Long Bay, Lan Ha Bay, or Bai Tu Long Bay"),
  launchYear: z.number().optional().describe("Year the ship launched"),
  cabinCount: z.number().optional().describe("Total number of cabins"),
  price: z.number().optional().describe("Starting price in USD"),
  rating: z.number().optional().describe("Star rating"),
  guests: z.string().optional().describe("Max guests capacity"),
  images: z.array(z.string()).optional().describe("All cruise/ship image URLs"),
  cabinTypes: z.array(z.object({
    name: z.string(),
    description: z.string().optional(),
    images: z.array(z.string()).optional(),
    price: z.number().optional(),
    size: z.string().optional(),
    amenities: z.array(z.string()).optional(),
  })).optional().describe("Cabin categories with details"),
  inclusions: z.array(z.string()).optional().describe("What is included"),
  exclusions: z.array(z.string()).optional().describe("What is not included"),
  itinerary: z.array(z.object({
    dayTitle: z.string(),
    dayDescription: z.string().optional(),
    activities: z.array(z.object({
      time: z.string(),
      activity: z.string(),
    })).optional(),
  })).optional().describe("Day-by-day schedule with timed activities"),
})
```

### Realistically extractable fields

| Field | Indochina (WooCommerce) | VietnamEscape |
|-------|------------------------|---------------|
| name | HIGH | HIGH |
| price | MEDIUM (may be in VND) | HIGH |
| description | HIGH | HIGH |
| highlights | MEDIUM | HIGH |
| includes/excludes | MEDIUM | HIGH |
| itinerary | MEDIUM | HIGH |
| images | HIGH | HIGH |
| rating | LOW | MEDIUM |
| cabin types (cruises) | N/A | HIGH |
| duration | HIGH (from slug/title) | HIGH |

## Source Site Structure & Page Counts

### Indochina Today Travel
- **URL pattern:** `indochinatodaytravel.com/product/{slug}/`
- **Detail pages found:** 35 (all have sourceUrls, zero content extracted)
- **Platform:** WooCommerce (WordPress)
- **Content type:** All tours

### VietnamEscape Tours
- **URL pattern (tours):** `vietnamescapetours.com/tours/{slug}.html`
- **Total URLs found:** 112
- **Category pages:** ~32 (filtered by smart-match-tours.ts CATEGORY_PATTERNS)
- **Detail pages:** ~80
- **Content type:** Tours only

### VietnamEscape Cruises
- **URL pattern:** `vietnamescapetours.com/cruise/halong-bay-cruises/{slug}`
- **URLs found:** 3 (but these are category pages, NOT detail pages!)
- **Problem:** The `map()` call on the listing page only found 3 sub-categories, not individual cruise detail pages
- **Fix needed:** Need to crawl deeper or use a different seed URL to discover actual cruise detail pages (e.g., `vietnamescapetours.com/cruise/` with broader includePaths)

### Total pages to scrape
- Indochina tours: **35 pages**
- VietnamEscape tours: **~80 pages** (after filtering categories)
- VietnamEscape cruises: **unknown** (need URL discovery first, probably 20-40 cruise detail pages)
- **Estimated total: ~135-155 pages**

## Sanity Staging Dataset

**Confidence: HIGH** (verified via Sanity docs + CLI confirmed available)

### Create staging dataset
```bash
# Sanity CLI v6.2.0 is installed
npx sanity dataset create staging
# or with visibility:
npx sanity dataset create staging --visibility public
```

### Import workflow
```bash
# 1. Script generates NDJSON file
# 2. Import via CLI (handles references automatically)
npx sanity dataset import ./scripts/output/sanity-import.ndjson staging --replace

# 3. Verify in Studio by pointing at staging dataset
# Set NEXT_PUBLIC_SANITY_DATASET=staging in .env.local

# 4. When verified, copy to production (requires Business plan)
# OR: export + import
npx sanity dataset export staging staging-export.tar.gz --no-assets
npx sanity dataset import staging-export.tar.gz production --replace
```

### Alternative: Direct API import (more control)
```typescript
import { createClient } from "next-sanity"

const client = createClient({
  projectId, dataset: "staging", apiVersion: "2024-01-01",
  token: apiToken, useCdn: false,
})

// Batch via transactions (10 docs per transaction)
const BATCH_SIZE = 10
for (let i = 0; i < docs.length; i += BATCH_SIZE) {
  const batch = docs.slice(i, i + BATCH_SIZE)
  const tx = client.transaction()
  for (const doc of batch) {
    tx.createOrReplace(doc)
  }
  await tx.commit({ visibility: "deferred" })
  // Throttle: max 25 req/sec
  await sleep(200)
}
```

### Rate limits
- **25 requests/second** max for Sanity API
- **Transactions batch multiple mutations** into one request
- **`visibility: "deferred"`** bypasses real-time indexing -- fastest for bulk import
- With 10 docs per transaction + 200ms delay: ~50 docs/sec effective throughput

## Sanity Document Structure for Import

### Image URL storage approach (per CONTEXT.md decision)

Add a `sourceImageUrls` field to the import data. Since this field does not exist in the schema, two options:

1. **Add to schema** (recommended): Add `sourceImageUrls` array field to both `tour` and `cruise` schemas. Simple, queryable, visible in Studio.
2. **Store in metadata**: Use a separate `_type: "tourSourceMeta"` document linking to the tour. Cleaner schema but more complex queries.

**Recommendation:** Option 1 -- add `sourceImageUrls: string[]` to tour.ts and cruise.ts schemas. Mark as hidden or read-only in Studio. Temporary field removed after image upload task.

### Document ID strategy

Use deterministic IDs based on source + slug for idempotent imports:
```typescript
const tourId = `imported-tour-${source}-${slug}`
const translationId = `imported-tourTranslation-${source}-${slug}-en`
```

This enables `createOrReplace` to be safely re-run without duplicating documents.

### Tour parent document
```typescript
{
  _id: "imported-tour-indochina-hanoi-city-tour",
  _type: "tour",
  internalName: "Hanoi City Tour",
  slug: { _type: "slug", current: "hanoi-city-tour" },
  region: "hanoi",  // from smart-match-tours.ts region mapping
  destinations: ["Hanoi"],
  countries: ["Vietnam"],
  tourType: "private",
  durationDays: 1,
  price: 65,
  rating: 4.5,
  sourceImageUrls: ["https://source.com/img1.jpg", "https://source.com/img2.jpg"],
}
```

### Tour translation document
```typescript
{
  _id: "imported-tourTranslation-indochina-hanoi-city-tour-en",
  _type: "tourTranslation",
  tour: { _type: "reference", _ref: "imported-tour-indochina-hanoi-city-tour" },
  language: "en",
  name: "Hanoi City Tour",
  description: "...",
  duration: "1 Day",
  highlights: ["..."],
  includes: ["..."],
  excludes: ["..."],
  itinerary: [{ _key: "day-1", _type: "day", dayNumber: 1, title: "...", description: "..." }],
}
```

## Common Pitfalls

### Pitfall 1: Firecrawl extraction returns empty
**What goes wrong:** LLM-based extraction silently returns empty objects when page structure is unusual or JavaScript-heavy.
**How to avoid:** Request `markdown` alongside `json`. If `json` is empty, fall back to manual parsing of the markdown. Log and count empty extractions.

### Pitfall 2: VietnamEscape cruise URLs not discovered
**What goes wrong:** The current `map()` call only found 3 category pages, not actual cruise detail pages.
**How to avoid:** Use `crawl()` with broader `includePaths` to discover cruise detail page URLs first, then batch scrape them.

### Pitfall 3: Sanity reference ordering
**What goes wrong:** tourTranslation references tour._id -- if tour doesn't exist yet, import fails.
**How to avoid:** CLI import handles this automatically (weak refs). For API import: create all tour parent docs first, then all translations.

### Pitfall 4: Duplicate slugs across sources
**What goes wrong:** Both Indochina and VietnamEscape may have tours for the same destination with similar slugs.
**How to avoid:** Prefix imported slugs with source or use deduplication from smart-match-tours.ts. The CONTEXT.md specifies: deduplicate by location + duration + attractions, keeping the richer listing.

### Pitfall 5: Sanity array items need `_key`
**What goes wrong:** Array items (itinerary, highlights, cabinTypes) in Sanity require a `_key` field. Omitting it causes import errors.
**How to avoid:** Generate unique `_key` for every array item: `_key: \`day-\${i}\`` or use `nanoid()`.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Sanity CLI | Dataset management | Yes | 6.2.0 | -- |
| next-sanity | API client | Yes | 12.1.1 | -- |
| @mendable/firecrawl-js | Web scraping | **No** | -- | Must install: `pnpm add -D @mendable/firecrawl-js` |
| FIRECRAWL_API_KEY | Firecrawl auth | Check .env.local | -- | Cannot scrape without it |
| SANITY_API_TOKEN | Sanity write | Check .env.local | -- | Cannot import without it |
| zod | Schema validation | Yes | 4.3.6 | -- |

**Missing dependencies:**
- `@mendable/firecrawl-js` must be installed before scraping

## Sources

### Primary (HIGH confidence)
- [Firecrawl Batch Scrape Docs](https://docs.firecrawl.dev/features/batch-scrape) - API parameters, structured extraction
- [Firecrawl Extract Docs](https://docs.firecrawl.dev/features/extract) - Schema-based extraction comparison
- [Sanity Importing Data](https://www.sanity.io/docs/content-lake/importing-data) - NDJSON format, CLI import, rate limits
- [Sanity Dataset CLI](https://www.sanity.io/docs/cli-reference/cli-datasets) - create, export, import, copy commands
- [Sanity Batch Mutations](https://www.sanity.io/answers/best-practices-for-creating-updating-multiple-documents-in-sanity-using-js-client-and-p-throttle) - Transaction batching, throttling

### Secondary (MEDIUM confidence)
- [Sanity Staging/Production Workflow](https://www.sanity.io/answers/creating-and-switching-between-production-and-staging-datasets-in-sanity--and-utilizing-data-between-them-) - Dataset switching patterns

## Metadata

**Confidence breakdown:**
- Firecrawl approach: HIGH - verified via official docs, existing code as reference
- Sanity import: HIGH - verified via official docs, CLI confirmed available
- Content extraction schemas: HIGH - mapped directly from existing Sanity schema files
- Source page counts: MEDIUM - based on existing scraped URL lists, cruise count needs rediscovery

**Research date:** 2026-03-28
**Valid until:** 2026-04-15 (Firecrawl SDK may change rapidly)
