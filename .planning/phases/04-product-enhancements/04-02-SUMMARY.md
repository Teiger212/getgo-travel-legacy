---
phase: 04-product-enhancements
plan: 02
subsystem: ui
tags: [next-intl, sanity, product-card, best-for-badges, inclusions-exclusions]

# Dependency graph
requires:
  - phase: 04-01
    provides: InclusionsExclusions and BestForBadge shared components, bestFor/inclusions/exclusions Sanity fields, ProductCard bestFor extension

provides:
  - Cruise detail page renders inclusions/exclusions section after itinerary and bestFor badges in hero
  - Tour detail page renders bestFor badges in hero and uses shared InclusionsExclusions component
  - Cruise listing cards pass bestFor data and labels to ProductCard
  - Tour listing cards pass bestFor data and labels to ProductCard
  - Homepage featured cruise cards pass bestFor data and labels

affects: [04-03, 04-04, homepage-enhancements]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Client components build bestForLabels from useTranslations('common') internally — avoids prop drilling from server components"
    - "Server components (page.tsx) use getTranslations('common') to build bestForLabels for direct ProductCard usage"
    - "Shared InclusionsExclusions component replaces inline inclusions/exclusions rendering in tour detail"

key-files:
  created: []
  modified:
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx
    - src/app/[locale]/(site)/tours/[slug]/page.tsx
    - src/app/[locale]/(site)/cruises/page.tsx
    - src/app/[locale]/(site)/tours/actions.ts
    - src/app/[locale]/(site)/page.tsx
    - src/components/cruise/cruise-grid.tsx
    - src/components/tour/tour-grid.tsx

key-decisions:
  - "Client components (CruiseGrid, TourGrid) build bestForLabels internally using useTranslations — cleaner than passing through server component props"
  - "Server page component (homepage) builds bestForLabels via getTranslations for direct ProductCard usage"
  - "Tour detail uses shared InclusionsExclusions — removes 35+ lines of inline rendering, achieves parity with cruise detail"
  - "X import removed from tours/[slug]/page.tsx (was only used in inline includes/excludes rendering)"

requirements-completed: [PROD-01, PROD-02]

# Metrics
duration: 20min
completed: 2026-03-24
---

# Phase 04 Plan 02: UI Wiring for Inclusions/Exclusions and bestFor Badges Summary

**Cruise and tour detail pages now display bestFor badges in hero and inclusions/exclusions sections; all listing cards wire bestFor data through CruiseGrid and TourGrid client components**

## Performance

- **Duration:** 20 min
- **Started:** 2026-03-24T10:30:00Z
- **Completed:** 2026-03-24T10:50:00Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments

- Cruise detail page: bestFor badges appear in hero metadata area (full set, no slice); InclusionsExclusions section appears after itinerary and before cabin types
- Tour detail page: bestFor badges in hero; inline includes/excludes replaced with shared InclusionsExclusions component (35+ lines → 7 lines)
- All listing pages (cruises, tours, homepage): bestFor data flows through to ProductCard via bestForLabels prop

## Task Commits

Each task was committed atomically:

1. **Task 1: Wire inclusions/exclusions + bestFor into cruise detail page** - `c152ae9` (feat)
2. **Task 2: Wire bestFor into tour detail + listing pages + refactor tour inclusions to shared component** - `02cb1eb` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified

- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` - Added BestForBadge in hero + InclusionsExclusions after itinerary
- `src/app/[locale]/(site)/tours/[slug]/page.tsx` - Added BestForBadge in hero + replaced inline inclusions with shared component
- `src/app/[locale]/(site)/cruises/page.tsx` - Added bestFor to cruiseCards mapping
- `src/app/[locale]/(site)/tours/actions.ts` - Added bestFor to TourCardData return mapping
- `src/app/[locale]/(site)/page.tsx` - Added bestForLabels and bestFor to featuredCruiseCards
- `src/components/cruise/cruise-grid.tsx` - Built bestForLabels internally, passes to ProductCard
- `src/components/tour/tour-grid.tsx` - Built bestForLabels internally, passes to ProductCard

## Decisions Made

- Client components (CruiseGrid, TourGrid) build `bestForLabels` internally using `useTranslations("common")` rather than receiving it as a prop from server components. This avoids unnecessary prop drilling and keeps the label resolution co-located with the rendering.
- Homepage (server component) builds `bestForLabels` via `getTranslations("common")` since it renders `ProductCard` directly (not through a grid client component).
- Tour detail page removes the inline inclusions/exclusions rendering block and replaces it with the shared `InclusionsExclusions` component — achieves full parity with cruise detail layout.
- The `X` icon import was removed from `tours/[slug]/page.tsx` (was only used in the inline excludes rendering). `Check` is kept as it's used for highlights items.

## Deviations from Plan

None - plan executed exactly as written. The one architectural note is that rather than passing `bestForLabels` from `cruises/page.tsx` down to `CruiseGrid` as a prop, the labels are built inside the client component — this is cleaner since the client component already uses `useTranslations("common")` and avoids a new prop on the grid component interfaces.

## Issues Encountered

- Worktree did not have Plan 01 commits (shared components). Merged from `feat/phase-4` branch before starting execution.

## Known Stubs

None — all bestFor data flows from Sanity schema fields through GROQ queries to the ProductCard. The `bestForLabels` fallback `?? tag` in ProductCard ensures unrecognized tags show their raw key rather than nothing.

## Next Phase Readiness

- PROD-01 and PROD-02 complete: cruise and tour product surfaces show inclusions/exclusions and bestFor badges
- Ready for Plan 03 and 04 (additional product enhancements)
- Sanity content population needed to see bestFor/inclusions data in production (currently schema-level only)

---
*Phase: 04-product-enhancements*
*Completed: 2026-03-24*
