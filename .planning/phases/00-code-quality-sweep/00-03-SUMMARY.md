---
phase: 00-code-quality-sweep
plan: "03"
subsystem: conventions, polish
tags: [next-image, i18n, suspense, biome, isr, framer-motion, metadata]

requires:
  - phase: 00-code-quality-sweep
    provides: [BASE_URL centralized, bug fixes]
provides:
  - next/image in portable-text renderer
  - Suspense skeletons for product grids
  - buildPageMetadata helper for consistent metadata
  - Lazy-loaded Framer Motion wrappers
  - Counter RAF leak fixed
  - Dead footer/header links removed
affects: [phase-1, phase-2]

tech-stack:
  added: []
  patterns:
    - "buildPageMetadata() for static page metadata"
    - "ProductGridSkeleton for Suspense fallbacks"
    - "Lazy animation components via next/dynamic"

key-files:
  created:
    - src/components/shared/product-grid-skeleton.tsx
    - src/components/animations/lazy.tsx
  modified:
    - src/components/shared/portable-text.tsx
    - src/components/animations/counter.tsx
    - src/components/layout/header.tsx
    - src/components/layout/mobile-nav.tsx
    - src/components/layout/footer.tsx
    - src/lib/i18n-metadata.ts
    - src/app/[locale]/layout.tsx

key-decisions:
  - "Lazy animation barrel kept as opt-in — direct imports preserved for type safety"
  - "Footer privacy/terms links kept as non-link spans (v2 TODO)"

patterns-established:
  - "buildPageMetadata() for all static page metadata"
  - "ProductGridSkeleton as standard Suspense fallback"

requirements-completed: [QUAL-03]

duration: 30min
completed: 2026-03-22
---

# Plan 03: Convention Alignment Summary

**next/image in portable-text, Suspense skeletons, metadata helper, dead links removed, Biome clean**

## Performance

- **Duration:** ~30 min
- **Tasks:** 11/11
- **Files modified:** 27 (including Biome auto-fix)

## Accomplishments
- Replaced bare `<img>` with `next/image` in portable-text renderer
- Extracted hardcoded "Day" label in tour itinerary to i18n
- Added ProductGridSkeleton Suspense fallbacks to cruise and tour grids
- Fixed explore page over-fetching (TOURS_QUERY -> FEATURED_TOURS_QUERY)
- Fixed unsafe blurDataURL type assertion in about page
- Created lazy-loaded Framer Motion animation wrappers
- Fixed counter RAF leak on unmount
- Removed dead footer links and replaced /book CTA with /contact
- Created shared buildPageMetadata helper, applied to 3 pages
- Converted locale layout to async generateMetadata
- Ran Biome auto-fix: 27 files formatted, 0 errors

## Task Commits

1. **Task 01: Replace bare img with next/image** - `ee7276b`
2. **Task 02: Extract hardcoded Day label** - `73567b0`
3. **Task 03: Add Suspense skeletons** - `1fe5c5f`
4. **Task 04: Fix explore over-fetching** - `1aadc35`
5. **Task 05: Fix blurDataURL type assertion** - `58c5b2a`
6. **Task 06: Lazy-load Framer Motion** - `e9be354`
7. **Task 07: Fix counter RAF leak** - `f6d3fe3`
8. **Task 08: Remove dead links** - `dcfc5f6`
9. **Task 09: Create buildPageMetadata** - `45b6b5f`
10. **Task 10: Fix layout generateMetadata** - `eb4e0bf`
11. **Task 11: Run Biome auto-fix** - `ceca444`

## Decisions Made
- Lazy animation barrel (lazy.tsx) is opt-in — direct barrel kept for type safety
- Footer privacy/terms converted to non-link spans with v2 TODO comment
- Image gallery aria-labels left as hardcoded English — pure a11y concern, minimal SEO impact

## Deviations from Plan
None

## Issues Encountered
None

## User Setup Required
None

## Next Phase Readiness
- Phase 00 code quality sweep complete
- All conventions aligned, Biome clean, type check passes
- Ready for Phase 1 (CI/CD + Infrastructure Foundation)

---
*Phase: 00-code-quality-sweep*
*Completed: 2026-03-22*
