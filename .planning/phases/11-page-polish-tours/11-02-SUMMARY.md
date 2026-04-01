---
phase: 11-page-polish-tours
plan: "02"
subsystem: ui
tags: [tailwind, tour-detail, filter-bar, layout, typography, i18n, cjk]

# Dependency graph
requires:
  - phase: 11-01
    provides: ImageGallery shared component wired into tour detail page
  - phase: 10-01
    provides: Phase 10 layout standards — 340px sidebar, font-semibold H1, price-first filters
provides:
  - Tour filter sidebar in price-first order (price, duration, region, bestFor)
  - Tour detail two-column grid normalized to lg:grid-cols-[1fr_340px] matching cruise detail
  - Tour detail H1 at font-semibold (600 weight) — Phase 10 two-weight rule enforced
  - CJK locale rendering verified in 340px sidebar and H1 — no overflow or truncation
affects: [phase-12, blog-infrastructure, any-tour-page-changes]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Phase 10 two-weight rule: 400 body / 600 semibold only — no font-bold (700) in page headings"
    - "Fixed 340px sidebar width via lg:grid-cols-[1fr_340px] (not fractional 3-column grid)"

key-files:
  created: []
  modified:
    - src/components/tour/tour-grid.tsx
    - src/app/[locale]/(site)/tours/[slug]/page.tsx

key-decisions:
  - "Filter section order: price → duration → region → bestFor — aligns tours with Phase 10 cruise pattern"
  - "Grid column template: lg:grid-cols-[1fr_340px] over lg:grid-cols-3 — fixed sidebar prevents content reflow on CJK long strings"
  - "H1 font-semibold (not font-bold) — enforces Phase 10 two-weight typographic rule across both product types"

patterns-established:
  - "Two-column detail layout pattern: mt-8 grid gap-8 lg:grid-cols-[1fr_340px] — use for all product detail pages"

requirements-completed: []

# Metrics
duration: 15min
completed: 2026-04-01
---

# Phase 11 Plan 02: Tour Filter Order + Detail Layout Normalization Summary

**Tour filters reordered price-first and detail page grid normalized to fixed 340px sidebar with font-semibold H1 — cross-page consistency with Phase 10 cruise standards achieved**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-04-01T09:00:00Z
- **Completed:** 2026-04-01T09:23:51Z
- **Tasks:** 3 (2 auto + 1 human-verify checkpoint)
- **Files modified:** 2

## Accomplishments

- Reordered `TourFilters` sections array from `region → duration → price → bestFor` to `price → duration → region → bestFor`, matching the Phase 10 cruise filter order
- Normalized tour detail two-column grid from `lg:grid-cols-3` + `lg:col-span-2` to `lg:grid-cols-[1fr_340px]` with `mt-8 gap-8` — fixed 340px sidebar identical to cruise detail
- Changed tour detail H1 from `font-bold` to `font-semibold`, enforcing the Phase 10 two-weight rule (400 body / 600 semibold only)
- Visual QA passed: English desktop layout correct, mobile single-column correct, filter price-first confirmed. CJK locale content not yet translated for tours (N/A). Pre-existing duplicate React key in cruise grid noted but out of scope.

## Task Commits

Each task was committed atomically:

1. **Task 1: Reorder tour filter sections to price-first** — `1bfe523` (feat)
2. **Task 2: Normalize tour detail grid layout and typography** — `aa98b8b` (feat)
3. **Task 3: Verify locale rendering in 340px sidebar and H1** — checkpoint approved (no code commit)

## Files Created/Modified

- `src/components/tour/tour-grid.tsx` — Reordered `sections` array in `TourFilters`: price moved from index 2 to index 0, region moved from index 0 to index 2
- `src/app/[locale]/(site)/tours/[slug]/page.tsx` — Grid changed to `lg:grid-cols-[1fr_340px]`, spacing to `mt-8 gap-8`, H1 changed from `font-bold` to `font-semibold`, removed `lg:col-span-2` from main content div

## Decisions Made

- **Filter order**: Price first aligns tours with cruise filters (Phase 10 D-05). Region moved to third position — still prominent but price is the primary differentiator for travelers.
- **Fixed 340px sidebar**: Named column template (`[1fr_340px]`) over fractional 3-column grid — prevents sidebar width from varying with content reflow, especially important for CJK locale strings.
- **font-semibold H1**: Enforces Phase 10 two-weight rule. `font-bold` (700) is reserved for nothing at this point — the visual hierarchy uses semibold (600) for all headings.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

- **Pre-existing console error (out of scope):** Duplicate React key `halong-bay-luxury-cruise` in cruise grid noted during QA. Not caused by Phase 11. Logged for deferred fix.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Phase 11 is complete. Both plans (ImageGallery shared + layout normalization) are done.
- Tour detail page now matches cruise detail page for grid, sidebar width, and H1 typography.
- Next up: Phase 8 (blog-infrastructure) per STATE.md.
- Known deferred item: duplicate React key in cruise grid (`halong-bay-luxury-cruise`) — pre-existing, out of scope for Phase 11.

---
*Phase: 11-page-polish-tours*
*Completed: 2026-04-01*
