---
phase: quick
plan: 260328-qut
subsystem: sanity-schema, tour-components
tags: [schema-migration, data-model, refactor]
dependency_graph:
  requires: []
  provides: [regions-array-field, migration-script]
  affects: [tour-grid, tour-detail, related-products, tour-actions]
tech_stack:
  added: []
  patterns: [array-membership-filter, multi-region-tours]
key_files:
  created:
    - scripts/migrate-tour-regions.ts
  modified:
    - src/sanity/schemas/tour.ts
    - src/sanity/lib/queries.ts
    - src/sanity/types.ts
    - src/sanity/types.generated.ts
    - src/components/tour/tour-grid.tsx
    - src/components/shared/related-products.tsx
    - src/app/[locale]/(site)/tours/[slug]/page.tsx
    - src/app/[locale]/(site)/tours/actions.ts
    - src/lib/product-mappers.ts
decisions:
  - "RelatedProducts uses first region for relatedness matching (regions[0])"
  - "Tour grid location badge shows primary (first) region label"
  - "Filter logic uses array overlap: any selected region matching any tour region"
metrics:
  duration: "3m 6s"
  completed: "2026-03-28"
  tasks_completed: 2
  tasks_total: 2
  files_changed: 9
---

# Quick Task 260328-qut: Merge region/destinations into regions array Summary

Replaced redundant `region` (string) and `destinations` (string array) fields with a single `regions` (string array) field, enabling multi-region tours with proper array-based filtering.

## Task Completion

| Task | Name | Commit | Key Changes |
|------|------|--------|-------------|
| 1 | Schema + queries + types migration | bb33086 | Tour schema regions array, GROQ `$region in regions`, types.ts, typegen |
| 2 | Components + actions + migration script | 0a838a1 | TourCardData, filter logic, detail page, actions, RelatedProducts, migration script |

## Changes Made

### Task 1: Schema + queries + types (pre-existing commit)
- **Tour schema**: Replaced `region` (string) + `destinations` (string array) with `regions` (array of strings, 11 options)
- **GROQ queries**: All tour queries updated from `region == $region` to `$region in regions`
- **Hand-written types**: `BaseProductFields.region` changed to `regions?: string[] | null`, removed `TourProduct.destinations`
- **Generated types**: Regenerated via `pnpm typegen`

### Task 2: Components + actions + migration script
- **tour-grid.tsx**: `TourCardData` interface updated (removed `destinations`/`region`, added `regions`); filter logic changed from `selRegion.includes(t.region)` to `selRegion.some(r => t.regions?.includes(r))` for array overlap; location badge uses `regions[0]`
- **related-products.tsx**: Prop changed from `region?: string` to `regions?: string[]`; passes `regions[0]` to GROQ query param
- **tours/[slug]/page.tsx**: Replaced `tour.destinations.join(", ")` block with `tour.regions.map(r => t("region_" + r)).join(", ")` for translated region labels; RelatedProducts receives `regions` prop
- **tours/actions.ts**: Both `fetchTours` and `fetchAllTours` card mapping updated to map `regions` instead of `region`/`destinations`
- **product-mappers.ts**: Aligned `sanityTourToProduct` with new `regions` field
- **migrate-tour-regions.ts**: New script using `@sanity/client` to migrate existing Sanity tour documents; supports `--dry-run` flag; handles both published and draft documents

## Deviations from Plan

None -- plan executed exactly as written. Task 1 was pre-existing (committed in a prior session).

## Verification

- `pnpm exec tsc --noEmit` -- zero type errors
- `pnpm build` -- production build succeeds
- `grep` confirms no remaining references to `tour.region` (singular) or `tour.destinations` in src/
- Migration script compiles and runs (exits cleanly when env vars not present in worktree)

## Known Stubs

None.

## Self-Check: PASSED
