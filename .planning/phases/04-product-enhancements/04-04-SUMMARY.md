---
plan: 04-04
phase: 04-product-enhancements
status: complete
started: 2026-03-24T18:00:00Z
completed: 2026-03-24T18:40:00Z
---

## Summary

Redesigned cruise and tour listing pages from horizontal filter bar to sidebar filter layout on desktop with sheet-based filter on mobile.

## Tasks Completed

| # | Task | Commit |
|---|------|--------|
| 1 | Install Checkbox + create FilterSidebar + refactor cruise listing layout | 32f9d2a |
| 2 | Apply sidebar filter layout to tour listing page | 23ab287 |
| 3 | Verification + bug fixes (footer spacing, alt fallback, orphaned tour translations) | dd38bf2 |

## Key Files

### Created
- `src/components/shared/filter-sidebar.tsx` — Shared FilterSidebar with Accordion sections, mobile Sheet
- `src/components/ui/checkbox.tsx` — shadcn/ui Checkbox component

### Modified
- `src/components/cruise/cruise-filters.tsx` — Removed (replaced by FilterSidebar)
- `src/components/cruise/cruise-grid.tsx` — Sidebar layout with FilterSidebar on desktop
- `src/components/tour/tour-grid.tsx` — Sidebar layout with region/duration/price/bestFor filters
- `src/hooks/use-filtered-cruises.ts` — Added price range and bestFor filter support
- `src/sanity/lib/queries.ts` — Added internalName fallback in translationJoin
- `src/components/shared/product-card.tsx` — Alt text fallback for missing names
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — Footer spacing fix
- `src/app/[locale]/(site)/tours/[slug]/page.tsx` — Footer spacing fix

## Deviations

- During verification, discovered 5 orphaned tour documents (Vietnam & Cambodia multi-country tours) with no tourTranslation docs in any locale. Created English translations in Sanity and added `internalName` fallback in GROQ queries as defensive code.

## Self-Check: PASSED
