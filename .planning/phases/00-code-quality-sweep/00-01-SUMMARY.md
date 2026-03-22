---
phase: 00-code-quality-sweep
plan: "01"
subsystem: security, i18n, quality
tags: [csp, groq, next-intl, revalidation, a11y]

requires: []
provides:
  - Secure CSP without unsafe-eval
  - GROQ injection validation in server action
  - Tag-based revalidation with Translation doc support
  - Locale-aware blog dates
  - i18n-compliant navigation imports
  - Clean HTML semantics (no nested main)
affects: [00-02, 00-03]

tech-stack:
  added: []
  patterns:
    - "localeToBcp47 mapping for date formatting"
    - "revalidateTag with typeToTag mapping for Sanity webhooks"
    - "allowlist validation before GROQ queries"

key-files:
  created: []
  modified:
    - src/components/cruise/cruise-filters.tsx
    - src/components/tour/tour-grid.tsx
    - src/app/not-found.tsx
    - src/app/[locale]/error.tsx
    - src/app/[locale]/(site)/layout.tsx
    - src/app/[locale]/(site)/tours/actions.ts
    - src/app/[locale]/(site)/blog/page.tsx
    - src/app/[locale]/(site)/blog/[slug]/page.tsx
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx
    - src/app/api/revalidate/route.ts
    - src/sanity/lib/queries.ts
    - next.config.ts
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json

key-decisions:
  - "useSearchParams stays from next/navigation (no i18n equivalent exists)"
  - "Root not-found.tsx keeps English strings — locale-aware 404 deferred to Phase 1"
  - "Blog dates use localeToBcp47 mapping with en-US fallback"

patterns-established:
  - "GROQ params validated against allowlists before query execution"
  - "revalidateTag maps Translation child docs to parent content type tags"

requirements-completed: [QUAL-01]

duration: 15min
completed: 2026-03-22
---

# Plan 01: Fix Functional Bugs Summary

**11 security, i18n, and HTML bugs fixed — CSP hardened, GROQ injection blocked, locale-aware dates, tag-based revalidation**

## Performance

- **Duration:** ~15 min
- **Tasks:** 11/11
- **Files modified:** 17

## Accomplishments
- Removed unsafe-eval from CSP and added frame-src for YouTube embeds
- Added GROQ injection validation (locale + region allowlists) in tours server action
- Switched revalidation webhook to revalidateTag with Translation doc type support
- Removed cross-cruise fallback data contamination in cruise detail pages
- Fixed i18n imports, hardcoded English strings, locale-aware date formatting
- Fixed nested main HTML semantics

## Task Commits

1. **Task 01: Replace next/navigation imports** - `5503b4d`
2. **Task 02: Remove unsafe-eval, add frame-src** - `1ba5769`
3. **Task 03: Remove fallback data contamination** - `ec33f0b`
4. **Task 04: Switch to revalidateTag** - `5c3ca71`
5. **Task 05: Add GROQ injection validation** - `750fac5`
6. **Task 06: Fix blog date formatting** - `7cc320c`
7. **Task 07: Fix not-found.tsx Link import** - `99001bf`
8. **Task 08: Extract error.tsx to i18n** - `13766f2`
9. **Task 09: Fix BLOG_SLUGS_QUERY** - `098bc73`
10. **Task 10: Fix nested main elements** - `fb977fe`
11. **Task 11: Remove unused remote pattern** - `aed7812`

## Decisions Made
- useSearchParams has no i18n equivalent — kept from next/navigation
- Root not-found.tsx keeps English strings (outside [locale] segment)
- Blog dates use localeToBcp47 mapping pattern for all 5 locales

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All functional bugs resolved, codebase ready for architecture improvements (Plan 02)
- Type check passes cleanly

---
*Phase: 00-code-quality-sweep*
*Completed: 2026-03-22*
