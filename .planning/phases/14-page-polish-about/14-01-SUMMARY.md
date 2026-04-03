---
phase: 14-page-polish-about
plan: 01
subsystem: ui
tags: [next.js, react, sanity, json-ld, structured-data, about-page, team-layout]

requires:
  - phase: 13-page-polish-blog
    provides: WhyChooseSection component used on homepage (reused on about page)

provides:
  - Restructured About page: Story -> WhyChooseSection -> editorial Team -> CTA
  - generatePersonJsonLd function in structured-data.ts for team member Person schema
  - Editorial alternating team layout (photo-left/right at lg+, single-column mobile)

affects: [seo, about-page, structured-data, team-members]

tech-stack:
  added: []
  patterns:
    - "WhyChooseSection reused across pages — import from @/components/home/why-choose-section"
    - "Person JSON-LD: name + jobTitle only, no worksFor/image (keep simple per user decision)"
    - "Alternating editorial layout via cn() + index % 2 + lg:flex-row-reverse"

key-files:
  created: []
  modified:
    - src/lib/structured-data.ts
    - src/app/[locale]/(site)/about/page.tsx

key-decisions:
  - "Person JSON-LD keeps name + jobTitle only — no worksFor or image fields (simplicity over completeness)"
  - "WhyChooseSection reused verbatim from homepage — no props changes needed, renders own container"
  - "FadeIn direction=up for all team members (not alternating L/R) — avoids mobile confusion per RESEARCH.md Pitfall 4"

patterns-established:
  - "Section reuse pattern: wrap homepage section component in div with py-16 sm:py-24 for vertical rhythm"

requirements-completed: ["ABOUT-POLISH"]

duration: 10min
completed: 2026-04-02
---

# Phase 14 Plan 01: About Page Restructure Summary

**About page transformed from sparse corporate layout to magazine-editorial trust page: Story -> WhyChooseSection (reused) -> alternating editorial team layout -> CTA, with Person JSON-LD for team members**

## Performance

- **Duration:** ~10 min
- **Started:** 2026-04-02T16:50:00Z
- **Completed:** 2026-04-02T16:54:00Z
- **Tasks:** 2 of 3 (Task 3 is checkpoint:human-verify — awaiting visual approval)
- **Files modified:** 2

## Accomplishments
- Added `generatePersonJsonLd` to structured-data.ts (Person schema, name + jobTitle only)
- Removed stats row and values card grid — these two sections are gone entirely
- Inserted WhyChooseSection from homepage (USPs + animated stats counters)
- Rebuilt team section as alternating editorial layout with large rectangular photos (not circles)
- Added content robustness: photo fallback placeholder, role guard for missing roles
- Person JSON-LD wired into @graph with team member data

## Task Commits

1. **Task 1: Add generatePersonJsonLd** - `2c90373` (feat)
2. **Task 2: Restructure About page** - `6cc8543` (feat)

## Files Created/Modified
- `src/lib/structured-data.ts` — Added `generatePersonJsonLd` function at end of file
- `src/app/[locale]/(site)/about/page.tsx` — Full restructure: removed stats/values/stagger, added WhyChooseSection + editorial team layout + Person JSON-LD

## Decisions Made
- Person JSON-LD: name + jobTitle only — no worksFor or image fields (user decision: keep simple)
- WhyChooseSection renders its own container — wrapping div provides only vertical padding
- FadeIn direction="up" for all team members (not alternating) — per RESEARCH.md Pitfall 4

## Deviations from Plan

None — plan executed exactly as written. Worktree file path issue encountered (edited main repo file by mistake, reverted, then correctly edited worktree copy).

## Known Stubs

None — all data comes from Sanity (team members, USPs, stats). WhyChooseSection falls back gracefully when `usps` is empty (renders empty grid). Team section is guarded with `{team && ...}` — omitted when no Sanity team members.

## Issues Encountered
- Accidentally edited main repo `src/lib/structured-data.ts` instead of worktree copy. Reverted main repo via `git checkout`, then applied edit to correct worktree path.

## Next Phase Readiness
- Task 3 (checkpoint:human-verify) pending — requires visual QA on desktop/tablet/mobile
- After approval: `/impeccable:polish` (D-11) and `/impeccable:delight` (D-12) subagent passes
- Type check and smoke tests both pass (12/12)

---
*Phase: 14-page-polish-about*
*Completed: 2026-04-02*
