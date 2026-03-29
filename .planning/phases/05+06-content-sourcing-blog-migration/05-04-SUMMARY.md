---
phase: "05+06"
plan: "04"
subsystem: sanity-schema
tags: [schema, groq, typegen, cabin-enrichment]
dependency_graph:
  requires: []
  provides: [cabin-schema-fields, cabin-groq-projection, cabin-types]
  affects: [cruise-detail-page, cabin-enrichment-scraper]
tech_stack:
  added: []
  patterns: [sanity-schema-extension, groq-projection, typegen]
key_files:
  created: []
  modified:
    - src/sanity/schemas/cruise-translation.ts
    - src/sanity/lib/queries.ts
    - src/sanity/types.generated.ts
decisions:
  - "Pre-existing build failure in scripts/generate-map-assets.ts (missing @google/generative-ai types) documented as out-of-scope deviation — not caused by this plan"
metrics:
  duration: "~5 minutes"
  completed: "2026-03-29"
  tasks_completed: 2
  files_modified: 3
---

# Phase 5+6 Plan 04: Cabin Schema Enrichment Fields Summary

Extended the cruiseTranslation cabin inline object with 4 new metadata fields (bedType, viewType, hasBalcony, maxOccupancy), updated the CRUISE_BY_SLUG_QUERY GROQ projection in both coalesce branches, and regenerated TypeScript types.

## What Was Built

### Task 1: Schema + GROQ Query Update (commit b688023)

Added 4 new optional fields to the `cabinTypes` array member in `cruise-translation.ts`, after the existing `amenities` field:

- `bedType` (string) — e.g. "Double/twin", "King bed"
- `viewType` (string) — e.g. "Ocean view", "Garden view"
- `hasBalcony` (boolean) — presence of balcony
- `maxOccupancy` (number) — maximum guests from person-count icons on source pages

Updated `CRUISE_BY_SLUG_QUERY` in `queries.ts` — both coalesce branches (language-specific and "en" fallback) now project: `bedType, viewType, hasBalcony, maxOccupancy, "imageLqip": image.asset->metadata.lqip`

### Task 2: Typegen (commit 976299f)

Ran `pnpm typegen` to regenerate `src/sanity/types.generated.ts`. The new fields appear in the `CRUISE_BY_SLUG_QUERYResult` cabinTypes type definition.

## Verification

- `grep -c "bedType" src/sanity/schemas/cruise-translation.ts` → 1 (schema field defined)
- `grep -c "bedType, viewType, hasBalcony, maxOccupancy" src/sanity/lib/queries.ts` → 2 (both GROQ branches)
- `grep -c "bedType" src/sanity/types.generated.ts` → 4 (generated types include field)
- `pnpm exec tsc --noEmit` → exits 0 for all src files

## Deviations from Plan

### Out-of-Scope Pre-existing Issue

**[Deferred] Pre-existing build failure in scripts/generate-map-assets.ts**
- **Found during:** Task 2 (pnpm build verification)
- **Issue:** `scripts/generate-map-assets.ts:23` — `Cannot find module '@google/generative-ai' or its corresponding type declarations`
- **Confirmed pre-existing:** `git stash && pnpm build` produced identical error before any changes in this plan
- **Action:** Documented, not fixed — out of scope per deviation rules
- **Note:** The plan's success criteria (`pnpm build exits 0`) could not be fully met due to this pre-existing failure. All src/ file changes compile cleanly.

## Known Stubs

None — this plan adds schema fields only. The cabin enrichment scraper (Plan 05-05) will populate data into these fields.

## Self-Check: PASSED

- src/sanity/schemas/cruise-translation.ts: FOUND
- src/sanity/lib/queries.ts: FOUND
- src/sanity/types.generated.ts: FOUND
- Commit b688023 (feat: cabin schema + GROQ): FOUND
- Commit 976299f (chore: typegen): FOUND
