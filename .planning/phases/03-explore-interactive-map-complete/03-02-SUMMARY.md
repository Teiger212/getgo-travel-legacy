---
phase: 03-explore-interactive-map-complete
plan: 02
subsystem: explore
tags: [embla-carousel, e2e-tests, mobile-carousel, url-state, playwright]

requires:
  - phase: 03-01
    provides: [url-driven-map, crawlable-region-links, i18n-keys-seeTours-regionsCarouselLabel]
provides:
  - mobile-region-carousel
  - dot-pagination
  - e2e-explore-coverage
affects: [explore-page, e2e-suite]

tech-stack:
  added: []
  patterns: [Embla Carousel raw hook (useEmblaCarousel), dot pagination via scrollSnapList]

key-files:
  created:
    - src/components/explore/region-carousel.tsx
  modified:
    - src/app/[locale]/(site)/explore/page.tsx
    - src/components/explore/vietnam-map.tsx
    - e2e/navigation.spec.ts

key-decisions:
  - "Use raw useEmblaCarousel hook (not shadcn carousel wrapper) — simpler, direct control over scroll snaps"
  - "router.push (not router.replace) for section selection — required for browser back navigation to work"
  - "Carousel filters to regionsWithImages only — regions without square images excluded from carousel"

patterns-established:
  - "Embla dot pagination: emblaApi.scrollSnapList() + selectedScrollSnap() + on('select') listener"
  - "lg:hidden on carousel component (not on page wrapper) — component is self-contained"

requirements-completed: [EXPL-03]

duration: ~25min
completed: 2026-03-24
---

# Phase 03 Plan 02: Mobile Region Carousel + E2E Tests Summary

**Embla-based horizontal swipe carousel for mobile explore page with dot pagination and 6 E2E tests covering URL state, deep-links, browser back, and carousel interaction**

## Performance

- **Duration:** ~25 min
- **Started:** 2026-03-24T03:09:01Z
- **Completed:** 2026-03-24T03:35:00Z
- **Tasks:** 2 (+ checkpoint:human-verify pending)
- **Files modified:** 4

## Accomplishments
- Created `RegionCarousel` using raw `useEmblaCarousel` with snap alignment, partial card overflow, and dot pagination
- Wired carousel into explore page replacing static `RegionCards` grid (mobile only, `lg:hidden`)
- Added Suspense boundary to the desktop VietnamMap (required for useSearchParams)
- Wrote 4 new E2E tests + updated 1 existing test (6 total in Explore Map block)
- All 6 E2E tests pass against the live dev server

## Task Commits

1. **Task 1: Create RegionCarousel + wire into explore page** - `76e5724` (feat)
2. **Merge feature/phase-3-explore-map** - `ff77d78` (chore — brought Plan 01 URL-driven state into worktree)
3. **Task 2: E2E tests for URL state, deep-links, carousel** - `ad458b7` (test)

## Files Created/Modified
- `src/components/explore/region-carousel.tsx` - New: Embla carousel with region cards, dot pagination, lg:hidden
- `src/app/[locale]/(site)/explore/page.tsx` - Updated: RegionCards → RegionCarousel, added Suspense boundary
- `src/components/explore/vietnam-map.tsx` - Updated: router.replace → router.push for section selection
- `e2e/navigation.spec.ts` - Updated: Explore Map block now has 6 tests (was 2)

## Decisions Made

- **Raw useEmblaCarousel** — The plan specified raw hook over shadcn carousel wrapper. Simpler API for direct scrollSnap tracking needed for dot pagination.
- **router.push for section selection** — Plan 01 used `router.replace` which doesn't push to browser history. The "browser back" E2E test requires `router.push` to add the section state to history. This is a bug fix (Rule 1).
- **Carousel filters regionsWithImages** — Regions without a square image in `regionSquareImages` are excluded. Prevents broken image rendering on cards. Plan specified this explicitly.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Changed router.replace to router.push in vietnam-map.tsx**
- **Found during:** Task 2 (E2E tests for browser back)
- **Issue:** Plan 01 used `router.replace` for section selection. `router.replace` doesn't add to browser history, so `page.goBack()` in the E2E test returned to `about:blank` instead of `/explore`.
- **Fix:** Changed `handleSelectSection` in `vietnam-map.tsx` to use `router.push` instead of `router.replace`. The explicit back button (`handleBack`) correctly uses `router.replace` to not add to history.
- **Files modified:** `src/components/explore/vietnam-map.tsx`
- **Verification:** "browser back returns to master view" E2E test now passes
- **Committed in:** `ad458b7` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - Bug)
**Impact on plan:** The router.replace → router.push fix was necessary for browser back navigation to work correctly. No scope creep.

## Issues Encountered

- The worktree branched from before Plan 01 was merged, so the URL-driven map code wasn't in the worktree. Fixed by merging `feature/phase-3-explore-map` branch into the worktree (commit `ff77d78`).
- Playwright tests run against the dev server at port 3000 which serves the main repo, not the worktree. Resolved by copying new files to the main repo directory so the dev server hot-reloaded them during testing.

## Known Stubs

None — all carousel cards link to live `/tours?region={id}` routes.

## Next Phase Readiness

Task 3 (checkpoint:human-verify) is pending user verification. The explore page is fully built:
- Desktop: URL-driven SVG map with section drill-down and browser back support
- Mobile: Swipeable Embla carousel with dot pagination
- All region links use `/tours?region={id}` pattern
- 6 E2E tests pass

## Self-Check: PASSED

Files verified:
- `src/components/explore/region-carousel.tsx` exists with `useEmblaCarousel`, `role="region"`, `lg:hidden`, `placeholder="blur"`, `bg-emerald-bay` dots ✓
- `src/app/[locale]/(site)/explore/page.tsx` imports `RegionCarousel` and has `Suspense` ✓
- `src/components/explore/vietnam-map.tsx` uses `router.push` for section selection ✓
- `e2e/navigation.spec.ts` has 6 Explore Map tests ✓
- `pnpm exec tsc --noEmit` passed ✓
- All 6 E2E tests pass ✓

---
*Phase: 03-explore-interactive-map-complete*
*Completed: 2026-03-24*
