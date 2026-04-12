---
phase: 260412-2jh
plan: 01
subsystem: components
tags: [refactor, components, extraction, detail-pages]
dependency_graph:
  requires: []
  provides:
    - src/components/shared/product-detail-header.tsx
    - src/components/cruise/cruise-itinerary.tsx
    - src/components/cruise/cabin-types-tabs.tsx
    - src/components/tour/tour-itinerary.tsx
    - src/components/blog/blog-editorial-cta.tsx
  affects:
    - src/app/[locale]/(site)/tours/[slug]/page.tsx
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx
    - src/app/[locale]/(site)/blog/[slug]/page.tsx
tech_stack:
  added: []
  patterns:
    - Server component extraction with props threading
    - Optional type widening to match Sanity-generated nullable fields
key_files:
  created:
    - src/components/shared/product-detail-header.tsx
    - src/components/cruise/cruise-itinerary.tsx
    - src/components/cruise/cabin-types-tabs.tsx
    - src/components/tour/tour-itinerary.tsx
    - src/components/blog/blog-editorial-cta.tsx
  modified:
    - src/app/[locale]/(site)/tours/[slug]/page.tsx
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx
    - src/app/[locale]/(site)/blog/[slug]/page.tsx
decisions:
  - "metaGapClass prop on ProductDetailHeader (default gap-1.5) to preserve cruise gap-1 spacing"
  - "TourItineraryDay.dayNumber typed as number | null to match Sanity-generated optional field"
metrics:
  duration: ~20min
  completed: 2026-04-12
  tasks_completed: 5
  files_created: 5
  files_modified: 3
---

# Phase 260412-2jh Plan 01: Extract ProductDetailHeader + Detail Page Components Summary

Pure JSX extraction of 5 single-use blocks from detail pages into dedicated components. No logic changes, no behavior changes.

## Files Created

| File | Lines | Purpose |
|------|-------|---------|
| `src/components/shared/product-detail-header.tsx` | 72 | Shared title + meta bar + bestFor badges for tour and cruise pages |
| `src/components/cruise/cruise-itinerary.tsx` | 52 | Cruise itinerary accordion with FadeIn |
| `src/components/cruise/cabin-types-tabs.tsx` | 107 | Cabin types tabbed section with images and PriceDisplay |
| `src/components/tour/tour-itinerary.tsx` | 70 | Tour itinerary accordion with day badges, meals, accommodation |
| `src/components/blog/blog-editorial-cta.tsx` | 75 | Contextual editorial CTA with 4 conditional branches |

## Lines Removed from Pages

| Page | Before | After | Reduction |
|------|--------|-------|-----------|
| `cruises/[slug]/page.tsx` | ~493 | 372 | ~121 lines |
| `tours/[slug]/page.tsx` | ~382 | 317 | ~65 lines |
| `blog/[slug]/page.tsx` | ~367 | 322 | ~45 lines |

## Commits

| Task | Hash | Description |
|------|------|-------------|
| Task 1 | 93f18e1 | Extract ProductDetailHeader shared component |
| Task 2 | ea3dd6b | Extract CruiseItinerary and CabinTypesTabs from cruise detail page |
| Task 3 | 4d03fdb | Extract TourItinerary from tour detail page |
| Task 4 | a2460f8 | Extract BlogEditorialCta from blog detail page |
| Task 5 | — | Build verification (no code changes) |

## Decisions Made

**metaGapClass prop** — `ProductDetailHeader` defaults to `gap-1.5` for meta items but accepts `metaGapClass="gap-1"` to match the cruise page's original spacing. Avoids a 2px visual regression on the cruise page meta row.

**TourItineraryDay.dayNumber nullable** — Sanity's generated type has `dayNumber?: number | undefined`. Changed the local type from `number` to `number | null | undefined` and added `?? 1` / `?? i` fallbacks for accordion `defaultValue` and `key` to resolve the TypeScript error cleanly.

## Deviations from Plan

None — plan executed exactly as written.

## Build Verification

```
pnpm exec tsc --noEmit   → 0 errors
pnpm exec biome check    → 0 errors, 7 pre-existing warnings (noArrayIndexKey)
pnpm build               → success, all 3 detail pages render as dynamic routes
```

## Self-Check: PASSED

- [x] `src/components/shared/product-detail-header.tsx` — exists
- [x] `src/components/cruise/cruise-itinerary.tsx` — exists
- [x] `src/components/cruise/cabin-types-tabs.tsx` — exists
- [x] `src/components/tour/tour-itinerary.tsx` — exists
- [x] `src/components/blog/blog-editorial-cta.tsx` — exists
- [x] Commits 93f18e1, ea3dd6b, 4d03fdb, a2460f8 — all present in git log
- [x] `pnpm build` — passes
