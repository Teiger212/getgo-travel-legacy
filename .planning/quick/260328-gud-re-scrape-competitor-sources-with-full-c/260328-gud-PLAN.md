---
phase: 260328-gud
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - scripts/scrape-tours-full.ts
  - scripts/scrape-cruises-full.ts
  - scripts/transform-to-sanity.ts
  - scripts/import-to-sanity.ts
  - scripts/verify-import.ts
  - src/sanity/schemas/tour.ts
  - src/sanity/schemas/cruise.ts
autonomous: false
requirements: [CONTENT-SCRAPE, CONTENT-IMPORT, CONTENT-VERIFY]

must_haves:
  truths:
    - "All ~115 Indochina tour detail pages are scraped with name, description, highlights, itinerary, includes/excludes, images, price"
    - "All ~80 VietnamEscape tour detail pages are scraped with same fields"
    - "VietnamEscape cruise detail pages are discovered (not just 3 category pages) and scraped with cabin-level data"
    - "Scraped data is transformed into Sanity tour/tourTranslation/cruise/cruiseTranslation documents"
    - "Source image URLs are stored in sourceImageUrls field on parent docs (mainImage/gallery stay empty)"
    - "Data is imported to a staging Sanity dataset, not production"
    - "Duplicate tours across sources are deduplicated keeping the richer listing"
    - "Content is normalized: Ha Long (not Halong), travelers (not tourists), guests (not customers)"
  artifacts:
    - path: "scripts/scrape-tours-full.ts"
      provides: "Full content scraping for Indochina + VietnamEscape tour detail pages"
    - path: "scripts/scrape-cruises-full.ts"
      provides: "Cruise URL discovery via crawl + full content scraping with cabin-level data"
    - path: "scripts/transform-to-sanity.ts"
      provides: "Transforms scraped JSON into Sanity NDJSON documents with deduplication"
    - path: "scripts/import-to-sanity.ts"
      provides: "Imports NDJSON to staging dataset via Sanity client transactions"
    - path: "scripts/verify-import.ts"
      provides: "Queries staging dataset and reports completeness"
    - path: "scripts/output/scraped-tours-full.json"
      provides: "Full scraped tour data from both sources"
    - path: "scripts/output/scraped-cruises-full.json"
      provides: "Full scraped cruise data with cabin details"
    - path: "scripts/output/sanity-import.ndjson"
      provides: "Sanity-ready NDJSON for import"
  key_links:
    - from: "scripts/scrape-tours-full.ts"
      to: "scripts/output/scraped-tours-full.json"
      via: "Firecrawl batchScrape with JSON+markdown extraction"
      pattern: "batchScrape.*formats.*json.*markdown"
    - from: "scripts/scrape-cruises-full.ts"
      to: "scripts/output/scraped-cruises-full.json"
      via: "Firecrawl crawl for URL discovery then batchScrape for content"
      pattern: "app\\.crawl|app\\.batchScrape"
    - from: "scripts/transform-to-sanity.ts"
      to: "scripts/output/sanity-import.ndjson"
      via: "Reads scraped JSON, deduplicates, outputs NDJSON"
      pattern: "createOrReplace|_type.*tour"
    - from: "scripts/import-to-sanity.ts"
      to: "Sanity staging dataset"
      via: "client.transaction().createOrReplace() in batches of 10"
      pattern: "client\\.transaction|visibility.*deferred"
---

<objective>
Re-scrape Indochina and VietnamEscape competitor sites with full content extraction, transform into Sanity CMS documents, and import to a staging dataset.

Purpose: The initial scrape only discovered URLs -- all content fields (name, description, highlights, itinerary, images, pricing) came back empty. This task does the actual deep content extraction and CMS data replacement.

Output: Staging Sanity dataset populated with ~135-155 tour and cruise documents with full content, ready for production swap.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/quick/260328-gud-re-scrape-competitor-sources-with-full-c/260328-gud-CONTEXT.md
@.planning/quick/260328-gud-re-scrape-competitor-sources-with-full-c/260328-gud-RESEARCH.md
@scripts/scrape-sources.ts (existing scraper -- reuse normalizeContent, normalizeStrings, extractSlugFromUrl helpers)
@scripts/smart-match-tours.ts (reuse LOCATION_ALIASES, ATTRACTION_ALIASES, CATEGORY_PATTERNS, extractLocations, region mapping logic)
@src/sanity/schemas/tour.ts
@src/sanity/schemas/tour-translation.ts
@src/sanity/schemas/cruise.ts
@src/sanity/schemas/cruise-translation.ts

<interfaces>
<!-- Sanity schema field names the transform must produce -->

Tour parent fields: internalName, slug {_type:"slug", current:string}, region (enum: halong|hanoi|sapa|ninhbinh|hue|hoian|centralHighlands|southCoast|hochiminh|mekong|northeast), destinations[], countries[], tourType (enum: private|group|family|luxury|adventure|cultural), durationDays (number), price (number), rating (number), reviewCount (number), groupSize (string), mainImage (image ref -- leave empty), gallery (image[] -- leave empty), sourceImageUrls (string[] -- NEW field to add)

TourTranslation fields: tour (reference), language ("en"), name, description, duration (string), highlights[], includes[], excludes[], bestFor[] (enum values), itinerary[] ({_key, _type:"day", dayNumber, title, description, meals?, accommodation?}), seo {metaTitle, metaDescription}

Cruise parent fields: internalName, slug, location (enum: "Ha Long Bay"|"Lan Ha Bay"|"Bai Tu Long Bay"), launchYear, cabinCount, rating, reviewCount, price, mainImage (leave empty), gallery (leave empty), sourceImageUrls (string[] -- NEW field to add)

CruiseTranslation fields: cruise (reference), language ("en"), name, description, duration, guests, fullDescription (blockContent -- leave null for now), itinerary[] ({_key, _type:"day", dayTitle, dayDescription, activities[] ({_key, _type:"activity", time, activity})}), bookingFeatures[], inclusions[], exclusions[], bestFor[], cabinTypes[] ({_key, _type:"cabin", name, slug {_type:"slug", current:string}, description, size, price, amenities[], image (leave empty -- store URL in parent sourceImageUrls)}), seo {metaTitle, metaDescription}

IMPORTANT: Every array item in Sanity needs a `_key` field (unique string per item).
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Install Firecrawl + add sourceImageUrls schema field</name>
  <files>package.json, src/sanity/schemas/tour.ts, src/sanity/schemas/cruise.ts</files>
  <action>
1. Install Firecrawl SDK: `pnpm add -D @mendable/firecrawl-js`
2. Add `sourceImageUrls` field to `src/sanity/schemas/tour.ts` -- string array, hidden in Studio, placed after gallery field:
   ```
   defineField({
     name: "sourceImageUrls",
     title: "Source Image URLs",
     type: "array",
     group: "media",
     hidden: true,
     description: "Temporary: external image URLs from scraped sources. Will be replaced with Sanity assets.",
     of: [defineArrayMember({ type: "string" })],
   })
   ```
3. Add identical `sourceImageUrls` field to `src/sanity/schemas/cruise.ts` after gallery field.
4. Run `pnpm typegen` to regenerate Sanity types with the new field.
5. Verify Firecrawl is importable: `pnpm exec tsx -e "import F from '@mendable/firecrawl-js'; console.log('OK')"`
  </action>
  <verify>
    <automated>pnpm exec tsx -e "import F from '@mendable/firecrawl-js'; console.log('firecrawl OK')" && pnpm exec tsc --noEmit 2>&1 | tail -5</automated>
  </verify>
  <done>Firecrawl SDK installed as devDependency, sourceImageUrls field exists on both tour and cruise schemas, types regenerated, no type errors</done>
</task>

<task type="auto">
  <name>Task 2: Create full tour scraper (both sources)</name>
  <files>scripts/scrape-tours-full.ts</files>
  <action>
Create `scripts/scrape-tours-full.ts` that scrapes all tour detail pages from both Indochina and VietnamEscape with full content extraction.

**Structure:**
- Import and reuse `normalizeContent`, `normalizeStrings`, `extractSlugFromUrl` from scrape-sources.ts pattern (copy the helpers, don't import -- these are standalone scripts)
- Import `CATEGORY_PATTERNS` logic from smart-match-tours.ts pattern (copy the category filter)

**Zod extraction schema** (request both `json` and `markdown` formats for fallback):
```typescript
const TourDetailSchema = z.object({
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

**Source 1 - Indochina** (~35 pages):
- Read existing URL list from `scripts/output/scraped-indochina.json` to get sourceUrls
- OR re-crawl `indochinatodaytravel.com/product-category/vietnam-daily-tours/` to discover `/product/` URLs
- Use `app.batchScrape(urls, { formats: ["json", "markdown"], jsonOptions: { schema: TourDetailSchema, prompt: "..." } })`
- For each result: check `result.json` first; if empty/null, log warning and save raw markdown for manual review
- Apply normalizeContent/normalizeStrings to all text fields

**Source 2 - VietnamEscape tours** (~80 pages after filtering):
- Read existing URL list from `scripts/output/scraped-vietnamescape-tours.json`
- Filter out category pages using CATEGORY_PATTERNS from smart-match-tours.ts
- Same batchScrape approach with TourDetailSchema
- Apply same normalization

**Output:** Write combined results to `scripts/output/scraped-tours-full.json`:
```json
{
  "scraped_at": "ISO date",
  "sources": {
    "indochina": { "total_urls": N, "successful": N, "empty": N },
    "vietnamescape": { "total_urls": N, "successful": N, "empty": N }
  },
  "tours": [
    {
      "source": "indochina" | "vietnamescape",
      "slug": "...",
      "sourceUrl": "...",
      "name": "...",
      "price": 123,
      "durationDays": 3,
      "durationString": "3 Days / 2 Nights",
      "description": "...",
      "highlights": ["..."],
      "includes": ["..."],
      "excludes": ["..."],
      "images": ["url1", "url2"],
      "itinerary": [...],
      "groupSize": "2-15 travelers",
      "rating": 4.5,
      "reviewCount": 42,
      "rawMarkdown": null | "..." // fallback if JSON extraction failed
    }
  ]
}
```

**CLI:** `pnpm exec tsx scripts/scrape-tours-full.ts` (scrapes all) or `--source indochina` / `--source vietnamescape`

**Key detail:** Log per-page extraction success/failure with counts. The research found that batchScrape may return empty JSON for some pages -- the markdown fallback is critical. Log a summary at the end: "N/M pages extracted successfully, K had empty JSON (markdown saved)".

**Rate limiting:** Firecrawl handles rate limiting internally for batchScrape. Add a 1-second delay between the two source batches.
  </action>
  <verify>
    <automated>pnpm exec tsc --noEmit 2>&1 | tail -3</automated>
  </verify>
  <done>Script compiles without type errors, has CLI with --source flag, writes structured JSON to scripts/output/scraped-tours-full.json with source metadata and extraction success counts</done>
</task>

<task type="auto">
  <name>Task 3: Create full cruise scraper with URL discovery</name>
  <files>scripts/scrape-cruises-full.ts</files>
  <action>
Create `scripts/scrape-cruises-full.ts` that discovers cruise detail page URLs (the existing scrape only found 3 category pages) and scrapes full content including cabin-level data.

**Step 1 - URL Discovery:**
The existing scrape used `map()` on `/cruise/halong-bay-cruises` and only found 3 sub-category URLs. Fix this:
- Use `app.crawl("https://www.vietnamescapetours.com/cruise/", { limit: 300, includePaths: ["/cruise/**"], scrapeOptions: { formats: ["links"] } })` to discover ALL cruise URLs
- Collect all URLs matching `/cruise/` path with enough depth to be detail pages (not just `/cruise/halong-bay-cruises/`)
- Filter out obvious category/listing patterns (pages that are just lists of cruises)
- Log discovered URLs for review
- Expected: 20-40 cruise detail pages

**Step 2 - Content Extraction:**
Use comprehensive CruiseDetailSchema:
```typescript
const CruiseDetailSchema = z.object({
  name: z.string().describe("Cruise ship name"),
  description: z.string().optional().describe("Short cruise description"),
  fullDescription: z.string().optional().describe("Full detailed description, multiple paragraphs"),
  duration: z.string().optional().describe("e.g. '2 Days / 1 Night'"),
  location: z.string().optional().describe("Ha Long Bay, Lan Ha Bay, or Bai Tu Long Bay"),
  launchYear: z.number().optional().describe("Year the ship launched"),
  cabinCount: z.number().optional().describe("Total number of cabins"),
  price: z.number().optional().describe("Starting price in USD"),
  rating: z.number().optional().describe("Star rating"),
  reviewCount: z.number().optional().describe("Number of reviews"),
  guests: z.string().optional().describe("Max guests capacity e.g. 'Max 40 guests'"),
  images: z.array(z.string()).optional().describe("All cruise/ship image URLs"),
  cabinTypes: z.array(z.object({
    name: z.string(),
    description: z.string().optional(),
    images: z.array(z.string()).optional(),
    price: z.number().optional(),
    size: z.string().optional(),
    amenities: z.array(z.string()).optional(),
  })).optional().describe("Cabin categories with details and photos"),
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

- Use `app.batchScrape(cruiseUrls, { formats: ["json", "markdown"], jsonOptions: { schema: CruiseDetailSchema, prompt: "Extract cruise details. IMPORTANT: Extract ALL cabin types with their individual names, descriptions, images, prices, sizes, and amenities. Extract the full itinerary with timed activities for each day." } })`
- Apply normalizeContent to all text fields (Halong -> Ha Long, tourists -> travelers)
- Map location string to enum: detect "Lan Ha" -> "Lan Ha Bay", "Bai Tu Long" -> "Bai Tu Long Bay", default "Ha Long Bay"

**Output:** `scripts/output/scraped-cruises-full.json`:
```json
{
  "scraped_at": "ISO date",
  "source": "vietnamescapetours.com",
  "discovery": { "urls_found": N, "detail_pages": N, "category_filtered": N },
  "cruises": [
    {
      "slug": "...",
      "sourceUrl": "...",
      "name": "...",
      "description": "...",
      "fullDescription": "...",
      "duration": "2 Days / 1 Night",
      "location": "Ha Long Bay",
      "launchYear": 2019,
      "cabinCount": 20,
      "price": 189,
      "rating": 4.7,
      "reviewCount": 156,
      "guests": "Max 40 guests",
      "images": ["..."],
      "cabinTypes": [{ "name": "Deluxe", "description": "...", "images": ["..."], "price": 189, "size": "25 sqm", "amenities": ["..."] }],
      "inclusions": ["..."],
      "exclusions": ["..."],
      "itinerary": [...],
      "rawMarkdown": null | "..."
    }
  ]
}
```

**CLI:** `pnpm exec tsx scripts/scrape-cruises-full.ts`
  </action>
  <verify>
    <automated>pnpm exec tsc --noEmit 2>&1 | tail -3</automated>
  </verify>
  <done>Script compiles, discovers cruise detail URLs via crawl (not just 3 categories), extracts cabin-level data, writes to scripts/output/scraped-cruises-full.json</done>
</task>

<task type="auto">
  <name>Task 4: Create Sanity document transformer with deduplication</name>
  <files>scripts/transform-to-sanity.ts</files>
  <action>
Create `scripts/transform-to-sanity.ts` that reads scraped JSON files and outputs Sanity NDJSON ready for import.

**Input:** `scripts/output/scraped-tours-full.json` + `scripts/output/scraped-cruises-full.json`
**Output:** `scripts/output/sanity-import.ndjson` (one JSON doc per line)

**Deduplication (per CONTEXT.md decision):**
- For tours appearing in both Indochina and VietnamEscape: compare by location + duration + slug similarity
- Reuse `LOCATION_ALIASES` and `extractLocations` logic from smart-match-tours.ts to detect same-location tours
- Keep the richer listing (more non-empty fields wins)
- Log deduplicated pairs

**Region mapping:**
- Reuse location extraction from smart-match-tours.ts LOCATION_ALIASES
- Map extracted locations to tour schema region enum:
  - hanoi -> "hanoi", hcmc/saigon -> "hochiminh", da-nang/hoi-an -> "hoian", hue -> "hue"
  - sapa -> "sapa", ninh-binh -> "ninhbinh", ha-long -> "halong", mekong -> "mekong"
  - nha-trang -> "southCoast", da-lat -> "centralHighlands"
  - Default: try to infer from destinations, or leave undefined

**Document ID strategy (deterministic for idempotent reruns):**
```typescript
const tourId = `imported-tour-${source}-${slug}`
const translationId = `imported-tourTranslation-${source}-${slug}-en`
const cruiseId = `imported-cruise-${slug}`
const cruiseTranslationId = `imported-cruiseTranslation-${slug}-en`
```

**Tour parent document:**
```json
{
  "_id": "imported-tour-indochina-hanoi-city-tour",
  "_type": "tour",
  "internalName": "Hanoi City Tour",
  "slug": { "_type": "slug", "current": "hanoi-city-tour" },
  "region": "hanoi",
  "destinations": ["Hanoi"],
  "countries": ["Vietnam"],
  "tourType": "private",
  "durationDays": 1,
  "price": 65,
  "rating": 4.5,
  "reviewCount": 42,
  "groupSize": "2-15 travelers",
  "sourceImageUrls": ["https://source.com/img1.jpg"]
}
```

**Tour translation document:**
```json
{
  "_id": "imported-tourTranslation-indochina-hanoi-city-tour-en",
  "_type": "tourTranslation",
  "tour": { "_type": "reference", "_ref": "imported-tour-indochina-hanoi-city-tour" },
  "language": "en",
  "name": "Hanoi City Tour",
  "description": "...",
  "duration": "1 Day",
  "highlights": ["highlight1"],
  "includes": ["included item"],
  "excludes": ["excluded item"],
  "itinerary": [
    { "_key": "day-1", "_type": "day", "dayNumber": 1, "title": "...", "description": "..." }
  ],
  "seo": { "metaTitle": "Hanoi City Tour | GetGo Travel", "metaDescription": "..." }
}
```

**Cruise documents:** Same pattern but with cruise-specific fields. Cabin types go on cruiseTranslation with `_key` and `_type: "cabin"` on each. Cabin image URLs go into parent cruise's `sourceImageUrls` array (cabin.image field left empty). Store cabin image URLs with a naming convention like `cabin:{cabinName}:{url}` so they can be matched later.

**NDJSON format:** One JSON object per line, parent docs first then translations (Sanity CLI handles reference ordering but API import needs parents first).

**Key details:**
- Every array item MUST have a `_key` field (use `nanoid()`-style or `day-${i}`, `cabin-${i}`, `highlight-${i}`)
- Apply normalizeContent to ALL text fields
- Generate SEO metaTitle as "{name} | GetGo Travel" and metaDescription from first 160 chars of description
- For tours with no extracted itinerary but a rawMarkdown field, skip itinerary (don't hallucinate)
- Log summary: N tour parent docs, N tour translations, N cruise parent docs, N cruise translations, N deduplicated

**CLI:** `pnpm exec tsx scripts/transform-to-sanity.ts`
  </action>
  <verify>
    <automated>pnpm exec tsc --noEmit 2>&1 | tail -3</automated>
  </verify>
  <done>Script reads scraped JSON, deduplicates cross-source tours, outputs valid NDJSON to scripts/output/sanity-import.ndjson with deterministic IDs, _key on all array items, and normalized content</done>
</task>

<task type="auto">
  <name>Task 5: Create staging dataset + import script + verification</name>
  <files>scripts/import-to-sanity.ts, scripts/verify-import.ts</files>
  <action>
**Part A: Import script** (`scripts/import-to-sanity.ts`)

Create a script that imports the NDJSON file into a Sanity dataset (defaults to "staging").

```typescript
// CLI: pnpm exec tsx scripts/import-to-sanity.ts
// Options: --dataset staging (default) | --dataset production
// Options: --dry-run (validate without writing)
```

**Implementation:**
1. Read `scripts/output/sanity-import.ndjson` line by line
2. Parse each line as JSON, validate it has `_id` and `_type`
3. Group into batches of 10 documents
4. For each batch: `client.transaction()` -> `.createOrReplace(doc)` for each -> `.commit({ visibility: "deferred" })`
5. Add 200ms delay between batches (Sanity rate limit: 25 req/sec)
6. Log progress: "Batch N/M: imported 10 docs (X tours, Y translations)"
7. Handle errors per-batch: log failed batch, continue with next
8. Summary: total imported, failed, by type

**Dry run mode:** Parse and validate all docs, report counts and any validation issues, but don't write to Sanity.

**Dataset selection:** Read `--dataset` flag, default "staging". Warn if "production" is specified ("Are you sure? Pass --confirm to proceed").

**Part B: Verification script** (`scripts/verify-import.ts`)

Create a script that queries the staging dataset and reports completeness.

```typescript
// CLI: pnpm exec tsx scripts/verify-import.ts
// Options: --dataset staging (default)
```

**Implementation:**
1. Connect to specified dataset
2. Query counts: `count(*[_type == "tour"])`, `count(*[_type == "tourTranslation"])`, etc.
3. Query tours missing translations: `*[_type == "tour" && count(*[_type == "tourTranslation" && tour._ref == ^._id]) == 0]`
4. Query tours with empty critical fields: no name, no description, no slug
5. Query cruises missing cabin types
6. Sample 3 random tours and print their full content for spot-check
7. Print report:
   ```
   === Staging Dataset Verification ===
   Tours: N parent docs, N translations (N missing translation)
   Cruises: N parent docs, N translations (N missing translation)
   Tours with images: N/M
   Tours with itinerary: N/M
   Cruises with cabin types: N/M
   Cruises with itinerary: N/M

   === Sample Tour ===
   Name: ...
   Region: ...
   Price: $...
   Highlights: N items
   Itinerary: N days
   Images: N URLs
   ```
  </action>
  <verify>
    <automated>pnpm exec tsc --noEmit 2>&1 | tail -3</automated>
  </verify>
  <done>Import script handles batched transactions with dry-run mode and dataset selection. Verification script queries staging and reports completeness with sample data. Both compile without errors.</done>
</task>

<task type="checkpoint:human-verify" gate="blocking">
  <name>Task 6: Execute scrape pipeline and verify staging data</name>
  <what-built>Complete scraping + transform + import pipeline across 5 scripts</what-built>
  <how-to-verify>
  The executor will run the full pipeline in sequence and report results. You should verify:

  1. **Check scrape results**: Review the extraction success counts logged by the scraper.
     - How many tours had full content vs empty JSON (markdown fallback)?
     - How many cruise detail pages were discovered (should be 20-40, not just 3)?
     - Do cruises have cabin-level data?

  2. **Check import results**: Review the import summary.
     - Total documents imported to staging
     - Any failed batches?

  3. **Check verification report**: Review the verify-import.ts output.
     - Are tour/cruise counts reasonable?
     - Do sample tours have descriptions, highlights, itinerary?
     - Do cruises have cabin types?

  4. **Sanity Studio check**: Point Studio at staging dataset:
     - Set `NEXT_PUBLIC_SANITY_DATASET=staging` in `.env.local`
     - Run `pnpm dev` and visit `/studio`
     - Browse a few tours and cruises
     - Verify content looks reasonable
     - Check that sourceImageUrls field has URLs

  5. **Restore production**: Set `NEXT_PUBLIC_SANITY_DATASET=production` back in `.env.local`

  If content quality is poor (most pages have empty extraction), we may need to adjust the Firecrawl prompts or switch to markdown-based extraction with a local parsing pass.
  </how-to-verify>
  <resume-signal>Type "approved" if staging data looks good, or describe issues to fix</resume-signal>
</task>

</tasks>

<verification>
After all tasks complete:
1. `pnpm exec tsc --noEmit` passes (schema changes + all scripts compile)
2. `scripts/output/scraped-tours-full.json` exists with non-empty tour content
3. `scripts/output/scraped-cruises-full.json` exists with cabin-level cruise data
4. `scripts/output/sanity-import.ndjson` exists with tour + tourTranslation + cruise + cruiseTranslation docs
5. Staging dataset contains imported documents (verified by verify-import.ts)
6. Content normalized: no "Halong", no "tourists", no "customers" in imported text
</verification>

<success_criteria>
- Both competitor sources scraped with full content extraction (~115+ pages)
- Cruise detail URLs discovered (not just 3 categories) with cabin-level data
- Scraped data transformed to Sanity documents with proper _key fields, references, and deterministic IDs
- Deduplication applied across sources (location + duration + attractions)
- Source image URLs stored in sourceImageUrls field (mainImage/gallery left empty)
- All data imported to staging Sanity dataset (not production)
- Verification report shows reasonable completeness
- Human verified staging data in Sanity Studio
</success_criteria>

<output>
After completion, create `.planning/quick/260328-gud-re-scrape-competitor-sources-with-full-c/260328-gud-SUMMARY.md`
</output>
