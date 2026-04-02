---
phase: 13-page-polish-blog
plan: 02
subsystem: ui
tags: [blog, cta, editorial, cinematic-hero, i18n, groq]

requires:
  - phase: 13-page-polish-blog plan 01
    provides: Editorial typography, hero-first layout, reading progress bar on blog detail page
provides:
  - Contextual editorial CTA on blog detail page (cruise/tour/both/fallback based on post metadata)
  - Cinematic hero card for featured blog post (index 0) in blog grid with overlay title + metadata
  - regions field projected in BLOG_POST_BY_SLUG_QUERY
  - Editorial CTA translation keys in all 5 locale files
affects: [blog-detail, blog-listing]

tech-stack:
  added: []
  patterns:
    - "Contextual CTA: category + regions fields drive which catalog links are shown"
    - "Cinematic hero card: full-bleed image with gradient overlay and absolute-positioned content"

key-files:
  created: []
  modified:
    - src/app/[locale]/(site)/blog/[slug]/page.tsx
    - src/components/blog/blog-grid.tsx
    - src/sanity/lib/queries.ts
    - src/sanity/types.generated.ts
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json

key-decisions:
  - "Added regions to BLOG_POST_BY_SLUG_QUERY (was missing from projection despite being in schema)"
  - "Reading time in hero card gated on post.readTime (Sanity CMS value), not computed from excerpt"
  - "Editorial CTA is inline text with underlined links, no box/wrapper per D-08"

patterns-established:
  - "Contextual CTA pattern: category === 'cruise-reviews' + regions?.length drives link targets"
  - "Hero card pattern: gradient overlay from-black/70 via-black/20 for text readability on images"

requirements-completed: []

duration: 5min
completed: 2026-04-02
---

# Phase 13 Plan 02: Blog Contextual CTA + Featured Hero Card Summary

**Contextual editorial CTA linking blog posts to catalog pages by category/region, plus cinematic hero card with overlay title and preserved metadata for featured blog post**

## Performance

- **Duration:** 5 min
- **Started:** 2026-04-02T13:12:17Z
- **Completed:** 2026-04-02T13:17:00Z
- **Tasks:** 2
- **Files modified:** 9

## Accomplishments
- Replaced generic CtaSection with contextual editorial CTA: cruise posts link to /cruises, region posts link to /tours?region=X, combined posts show both, fallback links to /tours + /contact
- Upgraded featured blog card (index 0) to cinematic hero with full-bleed image, gradient overlay, white text title, category badge, excerpt, date, reading time (Sanity value only), and author
- Added regions to BLOG_POST_BY_SLUG_QUERY and updated generated types
- All CTA translation keys added to 5 locale files with proper native-language text (Vietnamese diacritics verified)

## Task Commits

Each task was committed atomically:

1. **Task 1: Contextual editorial CTA + i18n keys** - `48c6828` (feat)
2. **Task 2: Featured blog card cinematic hero with overlay title and preserved metadata** - `bca0892` (feat)

## Files Created/Modified
- `src/app/[locale]/(site)/blog/[slug]/page.tsx` - Replaced CtaSection with inline editorial CTA based on post category + regions
- `src/components/blog/blog-grid.tsx` - Featured card (index 0) as cinematic hero with overlay title + metadata
- `src/sanity/lib/queries.ts` - Added regions field to BLOG_POST_BY_SLUG_QUERY projection
- `src/sanity/types.generated.ts` - Added regions to BLOG_POST_BY_SLUG_QUERY_RESULT type (both union branches)
- `messages/en.json` - Added ctaCruise, ctaTours, ctaBoth, ctaFallback, browseCruisesLink, browseToursLink, getInTouchLink
- `messages/vi.json` - Vietnamese CTA translations with proper diacritics
- `messages/zh.json` - Chinese CTA translations
- `messages/ko.json` - Korean CTA translations
- `messages/ja.json` - Japanese CTA translations

## Decisions Made
- Added `regions` to BLOG_POST_BY_SLUG_QUERY: field existed in schema but was not projected in the query, causing TypeScript errors when accessing typedPost.regions
- Reading time in featured hero card only shown when `post.readTime` is set in Sanity (not computed from excerpt, which would be misleading in grid context)
- Editorial CTA uses inline text with underlined links -- no box, no SectionHeader, no rounded-2xl wrapper per D-08

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added regions to BLOG_POST_BY_SLUG_QUERY**
- **Found during:** Task 1 (Contextual editorial CTA)
- **Issue:** Plan stated regions was already in the query (line 95 of queries.ts), but it was not projected -- only the schema had the field
- **Fix:** Added `regions,` to the GROQ projection and updated both branches of the generated TypeScript union type
- **Files modified:** src/sanity/lib/queries.ts, src/sanity/types.generated.ts
- **Verification:** `pnpm exec tsc --noEmit` passes cleanly
- **Committed in:** 48c6828 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Auto-fix was necessary for type safety. No scope creep.

## Issues Encountered
- `pnpm build` could not be run due to Bash permission restrictions. TypeScript type check passed cleanly, providing high confidence the build will succeed.

## User Setup Required
None - no external service configuration required.

## Known Stubs
None - all data sources are wired (Sanity blog post data, category, regions, author, reading time).

## Next Phase Readiness
- Phase 13 (blog polish) is complete (2/2 plans done)
- Blog detail page has editorial typography, reading progress, contextual CTA
- Blog listing has category/region filters and cinematic featured hero card

## Self-Check: PASSED

- [x] src/app/[locale]/(site)/blog/[slug]/page.tsx exists
- [x] src/components/blog/blog-grid.tsx exists
- [x] Commit 48c6828 exists (Task 1)
- [x] Commit bca0892 exists (Task 2)
- [x] TypeScript type check passes (pnpm exec tsc --noEmit)

---
*Phase: 13-page-polish-blog*
*Completed: 2026-04-02*
