---
phase: 00-code-quality-sweep
plan: "02"
subsystem: architecture, DRY
tags: [constants, navigation, sitemap, isr, typegen, product-types, react-cache]

requires: []
provides:
  - Centralized BASE_URL in constants.ts
  - Shared navLinks array
  - On-demand ISR via revalidateTag
  - BaseProduct discriminated union type + mapper functions
  - React.cache wrapper for site settings
  - Standardized translation fallback pattern
  - useFilteredCruises extracted to hooks/
  - vietnam-map split into sub-components
affects: [00-03, phase-1, phase-2]

tech-stack:
  added: []
  patterns:
    - "BASE_URL centralized in constants.ts"
    - "navLinks data-driven from src/data/navigation.ts"
    - "On-demand ISR via revalidateTag (no page-level revalidate exports)"
    - "React.cache() for shared server fetches"
    - "translationJoin() helper for GROQ translation fallback"
    - "BaseProduct discriminated union for cruise/tour"

key-files:
  created:
    - src/data/navigation.ts
    - src/data/fallback-cruises.ts
    - src/lib/product-mappers.ts
    - src/hooks/use-filtered-cruises.ts
    - src/components/explore/map-data.ts
    - src/components/explore/map-section-picker.tsx
    - src/components/explore/map-detail-view.tsx
    - src/sanity/types.generated.ts
    - sanity-typegen.json
  modified:
    - src/lib/constants.ts
    - src/sanity/lib/fetch.ts
    - src/sanity/lib/queries.ts
    - src/sanity/types.ts
    - src/app/sitemap.ts
    - src/app/robots.ts
    - src/data/regions.ts

key-decisions:
  - "sanity-typegen deferred — schema extract fails with current sanity.config.ts format"
  - "ProductFilterBar extraction deferred — cruise and tour filters have different enough structures"
  - "Paginated queries kept as raw strings — groq tag doesn't support numeric interpolation"

patterns-established:
  - "translationJoin() for all parent+child GROQ patterns"
  - "getCachedSiteSettings() for per-request dedup"

requirements-completed: [QUAL-02]

duration: 45min
completed: 2026-03-22
---

# Plan 02: Architecture & DRY Cleanup Summary

**Centralized BASE_URL, on-demand ISR, BaseProduct types, Vietnam map split, shared nav/hooks/helpers**

## Performance

- **Duration:** ~45 min
- **Tasks:** 13/15 (2 deferred)
- **Files modified:** 30+

## Accomplishments
- Centralized BASE_URL — zero hardcoded getgotravel.com.vn strings outside constants.ts
- Switched all pages to on-demand ISR via revalidateTag (removed 10 revalidate exports)
- Created BaseProduct discriminated union type with cruise/tour mappers
- Split 579-line vietnam-map.tsx into 4 focused files (main: 46 lines)
- Added React.cache wrapper for site settings fetch dedup
- Added tours and /explore to sitemap
- Extracted navLinks, fallback cruise data, useFilteredCruises hook
- Standardized GROQ translation fallback with translationJoin helper
- Fixed duplicate haiduong province ID

## Task Commits

1. **Task 01: Centralize BASE_URL** - `5b00b90`
2. **Task 02: Extract shared navLinks** - `d2055e9`
3. **Task 03: Extract fallback cruise data** - `2d4ac3b`
4. **Task 04: Add tours/explore to sitemap** - `9cf2fca`
5. **Task 05: Switch to on-demand ISR** - `2d1a69a`
6. **Task 06: Fix duplicate haiduong** - `4077944`
7. **Task 07: Move misplaced components** - `9a50f56`
8. **Task 08: Split vietnam-map.tsx** - `4491c18`
9. **Task 09: React.cache for site settings** - `b020542`
10. **Task 10: BaseProduct discriminated union** - `f1536ca`
11. **Task 11: sanity-typegen config** - `587fc56` (deferred — schema extract fails)
12. **Task 12: Shared ProductFilterBar** - SKIPPED (deferred — filter structures too different)
13. **Task 13: Standardize translation pattern** - `8ba1760`
14. **Task 14: Extract useFilteredCruises** - `805bfb4`
15. **Task 15: groq tag for paginated queries** - `3b06812` (documented limitation)

## Decisions Made
- sanity-typegen deferred: `sanity schema extract` fails because sanity.config.ts uses "use client" directive
- ProductFilterBar extraction deferred: cruise filters (location/duration/rating) and tour filters (region/difficulty) are different enough that a shared component would add complexity
- Paginated queries stay as raw strings: groq tagged template doesn't support numeric interpolation

## Deviations from Plan

### Deferred Items

**1. Task 11 — sanity-typegen generation**
- Config and script added, but actual generation blocked by sanity.config.ts format
- Infrastructure ready: `npm run typegen` will work once config is fixed

**2. Task 12 — Shared ProductFilterBar**
- Skipped: cruise and tour filter bars have different filter types and interactions
- A shared wrapper would add abstraction without meaningful DRY benefit

## Issues Encountered
None

## User Setup Required
None

## Next Phase Readiness
- Architecture cleanup complete, ready for convention fixes (Plan 03)
- All page files under 400 lines, main components under 200 lines
- Type check passes cleanly

---
*Phase: 00-code-quality-sweep*
*Completed: 2026-03-22*
