---
phase: 25-decision-engine-completion
plan: "01"
subsystem: listings
tags: [featured, editorial, cruises, tours, i18n, server-component]
dependency_graph:
  requires: []
  provides: [FeaturedHeroCard, featured-hero-slot-cruises, featured-hero-slot-tours]
  affects: [cruise-grid, tour-grid, cruises-page, tours-page]
tech_stack:
  added: []
  patterns: [server-component, parallel-sanity-fetch, searchParams-filter-detection]
key_files:
  created:
    - src/components/shared/featured-hero-card.tsx
  modified:
    - src/components/cruise/cruise-grid.tsx
    - src/components/tour/tour-grid.tsx
    - src/app/[locale]/(site)/cruises/page.tsx
    - src/app/[locale]/(site)/tours/page.tsx
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
decisions:
  - "FeaturedHeroCard is a pure server component — no client JS needed for display"
  - "hasActiveFilters excludes sort key so hero stays visible when only sort changes"
  - "Featured data fetched in parallel with main query via Promise.all"
metrics:
  duration: "~12 minutes"
  completed: "2026-04-12"
  tasks_completed: 2
  files_modified: 9
---

# Phase 25 Plan 01: FeaturedHeroCard — Editor's Pick Banner Summary

**One-liner:** Server-rendered editorial hero banner using FEATURED_CRUISES/TOURS_QUERY, hidden on filter activation, wired into both listing grids via optional featuredItem prop.

## Tasks Completed

| # | Task | Commit | Key Files |
|---|------|--------|-----------|
| 1 | Create FeaturedHeroCard + i18n keys | 2dc1dc7 | featured-hero-card.tsx, messages/*.json |
| 2 | Wire into CruiseGrid, TourGrid, listing pages | f216f95 | cruise-grid.tsx, tour-grid.tsx, cruises/page.tsx, tours/page.tsx |

## What Was Built

- `FeaturedHeroCard` — full-width landscape banner, two-column on md+ (image left, content right). Shows "Editor's Pick" eyebrow, product name, pull-quote from first sentence of description, from-price, and CTA link.
- `firstSentence()` helper extracts the opening sentence from description for use as a pull-quote.
- `CruiseGrid` and `TourGrid` both accept `featuredItem?: ProductCardData | null` and render the banner above the product grid when provided.
- `cruises/page.tsx` and `tours/page.tsx` both fetch the featured query in parallel with the main listing query, compute `hasActiveFilters` from filter keys (excluding sort), and pass `featuredHero` to the grid component.

## Decisions Made

1. **Server component only** — FeaturedHeroCard has no interactivity, so no `"use client"` needed. Keeps it RSC-compatible for caching.
2. **Sort excluded from filter detection** — `hasActiveFilters` only checks `duration`, `rating`, `location`, `price`, `bestFor` (cruises) and `duration`, `price`, `bestFor`, `region` (tours). Sorting alone keeps the hero visible, matching the plan's "sort is not a filter" rule.
3. **Parallel fetch** — Featured query runs alongside main CRUISES_QUERY/fetchAllTours in `Promise.all` to avoid waterfall.

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None. FeaturedHeroCard renders no placeholder data; if `featuredCruises` / `featuredTours` returns empty (no `isFeatured == true` docs in Sanity), `featuredHero` is null and the banner simply doesn't render.

## Threat Flags

None. Component is server-rendered from trusted CMS data with no user input surface.

## Self-Check: PASSED

- `src/components/shared/featured-hero-card.tsx` — exists
- Commit `2dc1dc7` — exists
- Commit `f216f95` — exists
- `pnpm exec tsc --noEmit` — passes
- `pnpm build` — passes
