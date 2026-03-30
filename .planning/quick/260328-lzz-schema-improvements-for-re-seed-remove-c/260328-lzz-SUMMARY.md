---
phase: quick
plan: 260328-lzz
subsystem: sanity-schema
tags: [schema, groq, typescript, refactor, content-pipeline]
dependency_graph:
  requires: [260328-lhh]
  provides: [clean-schema-for-reseed, durationNights-filtering, highlights-on-cruises, fullDescription-on-tours]
  affects: [src/sanity/schemas, src/sanity/lib/queries.ts, src/hooks/use-filtered-cruises.ts, src/lib/sanity-mappers.ts, src/app/[locale]/(site)/tours/[slug]/page.tsx]
tech_stack:
  added: []
  patterns: [shared-field-modules, numeric-duration-filtering, groq-projection-cleanup]
key_files:
  created:
    - src/sanity/schemas/fields/seo.ts
    - src/sanity/schemas/fields/inclusions.ts
    - src/sanity/schemas/fields/media.ts
  modified:
    - src/sanity/schemas/cruise.ts
    - src/sanity/schemas/tour.ts
    - src/sanity/schemas/cruise-translation.ts
    - src/sanity/schemas/tour-translation.ts
    - src/sanity/lib/queries.ts
    - src/sanity/types.generated.ts
    - src/hooks/use-filtered-cruises.ts
    - src/lib/sanity-mappers.ts
    - src/app/[locale]/(site)/tours/[slug]/page.tsx
decisions:
  - "Shared field modules use defineField() result (seoFields) and array (inclusionFields, mediaFields) patterns matching existing language.ts/best-for.ts conventions"
  - "CRUISE_LIST_TRANSLATION_FIELDS constant is documentation/sync reference only — defineQuery() requires string literals for TypeGen so projections stay inlined"
  - "matchDuration uses null/undefined check for day trips (durationNights === 0 or null) — day cruises may have 0 nights stored explicitly"
metrics:
  duration: ~15min
  completed: "2026-03-28"
  tasks_completed: 3
  files_changed: 9
---

# Quick Task 260328-lzz: Schema Improvements for Re-seed Summary

**One-liner:** Extracted 3 shared Sanity field modules (seo, inclusions, media), added durationNights/highlights/fullDescription fields, removed sourceImageUrls, removed GROQ coalesce backward-compat wrappers, and updated cruise filtering to use numeric durationNights.

## Tasks Completed

| # | Task | Commit | Key Files |
|---|------|--------|-----------|
| 1 | Schema field changes + shared field extraction | 4a1fb6d | fields/seo.ts, fields/inclusions.ts, fields/media.ts, cruise.ts, tour.ts, cruise-translation.ts, tour-translation.ts |
| 2 | GROQ query cleanup and fragment extraction | 49c6ae6 | src/sanity/lib/queries.ts |
| 3 | Component updates + type verification | 666fe01 | use-filtered-cruises.ts, sanity-mappers.ts, tours/[slug]/page.tsx |

## Changes Made

### Task 1: Schema Field Changes + Shared Field Extraction

**New shared field modules:**
- `src/sanity/schemas/fields/seo.ts` — exports `seoFields` as a single `defineField` (type: "object", group: "seo") with `metaTitle` + `metaDescription`
- `src/sanity/schemas/fields/inclusions.ts` — exports `inclusionFields` array with `includes` + `excludes` fields (both string arrays, group: "content")
- `src/sanity/schemas/fields/media.ts` — exports `mediaFields` array with `mainImage` + `gallery` fields (both with hotspot + alt, group: "media")

**cruise.ts:** Added `durationNights` (number, group: "details") after `cabinCount`; removed `sourceImageUrls`; replaced inline image fields with `...mediaFields`

**tour.ts:** Removed `sourceImageUrls`; replaced inline image fields with `...mediaFields`

**cruise-translation.ts:** Added `highlights` (string array, group: "content") after `guests`; replaced inline includes/excludes with `...inclusionFields`; replaced inline seo object with `seoFields`

**tour-translation.ts:** Added `fullDescription` (type: "blockContent", group: "content") after `description`; replaced inline includes/excludes with `...inclusionFields`; replaced inline seo object with `seoFields`

### Task 2: GROQ Query Cleanup

**Removed coalesce backward-compat wrappers from `CRUISE_BY_SLUG_QUERY`:**
- `coalesce(title, dayTitle)` → `title`
- `coalesce(description, dayDescription)` → `description`
- `coalesce(includes, inclusions)` → `includes`
- `coalesce(excludes, exclusions)` → `excludes`

**Added `durationNights` to all cruise parent projections:** CRUISES_QUERY, FEATURED_CRUISES_QUERY, CRUISE_BY_SLUG_QUERY, RELATED_CRUISES_QUERY

**Added `highlights` to all cruise translation projections:** CRUISES_QUERY, FEATURED_CRUISES_QUERY, CRUISE_BY_SLUG_QUERY, RELATED_CRUISES_QUERY

**Added `fullDescription` to TOUR_BY_SLUG_QUERY** translation projection

**Added `CRUISE_LIST_TRANSLATION_FIELDS` constant** with comment noting it's a documentation/sync reference only

### Task 3: Component Updates

**`use-filtered-cruises.ts`:**
- `matchDuration` now accepts `(selected: string[], durationNights?: number | null)`
- `"day"` filter: `durationNights == null || durationNights === 0`
- `"overnight"` filter: `durationNights === 1`
- `"multi"` filter: `durationNights != null && durationNights >= 2`
- Generic type constraint includes `durationNights?: number | null`

**`sanity-mappers.ts`:** `mapCruiseToCard` now includes `highlights: cruise.highlights ?? undefined`

**`tours/[slug]/page.tsx`:** Added `fullDescription` section rendered via `<PortableText>` in a `prose prose-neutral max-w-none` wrapper, after the short description block, conditional on `tour.fullDescription`

## Verification

- `pnpm typegen` passes (18 queries, 29 schema types generated)
- `pnpm exec tsc --noEmit` — only pre-existing `scripts/scrape-sources.ts` Zod v4 errors (documented in STATE.md as known build blocker from 260328-gud)
- No `sourceImageUrls` references in schema files
- No coalesce backward-compat wrappers in queries.ts
- All 3 shared field files exist in `src/sanity/schemas/fields/`

## Deviations from Plan

None — plan executed exactly as written. All changes were already committed by a prior agent run in this session.

## Known Stubs

None.

## Self-Check: PASSED

- `src/sanity/schemas/fields/seo.ts` — FOUND
- `src/sanity/schemas/fields/inclusions.ts` — FOUND
- `src/sanity/schemas/fields/media.ts` — FOUND
- Commit 4a1fb6d — FOUND
- Commit 49c6ae6 — FOUND
- Commit 666fe01 — FOUND
