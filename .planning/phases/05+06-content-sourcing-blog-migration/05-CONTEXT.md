# Phase 5+6: Content Sourcing + Blog Schema Migration - Context

**Gathered:** 2026-03-25 (updated 2026-03-29)
**Status:** In progress — enrichment phase

<domain>
## Phase Boundary

**Content Sourcing (CONT-01):** Scrape, ingest, and enrich tour and cruise content from external sources into Sanity CMS. Original scope was match/merge workflow; pivoted to direct seeding + enrichment.

**Blog Schema Migration (INFR-01):** ✅ DONE — blogPost migrated to parent+child pattern (quick-260328-nze).

**Remaining work:**
1. Enrich all vietnamescape cruises with structured data (star rating, launch year, cabin count, room types)
2. Add cabin schema fields (bedType, viewType, hasBalcony, maxOccupancy)
3. Build gallery image download+upload script (cruises + tours + cabin photos)
4. Data completeness audit script (CSV report)

</domain>

<decisions>
## Implementation Decisions

### Cruise Enrichment Scraping (D-12, D-13, D-14)
- **D-12:** Scrape ALL vietnamescape `/cruise/` pages — both existing 34 and 8 migration equivalents. Start from listing page `https://www.vietnamescapetours.com/cruise/halong-bay-cruises`, then enter each individual cruise page.
- **D-13:** Use Jina Reader + LLM as primary extraction method. Fall back to Playwright `evaluate` with targeted JS for gaps where Jina misses structured data (icon-based fields like bed type, max occupancy).
- **D-14:** Star rating from vietnamescape (e.g., ★★★★) maps directly to existing `rating` field on cruise schema. No new starRating field.

### Cabin Types Schema (D-15, D-16)
- **D-15:** Add new fields to existing inline cabin object on `cruiseTranslation.cabinTypes[]`:
  - `bedType` (string) — e.g., "Double/twin", "King bed"
  - `viewType` (string) — e.g., "Ocean view"
  - `hasBalcony` (boolean)
  - `maxOccupancy` (number) — derived from person icons
- **D-16:** Keep cabin data as inline objects on cruiseTranslation (no promotion to separate document type). Cabin data stays with its cruise.

### Gallery Images (D-17, D-18)
- **D-17:** Scope: cruise gallery images + cabin/room type photos + tour gallery images. All go through Sanity asset pipeline.
- **D-18:** Build download+upload script now, user runs later when on wifi. Script should support resume (track what's already uploaded).

### Data Completeness (D-19)
- **D-19:** Script that queries Sanity, checks each field per cruise/tour, outputs CSV report with completeness % per document. Rerunnable anytime.

### Indochina Cruises (D-20)
- **D-20:** Leave 70 indochina cruises as-is for now (missing cabinCount, launchYear, starRating, cabinTypes). Will try other sources + LLM inference in a future task. Completeness audit will track gaps.

### Vietnamese Translations (D-21)
- **D-21:** Deferred to a separate task. User will handle specifics later with `--research` flag.

### Prior Decisions (carried from original context)
- **D-04:** Full Sanity upload for all images — LQIP auto-generated, served via cdn.sanity.io
- **D-08/D-09:** English first, Vietnamese AI-drafted later. zh/ko/ja get English fallback via `translationJoin` GROQ pattern.
- **D-10:** Deterministic Sanity document IDs for idempotent imports.

### Claude's Discretion
- Jina scraping concurrency and rate limiting
- LLM prompt design for cabin data extraction
- CSV report format and field ordering
- Gallery image download concurrency and error handling
- Whether to also check Lan Ha Bay and Bai Tu Long Bay listing pages on vietnamescape

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Sanity Schemas
- `src/sanity/schemas/cruise.ts` — Cruise parent schema (location, cabinCount, launchYear, durationNights, rating, price)
- `src/sanity/schemas/cruise-translation.ts` — Cruise translation with cabinTypes array (cabin inline objects need new fields)
- `src/sanity/schemas/tour.ts` — Tour parent schema
- `src/sanity/schemas/tour-translation.ts` — Tour translation child schema

### Existing Scripts
- `scripts/scrape-cruises-jina.ts` — Jina-based cruise scraper with markdown parsing (location detection, cabin count, price, itinerary). Reuse patterns.
- `scripts/migrate-cruise-tours.ts` — Recent migration script with Jina + LLM enrichment pipeline. Reuse Gemini Flash integration (`@google/genai` SDK, `gemini-2.5-flash` model).
- `scripts/download-and-upload-images.ts` — Existing image pipeline with download + Sanity upload. Reuse for gallery images.
- `scripts/transform-to-sanity.ts` — Transform pipeline with `normalizeContent()`, `makeKey()`, cruise/tour document generation.
- `scripts/import-to-sanity.ts` — Batch import with dry-run, dataset selection, rate limiting.

### Content Sources
- `https://www.vietnamescapetours.com/cruise/halong-bay-cruises` — Listing page (starting point for cruise discovery)
- `scripts/output/cruise-urls.txt` — 34 discovered cruise detail page URLs
- `scripts/output/scraped-cruises-full.json` — Existing 34 cruise data (has gaps in rating, launchYear, cabinTypes)
- `scripts/output/scraped-tours-full.json` — 364 tour data (78 cruise-like entries already migrated)

### Data
- `src/data/regions.ts` — 11 region definitions
- `scripts/output/image-manifest.json` — 2,213 main images already uploaded

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `@google/genai` — Google AI SDK for LLM extraction (gemini-2.5-flash). Already used in migrate-cruise-tours.ts.
- `scrape-cruises-jina.ts` — `parseCruiseMarkdown()` already extracts name, cabinCount, price, location, images, cabinTypes, itineraries from vietnamescape markdown. May need updates for star rating and new cabin fields.
- `download-and-upload-images.ts` — Full image pipeline with batch download, Sanity `client.assets.upload()`, manifest tracking. Extend for gallery images.
- `sharp` — Image processing already in dependencies.

### Established Patterns
- Jina Reader via `r.jina.ai/{url}` for content extraction (per CLAUDE.md)
- Playwright `evaluate` with targeted JS for JS-rendered data (per CLAUDE.md)
- Sanity batch transactions with `createOrReplace()` for idempotent upserts
- Deterministic IDs: `imported-cruise-{slug}` pattern
- Content normalization: "Ha Long" not "Halong", "travelers" not "tourists"

### Integration Points
- `src/sanity/lib/queries.ts` — GROQ queries may need updates if new cabin fields should be projected
- Cruise detail page components — may need updates to render new cabin fields (bedType, viewType, etc.)
- Image gallery component — needs to render gallery images from Sanity assets

</code_context>

<specifics>
## Specific Ideas

- Vietnamescape Room Types section shows structured data per cabin: name, "Room with balcony" badge, view type (Ocean view), bed type (Double/twin, King bed), size (28 m², 30 m², 40 m²), max occupancy (person icons), image, "More Info" button
- The structured header on vietnamescape cruise pages shows: star rating (★★★★), location, launch year, cabin count — all in a consistent format
- Existing `scrape-cruises-jina.ts` has `parseCruiseMarkdown()` that partially extracts this data (gets cabinCount, location) but misses star rating and detailed room type info
- User wants cabin images uploaded when on wifi — script should be runnable independently

</specifics>

<deferred>
## Deferred Ideas

- Vietnamese AI translations — user will handle separately with --research flag
- Indochina cruise enrichment from other sources (TripAdvisor, Booking.com) + LLM inference — future task
- Cabin photo upload — build script now, defer execution to wifi availability

</deferred>

---

*Phase: 05+06-content-sourcing-blog-migration*
*Context updated: 2026-03-29*
