---
phase: 11-page-polish-tours
plan: 01
subsystem: ui
tags: [react, next.js, sanity, image-gallery, lightbox, shared-components]

# Dependency graph
requires:
  - phase: 02-repositioning
    provides: "imageGallery i18n keys in common namespace (all 5 locales)"
  - phase: 04-product-enhancements
    provides: "ImageGallery component built for cruise detail page"
provides:
  - "ImageGallery component at src/components/shared/image-gallery.tsx (moved from cruise/)"
  - "Tour detail page renders full gallery grid + lightbox when tour.gallery has entries"
  - "Tour detail page falls back to single 21:9 hero image when no gallery entries"
affects: [phase-12, any future detail pages needing gallery]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "ImageGallery in shared/: single source for all product detail pages"
    - "Gallery/hero conditional on tour.gallery?.length > 0 (source data check, not derived array)"

key-files:
  created:
    - src/components/shared/image-gallery.tsx
  modified:
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx
    - src/app/[locale]/(site)/tours/[slug]/page.tsx

key-decisions:
  - "Gallery render condition checks tour.gallery?.length > 0 (source data), not galleryImages.length (derived array always contains mainImage)"
  - "galleryImages array builds mainImage first, then gallery entries — consistent with cruise pattern"

patterns-established:
  - "Gallery fallback pattern: check source Sanity field not derived array to avoid false positives"

requirements-completed: []

# Metrics
duration: 15min
completed: 2026-04-01
---

# Phase 11 Plan 01: ImageGallery Shared + Tour Gallery Summary

**ImageGallery moved to shared/ and wired into tour detail page with gallery-or-single-hero conditional using tour.gallery source check**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-04-01T08:00:00Z
- **Completed:** 2026-04-01T08:15:00Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- ImageGallery component relocated from `cruise/` to `shared/` with zero logic changes — now reusable across product types
- Cruise detail page import updated to new path — no behavior change
- Tour detail page wired to show full gallery grid + lightbox when `tour.gallery` has entries in Sanity
- Tour detail page falls back to single 21:9 hero image when tour has no gallery entries (only mainImage)

## Task Commits

Each task was committed atomically:

1. **Task 1: Move ImageGallery to shared/ and update cruise import** - `605cb46` (refactor)
2. **Task 2: Wire ImageGallery into tour detail page with single-image fallback** - `61ae448` (feat)

**Plan metadata:** (docs commit below)

## Files Created/Modified
- `src/components/shared/image-gallery.tsx` - ImageGallery component (moved from cruise/, identical content)
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` - Import path updated to shared/
- `src/app/[locale]/(site)/tours/[slug]/page.tsx` - Gallery import, getLqip import, galleryImages build, conditional gallery/hero render

## Decisions Made
- Gallery render condition checks `tour.gallery?.length > 0` (source Sanity data), not `galleryImages.length > 0` (derived array). Reason: galleryImages always contains mainImage when Sanity is configured, so checking derived array would never trigger the single-hero fallback.
- galleryImages array: mainImage first, then gallery entries — consistent with cruise detail pattern.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Removed pre-existing unused `locales` import from tour detail page**
- **Found during:** Task 2 (wiring tour detail page)
- **Issue:** `import { locales } from "@/i18n/config"` was unused and caused biome error (noUnusedImports)
- **Fix:** Removed the unused import
- **Files modified:** src/app/[locale]/(site)/tours/[slug]/page.tsx
- **Verification:** biome check passes with zero errors
- **Committed in:** 61ae448 (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - pre-existing unused import causing lint error)
**Impact on plan:** Minor cleanup, no scope creep.

## Issues Encountered
None — plan executed cleanly. Type check and lint pass with zero errors.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- ImageGallery now shared — any future product detail page (packages, etc.) can import from `@/components/shared/image-gallery`
- Tour gallery displays correctly when `gallery[]` entries are added to Sanity tour documents
- Plan 02 (next in phase 11) can proceed

---
*Phase: 11-page-polish-tours*
*Completed: 2026-04-01*
