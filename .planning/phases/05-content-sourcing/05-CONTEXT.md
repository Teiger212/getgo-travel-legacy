# Phase 5: Content Sourcing - Context

**Gathered:** 2026-03-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Scrape, ingest, and enrich tour and cruise content from three external sources into Sanity CMS. Two workstreams: (1) new daily tours from indochinatodaytravel.com, (2) enrichment of existing tours/cruises from vietnamescapetours.com (missing cabin types, photos, descriptions). All imported content must render correctly on listing and detail pages.

</domain>

<decisions>
## Implementation Decisions

### Scraping Strategy (D-01, D-02)
- **D-01:** Firecrawl SDK for bulk content extraction. API key already configured in `.env.local`. Firecrawl handles JS-rendered content, pagination, and returns clean structured data.
- **D-02:** Playwright validation pass after Firecrawl extraction — randomly sample 10-20 items and compare scraped data against live pages to confirm accuracy. Standalone Playwright script in `scripts/`.

### Content Sources (D-03)
- **D-03:** Three scrape targets, all content from all sources:
  - `indochinatodaytravel.com/product-category/vietnam-daily-tours/` — new daily tours (Central Vietnam + other categories)
  - `vietnamescapetours.com/tours` — enrichment data for existing tours
  - `vietnamescapetours.com/cruise/halong-bay-cruises` — enrichment data for existing cruises (cabin types, photos, descriptions)

### Photo Handling (D-04)
- **D-04:** Full Sanity upload — all scraped images downloaded and uploaded via `client.assets.upload('image', buffer)`. Gets LQIP auto-generated, served via cdn.sanity.io (already allowlisted in next/image remotePatterns). No external URL references — breaks established `cruise.lqip as string` pattern.

### Content Matching (D-05, D-06)
- **D-05:** Confidence-scored matching — script generates match candidates with similarity scores. Auto-match high confidence entries, flag low confidence for human review. Output to `scripts/output/match-candidates.json`.
- **D-06:** Field-level merge control in mapping file — when a match is found, each field specifies whether to fill (gap only), overwrite, or skip. Human reviews field-level decisions before import runs.

### Schema (D-07)
- **D-07:** No new content type needed — indochinatodaytravel source is daily tours, maps directly to existing `tour` + `tourTranslation` parent+child schema. No schema extensions required for this phase.

### Locale Strategy (D-08, D-09)
- **D-08:** Import English content for all new/enriched entries. AI-draft Vietnamese translations using Google AI SDK (`@google/generative-ai`, already installed).
- **D-09:** zh/ko/ja get English fallback via existing `translationJoin` GROQ pattern — no translation for these locales in this phase. Content team can translate later.

### Pipeline Design (D-10, D-11)
- **D-10:** Deterministic Sanity document IDs derived from source URL or slug. Makes import script idempotent — safe to re-run without creating duplicates (upserts).
- **D-11:** Pipeline order: scrape (Firecrawl) → validate sample (Playwright) → generate match candidates → human review mapping → import with field-level merge → verify rendering.

### Claude's Discretion
- Firecrawl configuration (crawl depth, rate limiting, output format)
- Confidence score threshold for auto-match vs flag-for-review
- Mapping file format (JSON vs CSV)
- Vietnamese AI translation prompt design and quality checks
- Image download concurrency and error handling

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Content Sources
- `https://indochinatodaytravel.com/product-category/vietnam-daily-tours/` — Source for new daily tours
- `https://www.vietnamescapetours.com/tours` — Source for tour enrichment data
- `https://www.vietnamescapetours.com/cruise/halong-bay-cruises` — Source for cruise enrichment data (cabin types, photos)

### Sanity Schemas
- `src/sanity/schemas/tour.ts` — Tour parent schema
- `src/sanity/schemas/tour-translation.ts` — Tour translation child schema
- `src/sanity/schemas/cruise.ts` — Cruise parent schema
- `src/sanity/schemas/cruise-translation.ts` — Cruise translation child schema

### Existing Scripts (patterns to follow)
- `scripts/audit-cruise-content.ts` — Cruise content audit pattern (query Sanity, generate report)
- `scripts/migrate-tours-parent-child.ts` — Tour migration script pattern
- `scripts/audit-tour-regions.ts` — Tour audit pipeline pattern

### Data
- `src/data/regions.ts` — 11 region definitions for tour/cruise region assignment

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `@mendable/firecrawl-js` — Firecrawl SDK already installed
- `@playwright/test` — Playwright already installed with Chromium
- `@google/generative-ai` — Google AI SDK for Vietnamese translations
- `sharp` — Image processing (already used for LQIP)
- `scripts/audit-cruise-content.ts` — Pattern for Sanity query + report generation
- `scripts/migrate-tours-parent-child.ts` — Pattern for Sanity document creation/mutation

### Established Patterns
- Parent+child translation: `tour` + `tourTranslation`, `cruise` + `cruiseTranslation`
- LQIP via `asset->metadata.lqip` — all images must go through Sanity asset pipeline
- Migration scripts use `tsx` runner: `pnpm exec tsx scripts/script-name.ts`
- Sanity client with mutations: `client.createOrReplace()`, `client.assets.upload()`
- GROQ `translationJoin` with English fallback for missing locale translations

### Integration Points
- `src/sanity/lib/queries.ts` — GROQ queries for tours/cruises (may need updates if new fields added)
- `src/sanity/lib/client.ts` — Sanity client for mutations
- Tour/cruise listing pages — should render new content automatically via existing queries
- Region filtering — new tours need correct `region` assignment from `src/data/regions.ts`

</code_context>

<specifics>
## Specific Ideas

- User wants Firecrawl-first approach (not Playwright-first) because Firecrawl handles the heavy lifting cleaner
- Playwright is for validation/spot-checking, not primary extraction
- The indochinatodaytravel URL includes WooCommerce-style product category filtering (`?swoof=1`) — Firecrawl should handle pagination across these filtered views
- Existing cruises/tours have gaps in cabin types, photos, and descriptions — this is enrichment, not replacement

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 05-content-sourcing*
*Context gathered: 2026-03-25*
