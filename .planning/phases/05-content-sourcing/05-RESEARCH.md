# Phase 5: Content Sourcing - Research

**Researched:** 2026-03-25
**Domain:** Web scraping (Firecrawl), Sanity CMS mutations, image upload pipeline, AI-assisted translation
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**D-01 — Scraping Tool:** Firecrawl SDK (`@mendable/firecrawl-js`) for bulk content extraction. API key already configured in `.env.local` (`FIRECRAWL_API_KEY`). Firecrawl handles JS-rendered content, pagination, and returns clean structured data.

**D-02 — Validation Approach:** Playwright validation pass after Firecrawl extraction — randomly sample 10-20 items and compare scraped data against live pages to confirm accuracy. Standalone Playwright script in `scripts/`.

**D-03 — Content Sources (all content from all sources):**
- `indochinatodaytravel.com/product-category/vietnam-daily-tours/` — new daily tours
- `vietnamescapetours.com/tours` — enrichment data for existing tours
- `vietnamescapetours.com/cruise/halong-bay-cruises` — enrichment data for existing cruises (cabin types, photos, descriptions)

**D-04 — Photo Handling:** Full Sanity upload — all scraped images downloaded and uploaded via `client.assets.upload('image', buffer)`. LQIP auto-generated. No external URL references.

**D-05 — Content Matching:** Confidence-scored matching — script generates match candidates with similarity scores. Auto-match high confidence, flag low confidence for human review. Output to `scripts/output/match-candidates.json`.

**D-06 — Field-level merge control:** When a match is found, each field specifies fill (gap only), overwrite, or skip. Human reviews field-level decisions before import runs.

**D-07 — No schema extensions:** Daily tours from indochinatodaytravel map directly to existing `tour` + `tourTranslation` parent+child schema.

**D-08 — Import English + AI-draft Vietnamese:** Import English content for all new/enriched entries. AI-draft Vietnamese translations using Google AI SDK (`@google/generative-ai`).

**D-09 — zh/ko/ja get English fallback:** No translations for these locales in this phase. Existing `translationJoin` GROQ pattern handles fallback automatically.

**D-10 — Deterministic Sanity document IDs:** Derived from source URL or slug. Import script is idempotent — safe to re-run without creating duplicates.

**D-11 — Pipeline order:** scrape (Firecrawl) → validate sample (Playwright) → generate match candidates → human review mapping → import with field-level merge → verify rendering.

### Claude's Discretion
- Firecrawl configuration (crawl depth, rate limiting, output format)
- Confidence score threshold for auto-match vs flag-for-review
- Mapping file format (JSON vs CSV)
- Vietnamese AI translation prompt design and quality checks
- Image download concurrency and error handling

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CONT-01 | New tours/destinations ingested from external source into Sanity CMS, rendering correctly across all pages and locales | Firecrawl scrape → Sanity createOrReplace pipeline; existing GROQ queries already handle new documents automatically; photo upload via client.assets.upload |
</phase_requirements>

---

## Summary

This phase ingests content from three external sources into Sanity CMS via a scripted pipeline. The indochinatodaytravel.com source provides new daily tour documents that map cleanly to the existing `tour` + `tourTranslation` schema. The vietnamescapetours.com sources provide enrichment data for existing tours and cruises — filling gaps in cabin types, photos, and descriptions without replacing existing content.

The core technical challenge is the two-workstream design: creation (new tour documents from source 1) and enrichment (patch existing documents from sources 2 and 3). Both require the same Firecrawl scrape → image download → Sanity write pattern, but the enrichment workstream adds a matching step that must be human-reviewed before execution.

The pipeline is designed for idempotency (deterministic IDs) and safety (dry-run default, backup before commit). All scripts follow the established `scripts/` pattern: `pnpm exec tsx scripts/script-name.ts`, dotenv loading from `.env.local`, `--commit` flag to execute, `--dry-run` to preview.

**Primary recommendation:** Build three focused scripts — `scrape-sources.ts` (Firecrawl extraction), `generate-match-candidates.ts` (fuzzy match Sanity docs against scraped data), and `import-content.ts` (idempotent upsert with field-level merge) — wired in sequence. Playwright validation is a fourth standalone script for spot-checking.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@mendable/firecrawl-js` | 4.17.0 (latest) | Web scraping with JS rendering, image extraction, pagination | Locked decision D-01; handles WooCommerce dynamic pages and vietnamescapetours.com JS-rendered pages |
| `@sanity/client` | 7.20.0 (installed via `sanity` package) | Sanity mutations: `createOrReplace`, `assets.upload`, `transaction` | Already used by all existing migration scripts via `next-sanity` |
| `@google/generative-ai` | 0.24.1 (installed) | Vietnamese AI translation via Gemini | Locked decision D-08; already in package.json |
| `sharp` | 0.34.5 (installed) | Image buffer processing before Sanity upload | Already in devDependencies for LQIP work |
| `dotenv` | 17.3.1 (installed) | Load `.env.local` in script context | Used by all existing migration scripts |
| `tsx` | 4.21.0 (installed) | Run TypeScript scripts directly | Standard project runner: `pnpm exec tsx scripts/...` |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `node:https` / `node-fetch` | built-in | Download image buffers from scraped URLs | During image pipeline step; `https.get()` or native `fetch()` (Node 24 has fetch built-in) |
| `@playwright/test` | 1.58.2 (installed) | Spot-check validation against live pages | D-02: standalone validation script after Firecrawl extraction |
| `fs/promises` | built-in | Write JSON output files to `scripts/output/` | Match candidates, import manifests (gitignored) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Firecrawl crawl() | Playwright scrape | Playwright is harder to scale; Firecrawl handles JS rendering and pagination automatically; locked as D-01 |
| Google AI translation | Manual translation | Manual is higher quality; locked D-08 for speed — content team can revise |
| Deterministic IDs from slug | UUID | UUIDs break idempotency; deterministic enables safe re-runs |

**Installation (Firecrawl SDK not yet in package.json):**
```bash
pnpm add @mendable/firecrawl-js
```

All other dependencies are already installed.

**Version verification (run before writing scripts):**
```bash
npm view @mendable/firecrawl-js version
```
Verified: 4.17.0 as of 2026-03-25.

---

## Architecture Patterns

### Recommended Script Structure
```
scripts/
├── scrape-sources.ts              # Firecrawl extraction → scripts/output/scraped-{source}.json
├── validate-scrape-sample.ts      # Playwright spot-check (10-20 items)
├── generate-match-candidates.ts   # Fuzzy match scraped vs Sanity → match-candidates.json
├── import-content.ts              # Idempotent upsert with field-level merge
└── output/                        # Gitignored generated files
    ├── scraped-indochina.json
    ├── scraped-vietnamescape-tours.json
    ├── scraped-vietnamescape-cruises.json
    └── match-candidates.json
```

### Pattern 1: Firecrawl Crawl + Scrape
**What:** Use `map()` to discover all product URLs, then `batchScrapeUrls()` to extract structured data from each.
**When to use:** Any JS-rendered product listing (all three sources).

```typescript
// Source: https://docs.firecrawl.dev/features/crawl
import FirecrawlApp from "@mendable/firecrawl-js"

const app = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY! })

// Step 1: Discover all product URLs
const mapResult = await app.mapUrl("https://indochinatodaytravel.com/product-category/vietnam-daily-tours/", {
  limit: 100,
  includeSubdomains: false,
})
const productUrls = (mapResult.links ?? []).filter(u => u.includes("/product/"))

// Step 2: Batch scrape with structured extraction
const scrapeResult = await app.batchScrapeUrls(productUrls, {
  formats: ["markdown", "html"],
  // For structured extraction (costs 4 credits/page):
  // jsonOptions: { schema: TourSchema, prompt: "Extract tour details" }
})
```

### Pattern 2: Firecrawl Structured Extraction
**What:** Use `jsonOptions` with a schema to get clean structured output per page.
**When to use:** When field mapping is complex (e.g., extracting itinerary day-by-day, inclusions list).

```typescript
// Source: https://docs.firecrawl.dev/features/scrape
import { z } from "zod"

const TourExtractSchema = z.object({
  name: z.string(),
  price: z.number().optional(),
  durationDays: z.number().optional(),
  description: z.string().optional(),
  highlights: z.array(z.string()).optional(),
  includes: z.array(z.string()).optional(),
  excludes: z.array(z.string()).optional(),
  images: z.array(z.string()).optional(),
})

const result = await app.scrapeUrl(url, {
  formats: ["json"],
  jsonOptions: {
    schema: TourExtractSchema,
    prompt: "Extract tour product details from this WooCommerce product page",
  },
})
const data = result.json as z.infer<typeof TourExtractSchema>
```

### Pattern 3: Deterministic Sanity IDs (Idempotency)
**What:** Derive document `_id` from source URL slug so re-running the script upserts, not duplicates.
**When to use:** ALL new document creation (locked D-10).

```typescript
// Convention: tour-{slug} for parent, tour-{slug}-en for English translation
function makeTourId(slug: string): string {
  return `tour-${slug.replace(/[^a-z0-9-]/gi, "-").toLowerCase()}`
}
function makeTourTranslationId(slug: string, locale: string): string {
  return `tour-${slug.replace(/[^a-z0-9-]/gi, "-").toLowerCase()}-${locale}`
}

// Usage with createOrReplace (idempotent upsert)
await client.createOrReplace({
  _id: makeTourId(slug),
  _type: "tour",
  slug: { _type: "slug", current: slug },
  internalName: tourName,
  // ... other fields
})
```

### Pattern 4: Sanity Image Upload with LQIP
**What:** Download image buffer and upload to Sanity asset pipeline. LQIP is auto-generated by Sanity.
**When to use:** All scraped images (locked D-04).

```typescript
// Source: @sanity/client v7 docs + existing scripts pattern
import { createClient } from "next-sanity"
import * as https from "node:https"

async function downloadBuffer(url: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    https.get(url, (res) => {
      res.on("data", (chunk: Buffer) => chunks.push(chunk))
      res.on("end", () => resolve(Buffer.concat(chunks)))
      res.on("error", reject)
    }).on("error", reject)
  })
}

async function uploadImageToSanity(imageUrl: string, client: ReturnType<typeof createClient>) {
  const buffer = await downloadBuffer(imageUrl)
  const asset = await client.assets.upload("image", buffer, {
    filename: imageUrl.split("/").pop() ?? "image.jpg",
    contentType: "image/jpeg",
  })
  // Returns: { _id, _type: "sanity.imageAsset", url, metadata: { lqip, ... } }
  return {
    _type: "image" as const,
    asset: { _type: "reference" as const, _ref: asset._id },
  }
  // LQIP fetched later via GROQ: mainImage.asset->metadata.lqip
}
```

### Pattern 5: Vietnamese AI Translation via Gemini
**What:** Use `generateContent()` from `@google/generative-ai` to draft Vietnamese translations.
**When to use:** All new tour names, descriptions, highlights, includes, excludes (locked D-08).

```typescript
// Source: @google/generative-ai v0.24.1 — GoogleGenerativeAI class (NOT GoogleGenAI)
import { GoogleGenerativeAI } from "@google/generative-ai"

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!)
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })

async function translateToVietnamese(text: string): Promise<string> {
  const prompt = `You are a professional travel content translator for a Vietnam travel agency.
Translate the following English text to Vietnamese (natural, friendly tone for travelers).
Return ONLY the translated text, no explanations.

Text: ${text}`

  const result = await model.generateContent(prompt)
  return result.response.text().trim()
}
```

**Key note:** The class to use is `GoogleGenerativeAI` (not `GoogleGenAI` from the newer `@google/genai` package). The installed SDK v0.24.1 exports `GoogleGenerativeAI` with `getGenerativeModel()` → `generateContent()`.

### Pattern 6: Field-Level Merge for Enrichment
**What:** When enriching existing documents, only update fields according to a merge strategy: `fill` (gap only), `overwrite`, or `skip`.
**When to use:** Workstream 2 (tour/cruise enrichment from vietnamescapetours.com).

```typescript
type MergeStrategy = "fill" | "overwrite" | "skip"

interface FieldMergeRule {
  field: string
  strategy: MergeStrategy
}

// Example mapping config (human-reviewed before import)
const TOUR_ENRICHMENT_RULES: FieldMergeRule[] = [
  { field: "description", strategy: "fill" },     // fill gaps only
  { field: "highlights", strategy: "fill" },      // fill gaps only
  { field: "includes", strategy: "fill" },        // fill gaps only
  { field: "gallery", strategy: "overwrite" },    // replace with better photos
]

// Apply merge at import time
function applyMerge(existing: Record<string, unknown>, incoming: Record<string, unknown>, rules: FieldMergeRule[]) {
  const patch: Record<string, unknown> = {}
  for (const { field, strategy } of rules) {
    if (strategy === "skip") continue
    if (strategy === "overwrite" && incoming[field] !== undefined) {
      patch[field] = incoming[field]
    }
    if (strategy === "fill" && !existing[field] && incoming[field] !== undefined) {
      patch[field] = incoming[field]
    }
  }
  return patch
}
```

### Pattern 7: Confidence-Scored Matching
**What:** Compare scraped tour/cruise names against existing Sanity documents using string similarity.
**When to use:** Generating `match-candidates.json` for human review (D-05).

```typescript
// Simple normalized string similarity — no external library needed
function similarity(a: string, b: string): number {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim()
  const na = normalize(a)
  const nb = normalize(b)
  if (na === nb) return 1.0
  // Count common words
  const wordsA = new Set(na.split(/\s+/))
  const wordsB = new Set(nb.split(/\s+/))
  const intersection = [...wordsA].filter(w => wordsB.has(w)).length
  const union = new Set([...wordsA, ...wordsB]).size
  return intersection / union  // Jaccard similarity
}

// Threshold recommendations (Claude's discretion per CONTEXT.md):
const AUTO_MATCH_THRESHOLD = 0.85   // High confidence: auto-match
const FLAG_THRESHOLD = 0.40          // Low confidence: flag for review
// Below FLAG_THRESHOLD: no match proposed
```

### Anti-Patterns to Avoid

- **Streaming all images sequentially:** Use controlled concurrency (e.g., 3-5 concurrent downloads) to avoid rate limits and OOM issues. Never await each image before starting the next.
- **Firecrawl `crawlUrl()` without `includePaths`:** WooCommerce sites have many non-product URLs. Always filter with `includePaths: ["/product/"]` to avoid scraping category, tag, and cart pages.
- **Creating new `tourTranslation` without parent `tour` doc:** Sanity references require the parent to exist first. Create parents in one batch, then children.
- **Image `_ref` without verifying upload succeeded:** Always check `asset._id` is defined before writing the reference.
- **Translating into an array field one-by-one:** Batch translation items (highlights[], includes[]) in a single Gemini call to reduce API calls and cost.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| JS-rendered page extraction | Custom Playwright scraper | Firecrawl SDK | Handles pagination, rate limits, anti-bot detection; locked D-01 |
| Image LQIP generation | Sharp-based base64 blur | `client.assets.upload()` | Sanity auto-generates LQIP from uploaded assets; established project pattern |
| Text similarity for matching | Levenshtein distance library | Jaccard word-set similarity (inline) | Simple, no extra dependency, sufficient for name matching |
| Translation batching | Custom queue | Batch all strings per document in one Gemini prompt | Single API call per document is cheaper and faster |
| Sanity batch mutations | Individual `createOrReplace` calls | `client.transaction()` with BATCH_SIZE=200 | Established pattern from `migrate-tours-parent-child.ts` |
| Idempotency checks | Query-before-write | Deterministic IDs + `createOrReplace` | Upsert semantics handle both create and update; no extra round trip |

**Key insight:** Sanity's `createOrReplace` with deterministic IDs is the entire idempotency solution. Don't build custom "check if exists before creating" logic.

---

## Common Pitfalls

### Pitfall 1: Firecrawl `map()` Returns Non-Product URLs
**What goes wrong:** `mapUrl()` returns all discovered links including navigation, category, tag, and checkout pages.
**Why it happens:** WooCommerce sites have deep internal linking.
**How to avoid:** Filter `mapResult.links` to only `/product/` paths before batch scraping.
**Warning signs:** Result set is 10x larger than expected product count (34 products).

### Pitfall 2: Sanity `createOrReplace` Fails on `_type` Change
**What goes wrong:** If a document exists with `_type: "tour"` and you try to `createOrReplace` with `_type: "tourTranslation"` for the same `_id`, Sanity throws.
**Why it happens:** Sanity enforces `_type` immutability on existing documents.
**How to avoid:** Ensure parent IDs (`tour-{slug}`) and child IDs (`tour-{slug}-en`) are distinct and never collide. Parents never use locale suffixes.
**Warning signs:** Mutation errors mentioning "cannot change type".

### Pitfall 3: Image Downloads Timeout or Rate-Limit
**What goes wrong:** Downloading 100+ images sequentially times out; downloading concurrently triggers 429s on external sites.
**Why it happens:** Neither extreme (serial nor unbounded parallel) works for bulk image downloads.
**How to avoid:** Use a concurrency limiter (e.g., 3-5 concurrent). Process in batches of 10, pause 500ms between batches.
**Warning signs:** Network errors on image URLs, script stalling on step 3.

### Pitfall 4: Google AI SDK Wrong Class Name
**What goes wrong:** `import { GoogleGenAI } from "@google/generative-ai"` throws at runtime.
**Why it happens:** The newer `@google/genai` package uses `GoogleGenAI`. The installed package v0.24.1 uses the older class `GoogleGenerativeAI`.
**How to avoid:** Always import `GoogleGenerativeAI` from `@google/generative-ai`. Call `genAI.getGenerativeModel({ model: "gemini-1.5-flash" })` then `model.generateContent(prompt)`.
**Warning signs:** TypeError: GoogleGenAI is not a constructor.

### Pitfall 5: GROQ Queries Return No Results for New Tours
**What goes wrong:** Newly imported tours don't appear on listing pages.
**Why it happens:** `TOURS_QUERY` and `toursPaginatedQuery` have no filter restrictions — they return all `_type == "tour"` documents. However, if `mainImage` is missing, the LQIP GROQ projection (`"lqip": mainImage.asset->metadata.lqip`) returns null, which can cause rendering issues.
**How to avoid:** Ensure all imported tours have a `mainImage` uploaded to Sanity. Use the audit script pattern to validate before declaring import complete.
**Warning signs:** Tours appear in GROQ queries but product cards show broken images.

### Pitfall 6: Enrichment Overwrites Human-Curated Content
**What goes wrong:** Import script patches cruise `description` with scraped text, replacing manually-edited Sanity content.
**Why it happens:** `overwrite` strategy applied to fields that already have content.
**How to avoid:** Default enrichment strategy to `fill` (gap only) for all text fields. Only use `overwrite` for media (photos, gallery) where scraped content is clearly better.
**Warning signs:** Sanity Studio shows changed descriptions on previously-complete cruises.

### Pitfall 7: vietnamescapetours.com Is Fully JS-Rendered
**What goes wrong:** `WebFetch` or simple HTTP GET returns only CSS with no content — confirmed in research.
**Why it happens:** Single-page application or heavy JS rendering.
**How to avoid:** This is exactly why Firecrawl is used. Firecrawl handles JS rendering automatically. Do NOT attempt to parse raw HTML from this source.
**Warning signs:** Scraped output has zero tour names or all fields are empty.

### Pitfall 8: Slug Collisions Between Sources
**What goes wrong:** `indochinatodaytravel.com` source has a tour "Hanoi Day Tour" and an existing Sanity tour also has slug `hanoi-day-tour`. Import creates a duplicate.
**Why it happens:** Slug-based deterministic IDs assume uniqueness across sources.
**How to avoid:** The matching step (D-05) must run before the import step. Any high-confidence match means enrich the existing doc, NOT create a new one. Human review of `match-candidates.json` is the safety gate.
**Warning signs:** Sanity shows two tours with very similar names.

---

## Code Examples

### Script Boilerplate (follow existing pattern)
```typescript
// Source: scripts/migrate-tours-parent-child.ts, scripts/audit-cruise-content.ts
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import { createClient } from "next-sanity"
import { writeFileSync, mkdirSync } from "fs"
import { resolve } from "path"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const token = process.env.SANITY_API_TOKEN
const FIRECRAWL_KEY = process.env.FIRECRAWL_API_KEY

if (!projectId) { console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID"); process.exit(1) }
if (!token) { console.error("Missing SANITY_API_TOKEN"); process.exit(1) }
if (!FIRECRAWL_KEY) { console.error("Missing FIRECRAWL_API_KEY"); process.exit(1) }

const client = createClient({ projectId, dataset, apiVersion: "2024-01-01", useCdn: false, token })
const isDryRun = !process.argv.includes("--commit")
```

### Batch Mutations (200-doc limit per transaction)
```typescript
// Source: scripts/migrate-tours-parent-child.ts — established pattern
const BATCH_SIZE = 200
const batches = Math.ceil(docs.length / BATCH_SIZE)
for (let i = 0; i < batches; i++) {
  const batch = docs.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE)
  const tx = client.transaction()
  for (const doc of batch) tx.createOrReplace(doc)
  const result = await tx.commit()
  console.log(`Batch ${i + 1}/${batches}: txn ${result.transactionId}`)
}
```

### Region Assignment from Tour Name/Destinations
```typescript
// Map scraped destination strings to schema region values
// Valid values from tour.ts schema:
const REGION_MAP: Record<string, string> = {
  "hanoi": "hanoi",
  "ha long": "halong", "halong": "halong", "ha long bay": "halong",
  "sapa": "sapa", "sa pa": "sapa",
  "ninh binh": "ninhbinh",
  "hue": "hue", "hội an": "hoian", "hoi an": "hoian", "da nang": "hoian",
  "ho chi minh": "hochiminh", "saigon": "hochiminh",
  "mekong": "mekong",
  "cao bang": "northeast",
  "nha trang": "southCoast",
  "da lat": "centralHighlands", "dalat": "centralHighlands",
}

function detectRegion(destinations: string[]): string | undefined {
  for (const dest of destinations) {
    const lower = dest.toLowerCase()
    for (const [key, region] of Object.entries(REGION_MAP)) {
      if (lower.includes(key)) return region
    }
  }
  return undefined
}
```

### Playwright Validation Script Pattern
```typescript
// Source: e2e/ patterns — standalone script (not a test suite)
// Run as: pnpm exec tsx scripts/validate-scrape-sample.ts
import { chromium } from "@playwright/test"

async function validateSample(scraped: ScrapedTour[], sampleSize = 15) {
  const browser = await chromium.launch()
  const page = await browser.newPage()
  const sample = scraped.sort(() => Math.random() - 0.5).slice(0, sampleSize)

  for (const item of sample) {
    await page.goto(item.sourceUrl, { timeout: 15000 })
    const liveTitle = await page.title()
    const nameSimilarityOk = similarity(item.name, liveTitle) > 0.5
    if (!nameSimilarityOk) {
      console.warn(`MISMATCH: ${item.name} vs live: ${liveTitle}`)
    }
  }
  await browser.close()
}
```

---

## Source Site Field Mapping

### Source 1: indochinatodaytravel.com → `tour` + `tourTranslation`

**Confirmed available fields from research:**

| Source Field | HTML Location | Maps To |
|---|---|---|
| Tour name | `h1.product-title.entry-title` | `tourTranslation.name`, `tour.internalName` |
| Price | WooCommerce pricing element "From US$ X/Pax" | `tour.price` |
| Duration | Text "N days" in breadcrumb/header | `tour.durationDays`, `tourTranslation.duration` |
| Description | `div.entry-content` | `tourTranslation.description` |
| Itinerary | `h3`/`h4` sequential day headings | `tourTranslation.itinerary[]` |
| Inclusions | `h3` section with checkmark symbols | `tourTranslation.includes[]` |
| Exclusions | `h3` section with cross symbols | `tourTranslation.excludes[]` |
| Gallery images | WooCommerce product gallery `img` tags | `tour.gallery[]` (upload to Sanity) |
| Main image | First gallery image | `tour.mainImage` |
| Destinations | Category/breadcrumb links | `tour.destinations[]`, `tour.region` (mapped) |
| Group size | "Max group size: 1 to 97" meta | `tour.groupSize` |
| Rating | Star rating element | `tour.rating` |
| Categories | Taxonomy tags (Adventure, Luxury, etc.) | `tour.tourType` (mapped) |
| Slug | URL path `/product/{slug}/` | `tour.slug.current` (source for deterministic ID) |

**Pagination:** 3 pages × 12 items = 34 tours total. Firecrawl `crawlUrl()` with `includePaths: ["/product-category/vietnam-daily-tours"]` + `maxDiscoveryDepth: 2` will handle pagination.

### Source 2: vietnamescapetours.com/tours → Enrichment for existing `tourTranslation`

**Note:** This site is JS-rendered (confirmed — static fetch returns only CSS). Firecrawl required.

Fields expected (to be confirmed after first Firecrawl run):
- `tourTranslation.description` (fill strategy)
- `tourTranslation.highlights[]` (fill strategy)
- `tourTranslation.includes[]` (fill strategy)
- `tourTranslation.excludes[]` (fill strategy)
- `tour.gallery[]` (overwrite strategy for better photos)

### Source 3: vietnamescapetours.com/cruise/halong-bay-cruises → Enrichment for `cruiseTranslation`

**Note:** Also JS-rendered. Firecrawl required.

Fields expected (to be confirmed after first Firecrawl run):
- `cruiseTranslation.cabinTypes[]` (fill — primary gap per Phase 4 audit)
- `cruiseTranslation.description` (fill)
- `cruiseTranslation.fullDescription` (fill)
- `cruise.gallery[]` (fill)
- `cruiseTranslation.inclusions[]` (fill)
- `cruiseTranslation.exclusions[]` (fill)

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|---|---|---|---|
| Manual Sanity Studio entry | Script-driven `createOrReplace` with dry-run | Established by migrate-tours-parent-child.ts | Safe, repeatable content ingestion |
| Per-locale tour documents | Parent+child (`tour` + `tourTranslation`) | Phase 0 migration | Import scripts must create BOTH parent and child |
| WooCommerce pagination via URL params | Firecrawl auto-pagination | Locked D-01 | No custom pagination logic needed |
| `styled-components` parallel | Tailwind CSS 4 main styling | Pre-existing | Not relevant to script pipeline |

**LQIP generation:** Sanity auto-generates LQIP when an image is uploaded via `client.assets.upload()`. The `asset->metadata.lqip` GROQ projection works automatically. No manual `sharp` processing is needed for LQIP — `sharp` is only needed for pre-processing (resize, format conversion) if desired.

---

## Open Questions

1. **vietnamescapetours.com URL structure for individual tour/cruise pages**
   - What we know: The listing pages are JS-rendered; Firecrawl will scrape them.
   - What's unclear: The exact URL pattern for detail pages (e.g., `/tour/{slug}` or `/tours/{slug}`) — needed for `includePaths` filter.
   - Recommendation: Run a single Firecrawl `mapUrl()` on `vietnamescapetours.com/tours` during the scrape step to discover URL patterns before setting up the full crawl.

2. **How many existing tours/cruises in Sanity match the vietnamescapetours.com source?**
   - What we know: There are existing tours and cruises in Sanity with content gaps.
   - What's unclear: Whether the vietnamescapetours product names match existing Sanity `internalName` values closely enough for auto-matching at 0.85 threshold.
   - Recommendation: Run `generate-match-candidates.ts` first to see distribution of confidence scores before setting thresholds.

3. **Firecrawl credit consumption estimate**
   - What we know: 34 tours (source 1) + unknown counts (sources 2/3). Structured JSON extraction costs 4 credits/page.
   - What's unclear: Total page count and current Firecrawl credit balance.
   - Recommendation: Use `map()` first (1 credit/URL) to count pages, then estimate cost before running full batch scrape.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|---|---|---|---|---|
| `@mendable/firecrawl-js` | Scraping (D-01) | NOT INSTALLED | — | None — must install |
| `FIRECRAWL_API_KEY` | Firecrawl SDK | Available | Key in `.env.local` | — |
| `@google/generative-ai` | Translation (D-08) | Available | 0.24.1 | — |
| `GOOGLE_API_KEY` | Gemini translation | Available | Key in `.env.local` | — |
| `@sanity/client` (via `sanity`) | All Sanity mutations | Available | 7.20.0 | — |
| `SANITY_API_TOKEN` | Write mutations | Assumed available | — | Cannot write without it |
| `@playwright/test` | Validation script (D-02) | Available | 1.58.2 | — |
| `sharp` | Image pre-processing | Available | 0.34.5 (devDep) | — |
| `tsx` | Script runner | Available | 4.21.0 | — |
| `dotenv` | Env loading in scripts | Available | 17.3.1 | — |
| Node.js | Runtime | Available | v24.14.0 | — |

**Missing dependencies with no fallback:**
- `@mendable/firecrawl-js` — must be installed before any scrape scripts can run. Wave 0 task: `pnpm add @mendable/firecrawl-js`.

**Missing dependencies with fallback:**
- None beyond Firecrawl.

---

## Validation Architecture

### Test Framework
| Property | Value |
|---|---|
| Framework | Vitest 4.1.0 |
| Config file | `vitest.config.ts` |
| Quick run command | `pnpm test` |
| Full suite command | `pnpm test` |
| E2E framework | Playwright 1.58.2 |
| E2E quick run | `pnpm exec playwright test e2e/smoke.spec.ts` |
| E2E full suite | `pnpm exec playwright test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|---|---|---|---|---|
| CONT-01 | New tours render on `/tours` listing page | E2E smoke | `pnpm exec playwright test e2e/tour-grid.spec.ts` | ✅ |
| CONT-01 | New tour detail pages render without errors | E2E | `pnpm exec playwright test e2e/smoke.spec.ts` | ✅ |
| CONT-01 | Region filter includes new destinations | E2E | `pnpm exec playwright test e2e/tour-grid.spec.ts` | ✅ |
| CONT-01 | Import script is idempotent (re-run safe) | Manual | Run `import-content.ts --commit` twice, verify count unchanged | — |
| CONT-01 | Sanity content count increases after import | Script audit | `pnpm exec tsx scripts/audit-tour-regions.ts` | ✅ |

**Note:** The existing `tour-grid.spec.ts` and `smoke.spec.ts` tests already cover rendering of any new tours that appear in Sanity — no new test files required. The import itself is validated by script dry-run output and the existing E2E tests catching rendering regressions.

### Sampling Rate
- **Per task commit:** `pnpm test` (Vitest unit suite)
- **Per wave merge:** `pnpm exec playwright test` (full E2E)
- **Phase gate:** Full E2E green + manual spot-check of 3 imported tours in browser before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `pnpm add @mendable/firecrawl-js` — install Firecrawl SDK (blocking Wave 1)
- [ ] `scripts/output/` directory creation — already gitignored, `mkdirSync` in scripts handles this

*(No new test files needed — existing E2E suite covers CONT-01 rendering verification.)*

---

## Project Constraints (from CLAUDE.md)

| Directive | Applies To This Phase |
|---|---|
| Import `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` | Not applicable — phase is scripts-only, no React components |
| Never create `middleware.ts` | Not applicable |
| `export async function generateMetadata()` | Not applicable — no new pages |
| Light mode only, no dark mode styles | Not applicable |
| "Ha Long" (two words) in all content | YES — scraped content may have "Halong"; normalize to "Ha Long" in translation step |
| "travelers/guests" not "tourists/customers" | YES — AI translation prompt must enforce this terminology |
| Biome code style: 2-space indent, double quotes, semicolons as-needed | YES — all new script files must pass `pnpm exec biome check` |
| `noExplicitAny` (warn) | YES — use typed interfaces for scraped data; `biome-ignore` comments allowed in scripts following existing pattern |
| All Sanity types prefixed `Sanity` | Not applicable — scripts use inline types |
| `pnpm exec tsx scripts/script-name.ts` runner | YES — all scripts must use this runner |
| Mobile-first, 44px touch targets, sticky CTAs | Not applicable — no UI work in this phase |
| WCAG 2.1 AA | Not applicable — no UI work in this phase |
| Use GSD workflow | YES — enforced |

---

## Sources

### Primary (HIGH confidence)
- `scripts/migrate-tours-parent-child.ts` — canonical pattern for Sanity parent+child creation, batch mutations, dry-run flag
- `scripts/audit-cruise-content.ts` — canonical pattern for Sanity query + report generation
- `src/sanity/schemas/tour.ts` + `src/sanity/schemas/tour-translation.ts` — field inventory for import mapping
- `src/sanity/schemas/cruise.ts` + `src/sanity/schemas/cruise-translation.ts` — field inventory for enrichment mapping
- `src/sanity/lib/queries.ts` — confirms `translationJoin` GROQ pattern for EN fallback (D-09 already solved)
- `@sanity/client` v7.20.0 — confirmed `client.assets.upload`, `client.transaction`, `client.createOrReplace` exist
- `@google/generative-ai` v0.24.1 — confirmed `GoogleGenerativeAI` class with `getGenerativeModel().generateContent()` API
- `https://docs.firecrawl.dev/features/scrape` + `/features/crawl` — scrape options, crawl depth, includePaths, image extraction
- `indochinatodaytravel.com/product/best-4-day-hanoi-halong-itinerary/` — confirmed WooCommerce HTML field structure

### Secondary (MEDIUM confidence)
- `https://docs.firecrawl.dev/sdks/node` — Firecrawl SDK methods; package name confirmed as `@mendable/firecrawl-js`
- `npm view @mendable/firecrawl-js version` — confirmed 4.17.0 as latest
- Scraped indochinatodaytravel listing page (via WebFetch) — confirmed 34 total tours, 3 pages, `/product/` URL pattern

### Tertiary (LOW confidence)
- vietnamescapetours.com source structure — confirmed JS-rendered (CSS-only response) but individual field structure unknown until first Firecrawl scrape run

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all dependencies verified as installed or installable; API surfaces tested
- Architecture: HIGH — patterns derived directly from existing scripts in codebase
- Pitfalls: HIGH for Sanity patterns (from code); MEDIUM for Firecrawl-specific edge cases (from docs)
- Source field mapping: HIGH for source 1 (page fetched); LOW for sources 2/3 (JS-rendered, unscraped)

**Research date:** 2026-03-25
**Valid until:** 2026-04-25 (Firecrawl API is stable; Sanity and Google AI SDK stable)
