---
phase: 13-page-polish-blog
plan: 01
subsystem: ui
tags: [portable-text, typography, reading-progress, framer-motion, blog]

requires:
  - phase: 8-blog-infrastructure
    provides: Blog detail page with PortableText rendering, author block, Sanity blog schema
provides:
  - Editorial typography in portable-text.tsx (leading-[1.8], responsive text sizing, pull-quote blockquotes)
  - Article-scoped ReadingProgress client component via CSS selector
  - Hero-first blog detail layout with cinematic aspect ratio and mobile bleed
  - Computed reading time fallback from word count
  - Author avatar in metadata row
affects: [13-page-polish-blog plan 02, blog-detail]

tech-stack:
  added: []
  patterns:
    - "Article-scoped scroll progress via document.querySelector selector (no ref needed from server parent)"
    - "Computed reading time fallback: wordCount / 200 WPM when Sanity readTime is null"

key-files:
  created:
    - src/components/blog/reading-progress.tsx
  modified:
    - src/components/shared/portable-text.tsx
    - src/app/[locale]/(site)/blog/[slug]/page.tsx

key-decisions:
  - "ReadingProgress uses articleSelector string prop (not ref) for clean server-to-client boundary"
  - "No drop cap per D-15 (breaks CJK locales)"
  - "Hero image aspect-[21/9] on mobile, aspect-video on sm+ for cinematic feel"
  - "Blockquote border-l-2 (not border-l-4) per D-13 for refined pull-quote style"

patterns-established:
  - "Editorial typography: text-base sm:text-lg leading-[1.8] mb-6 for article body"
  - "Image bleed pattern: -mx-4 sm:-mx-6 lg:-mx-8 for breaking out of prose column"

requirements-completed: []

duration: 3min
completed: 2026-04-02
---

# Phase 13 Plan 01: Blog Detail Editorial Polish Summary

**Editorial typography with leading-[1.8] body text, article-scoped reading progress bar, hero-first layout with cinematic aspect ratio, and computed reading time fallback**

## Performance

- **Duration:** 3 min
- **Started:** 2026-04-02T13:04:00Z
- **Completed:** 2026-04-02T13:07:44Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Upgraded portable-text.tsx to editorial typography: responsive text-base/text-lg, leading-[1.8], generous mb-6 paragraph spacing, font-bold headings, text-lg pull-quote blockquotes with refined 2px border, full-bleed inline images
- Created ReadingProgress client component scoped to article element via CSS selector (not full document height), with reduced-motion respect and mount-time initialization
- Restructured blog detail page: hero image first with cinematic aspect-[21/9] and mobile bleed, computed reading time fallback from word count, author avatar in metadata row, font-bold bottom author name

## Task Commits

Each task was committed atomically:

1. **Task 1: Editorial typography + article-scoped reading progress bar** - `b43fed8` (feat)
2. **Task 2: Blog detail page layout restructure + reading time fallback + author block upgrade** - `7caa379` (feat)

## Files Created/Modified
- `src/components/blog/reading-progress.tsx` - New client component: article-scoped scroll progress bar with reduced-motion support
- `src/components/shared/portable-text.tsx` - Editorial typography upgrade: responsive sizing, leading-[1.8], bold headings, pull-quote blockquotes, full-bleed images
- `src/app/[locale]/(site)/blog/[slug]/page.tsx` - Hero-first layout, ReadingProgress integration, computed reading time fallback, author avatar, font-bold author name

## Decisions Made
- ReadingProgress uses `articleSelector` string prop instead of React ref for clean server-to-client component boundary
- No drop cap (D-15): CSS ::first-letter breaks on CJK locales across 5 supported languages
- Hero image uses cinematic aspect-[21/9] on mobile with -mx-4 full bleed, transitioning to standard aspect-video on sm+
- Blockquote uses 2px border (border-l-2) instead of 4px for refined pull-quote aesthetic per D-13

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Known Stubs
None - all data sources are wired (Sanity blog post data, author photos, reading time).

## Next Phase Readiness
- Blog detail page has editorial typography and layout ready for Plan 02 (listing page polish + CTA replacement)
- CtaSection preserved unchanged (Plan 02 scope)
- ReadingProgress component reusable for any page with an `<article>` tag

## Self-Check: PASSED

- [x] src/components/blog/reading-progress.tsx exists
- [x] src/components/shared/portable-text.tsx exists
- [x] src/app/[locale]/(site)/blog/[slug]/page.tsx exists
- [x] Commit b43fed8 exists (Task 1)
- [x] Commit 7caa379 exists (Task 2)
- [x] TypeScript type check passes (pnpm exec tsc --noEmit)

---
*Phase: 13-page-polish-blog*
*Completed: 2026-04-02*
