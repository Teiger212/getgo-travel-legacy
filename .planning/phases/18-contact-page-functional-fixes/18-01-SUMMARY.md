---
phase: 18-contact-page-functional-fixes
plan: "01"
subsystem: seo-structured-data, sanity-schema, footer
tags: [json-ld, social-links, sanity-schema, structured-data, rating, footer]
dependency_graph:
  requires: []
  provides:
    - CMS-driven aggregateRating in Organization JSON-LD
    - Real social URLs in footer (Facebook + TripAdvisor)
    - ratingValue/ratingCount/bestRating on siteSettings Sanity schema
  affects:
    - src/lib/structured-data.ts
    - src/sanity/schemas/site-settings.ts
    - src/components/layout/footer.tsx
    - src/app/[locale]/(site)/contact/page.tsx
    - src/app/[locale]/(site)/about/page.tsx
    - src/app/[locale]/(site)/page.tsx
tech_stack:
  added: []
  patterns:
    - Path-aware bare domain URL filter for social link validation
    - Conditional spread pattern for optional JSON-LD properties
key_files:
  created: []
  modified:
    - src/sanity/schemas/site-settings.ts
    - src/sanity/lib/queries.ts
    - src/sanity/types.generated.ts
    - src/components/layout/footer.tsx
    - src/lib/structured-data.ts
    - src/lib/__tests__/structured-data.test.ts
    - src/app/[locale]/(site)/contact/page.tsx
    - src/app/[locale]/(site)/about/page.tsx
    - src/app/[locale]/(site)/page.tsx
decisions:
  - Path-aware isRealUrl filter: checks pathname segments > 0 for known social platforms, not just hostname match, so profile URLs (facebook.com/GetGoTravel/) pass but bare domains (facebook.com) are rejected
  - aggregateRating omitted entirely when CMS fields null/empty — truthy check on both ratingValue AND ratingCount required
  - TripAdvisor URL always hardcoded as fallback in sameAs (known-good URL) plus any real social URLs from Sanity
metrics:
  duration: ~15 minutes
  completed_date: "2026-04-03"
  tasks_completed: 2
  tasks_total: 2
  files_changed: 9
---

# Phase 18 Plan 01: Fix Social Links and JSON-LD Rating Summary

Real Facebook + TripAdvisor social URLs in footer with bare-domain filtering, and CMS-driven aggregateRating in Organization JSON-LD (omitted when Sanity fields are empty).

## What Was Built

**Task 1: Sanity schema rating fields + footer filtering**

- Added `ratingValue`, `ratingCount`, `bestRating` fields to the siteSettings Sanity schema with validation rules
- Added the three fields to the `SITE_SETTINGS_QUERY` GROQ projection
- Ran `pnpm typegen` — `types.generated.ts` now reflects new fields (nullable numbers on SITE_SETTINGS_QUERY_RESULT)
- Replaced `fallbackSocialLinks` bare platform domains with real GetGo Travel URLs: `https://www.facebook.com/GetGoTravel/` and `https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html`
- Added path-aware filter before social links `.map()` — bare domains (no path segments) are skipped; real profile URLs with paths pass through

**Task 2: JSON-LD CMS-driven aggregateRating + real sameAs + test updates**

- Updated `TRIPADVISOR_URL` constant to real URL (`d34034868`, `Getgo_Travel` lowercase)
- Extended `generateOrganizationJsonLd` signature with `ratingValue?`, `ratingCount?`, `bestRating?` params
- Replaced hardcoded `aggregateRating: { ratingValue: "5.0", ratingCount: "500" }` with conditional spread — omitted entirely when no CMS data
- Same path-aware `isRealUrl` filter applied to `sameAs` construction — bare domains excluded, TripAdvisor always included as hardcoded fallback
- Contact page: removed `aggregateRating={{ ratingValue: 5.0, ratingCount: 500, bestRating: 5 }}`, replaced with conditional prop spread from `settings.ratingValue/ratingCount`
- About page: updated `generateOrganizationJsonLd()` call (was zero-args) to pass `socialLinks`, `locale`, `ratingValue`, `ratingCount`, `bestRating` from fetched settings
- Homepage: added `ratingValue`, `ratingCount`, `bestRating` to existing `generateOrganizationJsonLd` call
- Test updates: new TripAdvisor URL in 2 existing assertions, 3 new tests (bare domain filter, omit aggregateRating, include aggregateRating with data)

## Decisions Made

| Decision | Rationale |
|----------|-----------|
| Path-aware bare domain detection | `hostname === "facebook.com"` alone would block `facebook.com/GetGoTravel/`. Checking `pathname.split("/").filter(Boolean).length > 0` correctly distinguishes profile URLs from bare domains |
| aggregateRating omitted when null | Trust positioning is core to the brand — fabricated ratings erode trust more than having no rating at all |
| TripAdvisor hardcoded in sameAs | Known-good verified URL; always included regardless of Sanity content |

## Deviations from Plan

**[Rule 1 - Bug] Fixed isRealUrl logic — bare domain filter was too aggressive**

- **Found during:** Task 2 test run
- **Issue:** Original filter rejected `facebook.com/getgo` (valid profile URL) because hostname matched bareDomains list, regardless of path
- **Fix:** Added path segment check — for known social platforms, require at least 1 non-empty path segment
- **Files modified:** `src/lib/structured-data.ts`, `src/components/layout/footer.tsx`
- **Commit:** aade11c (same Task 2 commit)

## Test Results

- 72/72 unit tests passing
- `pnpm exec tsc --noEmit` exits 0 (no type errors)
- `pnpm build` not runnable in this environment (Sanity CDN network timeout — pre-existing environment constraint, not related to this plan's changes)

## Known Stubs

None — all functionality is fully wired. Rating data will be null until entered in Sanity Studio, at which point `aggregateRating` will appear in JSON-LD automatically.

## Self-Check: PASSED
