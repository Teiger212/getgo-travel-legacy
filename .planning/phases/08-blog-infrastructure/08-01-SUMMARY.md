---
phase: "08"
plan: "01"
name: "Blog Rendering Fix + Static Fetch Utility"
subsystem: "blog"
tags: ["blog", "sanity", "fetch", "ssr", "ssg", "e2e"]
dependency_graph:
  requires: []
  provides: ["sanityFetchStatic", "blog-ssg-fix"]
  affects: ["blog/[slug]/page.tsx", "sanity/lib/fetch.ts", "e2e/smoke.spec.ts"]
tech_stack:
  added: []
  patterns:
    - "sanityFetchStatic() — static-safe Sanity fetch without draftMode() for SSG pages"
    - "client.fetch() directly in generateStaticParams (Sanity best practice)"
key_files:
  created: []
  modified:
    - src/sanity/lib/fetch.ts
    - src/app/[locale]/(site)/blog/[slug]/page.tsx
    - e2e/smoke.spec.ts
decisions:
  - "Option 1 from research: sanityFetchStatic() without draftMode() — most precise fix, preserves SSG benefits"
  - "generateStaticParams uses client.fetch directly (no draftMode, no stega, useCdn: false)"
  - "E2E test handles empty Sanity gracefully — checks for h3 empty state when no posts exist"
metrics:
  duration: "~3 minutes"
  completed: "2026-03-31"
  tasks: 3
  files_modified: 3
---

# Phase 08 Plan 01: Blog Rendering Fix + Static Fetch Utility Summary

**One-liner:** Static-safe `sanityFetchStatic()` utility fixes blog SSG static-to-dynamic runtime error; blog detail page no longer depends on `draftMode()`.

## What Was Built

Added `sanityFetchStatic<T>()` to `src/sanity/lib/fetch.ts` — a static-safe variant of `sanityFetch` that omits the `draftMode()` call entirely. Also added `getCachedBlogPostStatic` and `getCachedBlogPostMetaStatic` cached wrappers.

Updated `blog/[slug]/page.tsx`:
- `generateStaticParams` now uses `client.fetch` directly (per Sanity best practice — no `draftMode`, no stega, `useCdn: false`)
- `generateMetadata` uses `getCachedBlogPostMetaStatic`
- Page component uses `getCachedBlogPostStatic`
- Removed all `sanityFetch` imports from the blog detail page

Re-enabled the previously skipped E2E test "blog post page loads via navigation" in `e2e/smoke.spec.ts`, with graceful handling for both states (posts exist → click through, no posts → verify empty state).

## Commits

| Task | Type | Hash | Description |
|------|------|------|-------------|
| 1+2 | feat | 3c136e5 | add sanityFetchStatic and fix blog SSG static-to-dynamic error |
| 3 | test | e2bd276 | re-enable blog post navigation E2E test |

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — `sanityFetchStatic` fully wired to Sanity client; blog detail page uses production data paths.

## Self-Check: PASSED

- `src/sanity/lib/fetch.ts` — modified and present
- `src/app/[locale]/(site)/blog/[slug]/page.tsx` — modified and present
- `e2e/smoke.spec.ts` — modified and present
- Commits 3c136e5 and e2bd276 — verified in git log
- TypeScript: clean (0 errors)
- Biome: clean (no fixes applied)
