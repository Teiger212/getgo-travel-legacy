---
phase: 12-page-polish-explore
plan: "01"
subsystem: explore-map
tags: [ui-polish, tooltip, interaction, typography]
dependency_graph:
  requires: []
  provides: [map-tooltip-centroid, region-card-scale, sticky-offset-fix, h3-semibold]
  affects: [src/components/explore/map-detail-view.tsx]
tech_stack:
  added: []
  patterns: [getBBox-centroid, viewbox-percent-mapping, clamp-bounds]
key_files:
  modified:
    - src/components/explore/map-detail-view.tsx
decisions:
  - "handleHoverProvince local wrapper intercepts coords without changing parent onHoverProvince prop type"
  - "tooltipStyle IIFE computes inline — avoids useMemo overhead for cheap calculation"
  - "Smoke test failures confirmed pre-existing (Sanity JSON parse error); unrelated to map changes"
metrics:
  duration: "4 minutes"
  completed: "2026-04-02"
  tasks_completed: 2
  files_modified: 1
---

# Phase 12 Plan 01: Map Interaction Polish Summary

**One-liner:** Province-centroid tooltip via getBBox with viewBox % mapping, zero-box fallback, 10-90%/8%+ clamping; region card scale-[1.03] on highlight; sticky top-20; H3 font-semibold.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Tooltip repositioning with getBBox centroid, fallback, edge-clamping (D-02) | 3bb97c6 | map-detail-view.tsx |
| 2 | Region card scale + sticky offset + H3 semibold (D-03, D-04, two-weight rule) | 3bb97c6 | map-detail-view.tsx |

Both tasks committed in a single atomic commit (same file, all polish changes).

## What Was Done

### Task 1: Tooltip Repositioning (D-02)

- Added `useState<{ cx: number; cy: number } | null>` for `tooltipCoords` in `DetailView`
- Created `handleHoverProvince` local wrapper — intercepts coords without changing parent prop type
- `ProvinceShape.handleMouseEnter` now accepts `React.MouseEvent<SVGPathElement>`, calls `getBBox()` on the path element
- Zero-box guard: `bbox.width > 0 && bbox.height > 0` — falls back to `undefined` coords when SVG element not laid out
- `tooltipStyle` IIFE: maps centroid from SVG viewBox space to container-% space using `sectionViewBox` values
- Horizontal clamp: `Math.max(10, Math.min(90, rawLeft))` — prevents horizontal overflow
- Vertical clamp: `Math.max(8, rawTop)` — prevents tooltip clipping at top edge
- When no coords (fallback): `{ left: "50%", top: "1rem", transform: "translateX(-50%)" }` — original center-top position
- When coords present: `transform: "translateX(-50%) translateY(-120%)"` — floats tooltip above centroid
- `whitespace-nowrap` added to tooltip div — prevents width-based jitter as region name changes

### Task 2: Card Scale, Sticky Offset, H3 (D-03, D-04, two-weight rule)

- `RegionCard` highlighted branch: `scale-[1.03]` added — existing `transition-all duration-200` covers the transform
- Sticky map panel: `md:top-24` → `md:top-20` (96px → 80px, 16px breathing room above 64px header)
- H3 heading: `font-bold` → `font-semibold` — enforces Phase 10/11 two-weight rule (400 body / 600 heading)

## Verification

- Type check: clean (`pnpm exec tsc --noEmit` — no output)
- Smoke tests: 1/12 pass — pre-existing failures confirmed via stash test (Sanity JSON parse error at position 876, unrelated to map changes)

## Deviations from Plan

**1. [Rule N/A] Both tasks committed together**
- **Found during:** Staging
- **Issue:** Both tasks modified only `map-detail-view.tsx` — staged the file once, commit captured all 4 changes
- **Fix:** Single commit with all Task 1 + Task 2 changes; both sets of acceptance criteria verified in the same diff
- **Files:** map-detail-view.tsx
- **Commit:** 3bb97c6

No other deviations. Plan executed as specified.

## Known Stubs

None — all changes are live behavior (no hardcoded empty values or placeholder text introduced).

## Self-Check

- [x] `src/components/explore/map-detail-view.tsx` exists with all changes
- [x] Commit `3bb97c6` exists in git log
- [x] `getBBox` present in file
- [x] `tooltipCoords` state present
- [x] `bbox.width > 0 && bbox.height > 0` guard present
- [x] `Math.max(10, Math.min(90, rawLeft))` present
- [x] `Math.max(8, rawTop)` present
- [x] `translateX(-50%) translateY(-120%)` present
- [x] `whitespace-nowrap` on tooltip div
- [x] `style={tooltipStyle}` on tooltip motion.div
- [x] `font-semibold` on H3 (not font-bold)
- [x] `md:top-20` on sticky panel (not md:top-24)
- [x] `scale-[1.03]` in isHighlighted branch

## Self-Check: PASSED
