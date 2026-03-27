---
phase: quick
plan: 260328-1sa
subsystem: seo, security
tags: [sitemap, xss, sanity, groq, defineQuery]

provides:
  - "Sitemap with real _updatedAt from Sanity CMS"
  - "XSS-safe email subject in contact form"
  - "Root not-found.tsx working outside i18n context"
affects: [sitemap, contact-form, queries]

tech-stack:
  added: []
  patterns:
    - "defineQuery() for all GROQ queries (enables type generation)"
    - "Slug queries include _updatedAt for sitemap consumption"

key-files:
  created: []
  modified:
    - src/sanity/lib/queries.ts
    - src/sanity/types.generated.ts
    - src/app/sitemap.ts

key-decisions:
  - "queries.ts migrated from groq to defineQuery for Sanity typegen support"
  - "Blog sitemap entries deduplicate across locales, picking latest _updatedAt"

requirements-completed: []

duration: 3min
completed: 2026-03-28
---

# Quick 260328-1sa: Fix Critical Audit Findings Summary

**Sitemap wired to real Sanity _updatedAt timestamps; XSS and root 404 fixes verified as pre-resolved**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-27T18:24:03Z
- **Completed:** 2026-03-27T18:26:36Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Sitemap now uses actual `_updatedAt` from Sanity for cruise, tour, and blog entries instead of `new Date()`
- Blog sitemap entries deduplicated across locales with most recent `_updatedAt` selected
- Queries migrated from `groq` tagged templates to `defineQuery()` for Sanity typegen compatibility
- Verified XSS fix in contact.ts and root not-found.tsx Link import were already in place (pre-resolved)

## Task Commits

1. **Task 1: Fix XSS in contact email subject + root not-found Link import** - Pre-resolved (both fixes already committed)
2. **Task 2: Add _updatedAt to slug queries and wire into sitemap** - `86382e8` (fix)

## Files Created/Modified
- `src/sanity/lib/queries.ts` - Migrated groq to defineQuery, added _updatedAt to all 3 slug queries
- `src/sanity/types.generated.ts` - Regenerated types reflecting new query shapes
- `src/app/sitemap.ts` - Uses real _updatedAt for lastModified on dynamic entries

## Decisions Made
- queries.ts groq-to-defineQuery migration included in this commit since the _updatedAt additions depend on the same file changes
- Blog entries use Map-based deduplication to pick latest _updatedAt across locale variants

## Deviations from Plan

### Pre-resolved Items

**Task 1 (XSS + not-found):** Both fixes were already committed in prior work:
- `escapeHtml(parsed.data.product)` already present on line 38 of contact.ts
- `import Link from "next/link"` already present on line 4 of not-found.tsx

No code changes needed for Task 1. Verified with type-check.

### Included with Task 2

**[Rule 3 - Blocking] queries.ts groq-to-defineQuery migration**
- The queries.ts file had uncommitted changes migrating from `groq` to `defineQuery` (from a prior audit)
- These changes were necessary for the _updatedAt additions to work correctly with typegen
- Committed together as a single atomic unit

---

**Total deviations:** 1 pre-resolved task, 1 bundled migration
**Impact on plan:** No scope creep. Pre-resolved items reduce commit count from 2 to 1.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Verification
- `pnpm exec tsc --noEmit` passes
- `pnpm build` succeeds (sitemap.xml generated)
- All 3 slug queries include `_updatedAt`
- Sitemap dynamic entries use real dates from Sanity

---
*Quick task: 260328-1sa*
*Completed: 2026-03-28*
