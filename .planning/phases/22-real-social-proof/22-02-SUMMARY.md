---
phase: 22-real-social-proof
plan: 02
subsystem: ui
tags: [react, next-intl, sanity, social-proof, testimonials, svg]

requires:
  - phase: 22-01
    provides: externalReview Sanity schema, FEATURED_EXTERNAL_REVIEWS_QUERY, SanityExternalReview type
provides:
  - PlatformBadge components (GoogleBadge, TripAdvisorBadge) with inline SVGs
  - Refactored TestimonialsSection accepting ExternalReview[] with platform attribution
  - Homepage wired to fetch external reviews from Sanity
  - E2E test for homepage review section
affects: []

tech-stack:
  added: []
  patterns:
    - "Platform badge pattern: inline SVG + text-xs label in server component, consumed by client component"

key-files:
  created:
    - src/components/shared/platform-badge.tsx
    - e2e/homepage-reviews.spec.ts
  modified:
    - src/components/home/testimonials-section.tsx
    - src/app/[locale]/(site)/page.tsx
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json

key-decisions:
  - "No aggregate scores anywhere -- individual star ratings per card only, per user decision 1"
  - "Platform badges are inline SVGs (no external requests, no image imports)"
  - "E2E tests defensive -- handle both reviews-exist and no-reviews states"

patterns-established:
  - "Inline SVG badge pattern: server component with cn() className prop, consumed by client components"

requirements-completed: [SOCIAL-PROOF]

duration: 4min
completed: 2026-04-04
---

# Phase 22 Plan 02: Frontend Social Proof Summary

**Homepage testimonials section with TripAdvisor/Google platform badges, individual star ratings, and external review data wiring from Sanity**

## Performance

- **Duration:** 4 min
- **Started:** 2026-04-04T09:47:00Z
- **Completed:** 2026-04-04T09:51:00Z
- **Tasks:** 2 (+ 1 checkpoint pending)
- **Files modified:** 9

## Accomplishments
- Created PlatformBadge components with inline SVGs for Google (4-color G) and TripAdvisor (green owl)
- Refactored TestimonialsSection to accept ExternalReview[] with platform badges, review dates, and platform URL links
- Wired homepage to fetch FEATURED_EXTERNAL_REVIEWS_QUERY (no language param needed, flat type)
- Added verifiedReview i18n key to all 5 locale files
- Created E2E test for homepage review section rendering and external platform links

## Task Commits

Each task was committed atomically:

1. **Task 1: Create PlatformBadge components and refactor TestimonialsSection** - `3bf5cad` (feat)
2. **Task 2: Wire homepage data fetching, add i18n keys, and write E2E test** - `e0fe7da` (feat)

## Files Created/Modified
- `src/components/shared/platform-badge.tsx` - GoogleBadge, TripAdvisorBadge, PlatformBadge with inline SVGs
- `src/components/home/testimonials-section.tsx` - Refactored to ExternalReview[] with platform badges and review dates
- `src/app/[locale]/(site)/page.tsx` - Fetches FEATURED_EXTERNAL_REVIEWS_QUERY, passes reviews to TestimonialsSection
- `messages/{en,vi,zh,ko,ja}.json` - Added verifiedReview key in home namespace
- `e2e/homepage-reviews.spec.ts` - E2E test for review section rendering and platform links

## Decisions Made
- No aggregate scores anywhere -- individual star ratings per card only, per user review feedback
- Platform badges are inline SVGs (no external image requests, no trademark CDN dependencies)
- E2E tests handle both "reviews exist" and "no reviews in Sanity" states gracefully

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Build fails in worktree due to dotenvx unable to decrypt Sanity env vars (pre-existing worktree issue). Type check passes cleanly.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- External reviews section fully wired; will render reviews once content is entered in Sanity Studio
- Section returns null when no featured reviews exist (graceful empty state)
- Checkpoint pending for visual QA once reviews are added to Sanity

---
*Phase: 22-real-social-proof*
*Completed: 2026-04-04*
