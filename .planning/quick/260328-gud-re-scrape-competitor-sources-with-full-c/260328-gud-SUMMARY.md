---
phase: "260328-gud"
plan: "01"
subsystem: "content-sourcing"
tags: [scraping, firecrawl, sanity, content-pipeline, data-import]
dependency_graph:
  requires: []
  provides: [scrape-pipeline, sanity-import-pipeline, sourceImageUrls-schema]
  affects: [tour-schema, cruise-schema, sanity-types]
tech_stack:
  added: ["@mendable/firecrawl-js@4.18.0 (devDependency)"]
  patterns: [batchScrape-with-json-markdown-fallback, ndjson-transform, batched-sanity-transactions]
key_files:
  created:
    - scripts/scrape-tours-full.ts
    - scripts/scrape-cruises-full.ts
    - scripts/transform-to-sanity.ts
    - scripts/import-to-sanity.ts
    - scripts/verify-import.ts
  modified:
    - src/sanity/schemas/tour.ts
    - src/sanity/schemas/cruise.ts
    - src/sanity/types.generated.ts
    - package.json
    - pnpm-lock.yaml
decisions:
  - "Firecrawl SDK v4 uses options.formats array with { type: 'json', schema, prompt } objects (not top-level formats/jsonOptions)"
  - "Zod v4 schemas require `as any` cast for Firecrawl SDK which expects Zod v3 ZodTypeAny"
  - "sourceImageUrls field added as hidden string[] on both tour and cruise schemas"
  - "Cabin image URLs stored with cabin:name:url prefix in sourceImageUrls for later matching"
  - "Document IDs are deterministic: imported-{type}-{source}-{slug} for idempotent reruns"
  - "Parent docs output before translations in NDJSON for Sanity reference resolution"
metrics:
  duration: "8m 43s"
  completed: "2026-03-28"
  tasks_completed: 5
  tasks_total: 5
---

# Quick Task 260328-gud: Re-scrape Competitor Sources Summary

Five-script content scraping and Sanity import pipeline for Indochina + VietnamEscape competitor sites, with structured JSON extraction, deduplication, and staging dataset import.

## Commits

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Install Firecrawl + sourceImageUrls schema field | 22f3ed0 | package.json, tour.ts, cruise.ts, types.generated.ts |
| 2 | Full tour scraper (both sources) | 1c259a6 | scripts/scrape-tours-full.ts |
| 3 | Full cruise scraper with URL discovery | 3f4e4d0 | scripts/scrape-cruises-full.ts |
| 4 | Sanity document transformer with deduplication | 663b73f | scripts/transform-to-sanity.ts |
| 5 | Staging import + verification scripts | 5795670 | scripts/import-to-sanity.ts, scripts/verify-import.ts |

## What Was Built

### Pipeline Scripts (5 total)

1. **scrape-tours-full.ts** -- Scrapes ~115 tour detail pages from Indochina (35) + VietnamEscape (80) with Firecrawl batchScrape. JSON extraction with Zod schema + markdown fallback for empty extractions. CLI with `--source` flag. Reads existing URL lists or discovers via crawl/map.

2. **scrape-cruises-full.ts** -- Discovers cruise detail page URLs via `crawl()` (fixes the original scraper which only found 3 category pages). Category page filtering. Extracts cabin-level data (name, description, images, price, size, amenities) plus itinerary with timed activities.

3. **transform-to-sanity.ts** -- Reads scraped JSON, deduplicates cross-source tours (slug similarity + duration + region matching), maps regions via location alias dictionary, infers tour types from content, outputs NDJSON with deterministic IDs and `_key` on all array items.

4. **import-to-sanity.ts** -- Batched transactions (10 docs/batch, 200ms delay, deferred visibility). Dry-run mode validates without writing. Production dataset requires `--confirm` flag. Per-batch progress logging.

5. **verify-import.ts** -- Queries staging dataset for completeness: doc counts, missing translations, content coverage (images, itinerary, descriptions, highlights, cabin types), region distribution, and 3 sample tours/cruises with full details.

### Schema Changes

- Added `sourceImageUrls: string[]` (hidden) to both tour and cruise schemas
- Regenerated Sanity types

## Pipeline Execution Order

```
1. pnpm exec tsx scripts/scrape-tours-full.ts       -> scripts/output/scraped-tours-full.json
2. pnpm exec tsx scripts/scrape-cruises-full.ts      -> scripts/output/scraped-cruises-full.json
3. pnpm exec tsx scripts/transform-to-sanity.ts      -> scripts/output/sanity-import.ndjson
4. pnpm exec tsx scripts/import-to-sanity.ts         -> writes to Sanity staging dataset
5. pnpm exec tsx scripts/verify-import.ts            -> prints completeness report
```

Requires: `FIRECRAWL_API_KEY`, `NEXT_PUBLIC_SANITY_PROJECT_ID`, `SANITY_API_TOKEN` in `.env.local`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Firecrawl SDK v4 API format mismatch**
- **Found during:** Task 2
- **Issue:** Plan specified `formats: ["json", "markdown"], jsonOptions: { schema, prompt }` but SDK v4 uses `options: { formats: [{ type: "json", schema, prompt }, "markdown"] }`
- **Fix:** Updated both scraper scripts to use correct SDK v4 format with `options.formats` array
- **Files modified:** scripts/scrape-tours-full.ts, scripts/scrape-cruises-full.ts

**2. [Rule 3 - Blocking] Zod v4 / Firecrawl SDK type incompatibility**
- **Found during:** Task 2
- **Issue:** Zod v4 `ZodObject` not assignable to Firecrawl's expected `ZodTypeAny` (Zod v3 type)
- **Fix:** Added `as any` cast with biome-ignore comment on schema references
- **Files modified:** scripts/scrape-tours-full.ts, scripts/scrape-cruises-full.ts

**3. [Rule 3 - Blocking] smart-match-tours.ts not on current branch**
- **Found during:** Task 4
- **Issue:** Plan referenced `smart-match-tours.ts` for location aliases but file only exists on feat/phase-5 branch, not the current worktree branch
- **Fix:** Copied location alias dictionary directly into transform-to-sanity.ts as self-contained data
- **Files modified:** scripts/transform-to-sanity.ts

## Checkpoint Pending

Task 6 (checkpoint:human-verify) not executed per constraints. The pipeline is built and type-checked but has NOT been run against live APIs. Execution requires FIRECRAWL_API_KEY and Sanity env vars.

## Known Stubs

None -- all scripts are complete implementations ready for execution.

## Self-Check: PASSED

All 5 script files verified on disk. All 5 task commits verified in git log.
