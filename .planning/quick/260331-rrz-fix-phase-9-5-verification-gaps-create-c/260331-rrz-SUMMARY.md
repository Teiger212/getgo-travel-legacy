---
phase: 09.5-cross-page-design-consistency
plan: gap-closure
subsystem: components/pages
tags: [layout, content-pages, listing-pages, design-consistency]
dependency_graph:
  requires: []
  provides: [ContentPageLayout, clean-listing-headers]
  affects: [about, privacy, terms, blog, explore]
tech_stack:
  added: []
  patterns: [shared-layout-component, optional-description-prop]
key_files:
  created:
    - src/components/shared/content-page-layout.tsx
  modified:
    - src/app/[locale]/(site)/about/page.tsx
    - src/app/[locale]/(site)/privacy/page.tsx
    - src/app/[locale]/(site)/terms/page.tsx
    - src/app/[locale]/(site)/blog/page.tsx
    - src/app/[locale]/(site)/explore/page.tsx
decisions:
  - ContentPageLayout uses font-semibold H1 (not font-bold) per D-10 UI-SPEC
  - description prop is optional to support Privacy/Terms pages without subheadlines
  - About page sections use negative margin pattern (-mx-4 px-4...) to achieve full-width bg-neutral-50 bands within the shared container
key_decisions:
  - ContentPageLayout models ListingPageLayout but without headerClassName prop and with optional description
metrics:
  duration: 8m
  completed: "2026-03-31"
  tasks_completed: 2
  files_modified: 5
  files_created: 1
---

# Phase 9.5 Gap Closure: ContentPageLayout + Clean Listing Headers

One-liner: Created ContentPageLayout shared component and closed two verification gaps — About/Privacy/Terms now use the shared layout, Blog/Explore listing pages have clean white headers.

## Tasks Completed

| Task | Description | Commit | Files |
|------|-------------|--------|-------|
| 1 | Create ContentPageLayout; migrate About, Privacy, Terms | f7c9f8a | content-page-layout.tsx, about/page.tsx, privacy/page.tsx, terms/page.tsx |
| 2 | Remove warm-sand headerClassName from Blog and Explore | cedf55a | blog/page.tsx, explore/page.tsx |

## What Was Built

### ContentPageLayout (`src/components/shared/content-page-layout.tsx`)

New shared component for content-style pages (About, Privacy, Terms). Differences from `ListingPageLayout`:
- `description` is optional — Privacy/Terms don't have subheadlines
- No `headerClassName` prop — content pages don't need tinted headers
- H1 uses `font-semibold` (not `font-bold`) per D-10 UI-SPEC
- Same container: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`
- Same `Breadcrumbs` component, same `FadeIn direction="up"` wrapper

### About Page Migration

Replaced the old centered hero section (`max-w-3xl text-center`) with `ContentPageLayout`. H1 is now left-aligned per D-03. Full-width tinted sections (Story, Values) use negative margin pattern to extend to container edges without breaking the shared layout.

### Privacy + Terms Page Migration

Both pages replaced hand-rolled `<main>` + container + `Breadcrumbs` + `FadeIn` + `<h1>` with `ContentPageLayout`. Only the prose body content remains as children. No `description` prop needed for either page.

### Blog + Explore Header Cleanup

Removed `headerClassName="bg-warm-sand/50 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-8 rounded-xl"` from both `blog/page.tsx` and `explore/page.tsx`. All 4 listing pages (cruises, tours, blog, explore) now render with clean white headers per D-01.

## Verification Results

1. `pnpm exec tsc --noEmit` — zero errors
2. `grep -rn "headerClassName" src/app/` — no matches in any page file
3. `grep -rn "ContentPageLayout" src/` — found in definition + 3 page usages
4. About page H1 — no `text-center` in hero area (only in stats grid + team cards, which is correct)

## Deviations from Plan

None — plan executed exactly as written.

## Self-Check: PASSED

- `src/components/shared/content-page-layout.tsx` — EXISTS
- Commit f7c9f8a — EXISTS (`git log --oneline | grep f7c9f8a`)
- Commit cedf55a — EXISTS
