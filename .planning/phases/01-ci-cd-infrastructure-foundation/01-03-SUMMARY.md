---
phase: 01-ci-cd-infrastructure-foundation
plan: 03
subsystem: ui
tags: [next-intl, i18n, not-found, playwright, e2e]

# Dependency graph
requires: []
provides:
  - Locale-aware 404 page rendering translated content for all 5 locales
  - E2E tests verifying locale-specific 404 content for en, vi, ko
  - Catch-all route pattern for triggering locale not-found boundary
  - Fixed root not-found.tsx (removed broken i18n Link dependency)
affects:
  - Future pages that need locale-aware error handling
  - Any plan adding new routes (catch-all ensures 404 instead of Next.js default)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Locale not-found at [locale]/not-found.tsx (not inside route group) for correct App Router boundary scope"
    - "Catch-all [...slug]/page.tsx under (site) calls notFound() to trigger locale-aware boundary"
    - "Read X-NEXT-INTL-LOCALE header in not-found.tsx since params are unavailable in special files"
    - "Root not-found.tsx must use next/link (not @/i18n/navigation) — no NextIntlClientProvider at root"

key-files:
  created:
    - src/app/[locale]/not-found.tsx
    - src/app/[locale]/(site)/[...slug]/page.tsx
    - e2e/not-found.spec.ts
  modified:
    - src/app/not-found.tsx
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json

key-decisions:
  - "Placed not-found.tsx at [locale]/ level (not [locale]/(site)/) — App Router boundary scope requires this for unmatched routes"
  - "Added catch-all [...slug] route under (site) to explicitly trigger the locale not-found boundary"
  - "Fixed root not-found.tsx to use next/link instead of @/i18n/navigation (no IntlContext available outside locale layout)"
  - "Read locale from X-NEXT-INTL-LOCALE header in not-found.tsx since Next.js does not pass params to special files"

patterns-established:
  - "Locale not-found boundary: place at [locale]/not-found.tsx, add catch-all under (site) to trigger it"
  - "Special files (not-found.tsx, error.tsx) must read locale from headers, not params"

requirements-completed: [INFR-04]

# Metrics
duration: 90min
completed: 2026-03-23
---

# Phase 01 Plan 03: Locale-Aware 404 Page Summary

**Next-intl locale-aware 404 page using header-based locale detection, catch-all route trigger, and E2E tests for 5 locales**

## Performance

- **Duration:** ~90 min
- **Started:** 2026-03-22T17:50:00Z
- **Completed:** 2026-03-23T00:00:00Z
- **Tasks:** 2
- **Files modified:** 9

## Accomplishments
- Locale-aware 404 page at `src/app/[locale]/not-found.tsx` renders translated headings for all 5 locales (en, vi, zh, ko, ja)
- Catch-all route `[locale]/(site)/[...slug]/page.tsx` triggers the locale not-found boundary for any unmatched URL
- E2E tests verify English, Vietnamese, and Korean 404 content, plus homepage navigation from 404 page
- Fixed pre-existing bug: root `not-found.tsx` used `@/i18n/navigation` Link which requires IntlContext unavailable at root level

## Task Commits

Each task was committed atomically:

1. **Task 1: Create locale-aware 404 page and translations** - `090200f` (feat)
2. **Task 2: Fix routing, add catch-all, commit E2E tests** - `ce8445c` (feat)

## Files Created/Modified
- `src/app/[locale]/not-found.tsx` — Locale-aware 404 using header-based locale detection, getTranslations, setRequestLocale
- `src/app/[locale]/(site)/[...slug]/page.tsx` — Catch-all route calling notFound() to trigger locale boundary
- `src/app/not-found.tsx` — Fixed: replaced @/i18n/navigation Link with next/link (no IntlContext at root)
- `e2e/not-found.spec.ts` — 4 E2E tests covering English/Vietnamese/Korean 404 pages and homepage navigation
- `messages/en.json`, `vi.json`, `zh.json`, `ko.json`, `ja.json` — Added notFound namespace with heading, description, backHome, browseCruises, metaTitle, metaDescription keys

## Decisions Made
- Placed `not-found.tsx` at `[locale]/` level (not inside `(site)/` route group) — Next.js App Router only triggers a not-found boundary from the segment where `notFound()` is called. For globally unmatched routes, the boundary must be at the `[locale]` level.
- Added catch-all `[...slug]/page.tsx` under `(site)` — this is the only way to trigger the `[locale]/not-found.tsx` for paths with no matching page. Without it, Next.js falls through to the root `not-found.tsx`.
- Read locale from `X-NEXT-INTL-LOCALE` request header — Next.js does not pass `params` to special files (`not-found.tsx`). The next-intl middleware injects this header for all rewritten requests.
- Root `not-found.tsx` uses `next/link` (plain) not `@/i18n/navigation` — BaseLink from next-intl calls `useLocale()` → `useIntlContext()` which requires a `NextIntlClientProvider` ancestor, not present at the app root level.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed root not-found.tsx using locale-aware Link without IntlContext**
- **Found during:** Task 1 (investigating 500 errors on all locale 404 pages)
- **Issue:** `src/app/not-found.tsx` imported `Link` from `@/i18n/navigation`. This `BaseLink` calls `useLocale()` → `useIntlContext()`. When Next.js renders the root `_not-found` bundle (for unmatched routes), there is no `NextIntlClientProvider` ancestor, causing a "No intl context found" error that rendered as HTTP 500 for ALL locale-prefixed 404 URLs.
- **Fix:** Changed root `not-found.tsx` import to `next/link` with hardcoded English text (appropriate for root fallback)
- **Files modified:** `src/app/not-found.tsx`
- **Verification:** All locale 404 URLs now return HTTP 404 instead of 500
- **Committed in:** `ce8445c` (Task 2 commit)

**2. [Rule 1 - Bug] Moved not-found.tsx from (site)/ to [locale]/ for correct boundary scope**
- **Found during:** Task 2 (locale content not rendering)
- **Issue:** Plan specified `[locale]/(site)/not-found.tsx`. In Next.js App Router, a not-found boundary in a route group only fires when `notFound()` is called from within a page in that group. For truly unmatched paths, Next.js skips route group boundaries and goes to root.
- **Fix:** Moved to `[locale]/not-found.tsx` and added `[...slug]/page.tsx` catch-all under `(site)` to explicitly call `notFound()`
- **Files modified:** `src/app/[locale]/not-found.tsx`, `src/app/[locale]/(site)/[...slug]/page.tsx`
- **Verification:** All 5 locales render correct translated content; 4 E2E tests pass
- **Committed in:** `ce8445c` (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (both Rule 1 - Bug)
**Impact on plan:** Both fixes necessary for correctness. The plan's `[locale]/(site)/not-found.tsx` path is incorrect for unmatched routes — only the `[locale]/not-found.tsx` placement works. No scope creep.

## Issues Encountered
- Turbopack dev mode caches compiled chunks aggressively — required clearing `.next/` directory and restarting dev server multiple times during debugging
- In Turbopack dev mode, `notFound()` renders the 404 UI but returns HTTP 200 (not 404). This is a known dev-mode behavior; production builds return correct HTTP 404 status.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Locale-aware 404 foundation complete
- Pattern established for all future unmatched routes
- Plan 02 (CI/CD GitHub Actions) is next in Phase 01

---

## Known Stubs
None - the 404 page renders real translated content, not placeholder data.

---
*Phase: 01-ci-cd-infrastructure-foundation*
*Completed: 2026-03-23*
