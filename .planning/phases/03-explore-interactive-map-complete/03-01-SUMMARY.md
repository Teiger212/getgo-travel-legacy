---
phase: 03-explore-interactive-map-complete
plan: 01
subsystem: explore
tags: [url-state, map, i18n, reduced-motion, seo]
requires: []
provides: [url-driven-map, crawlable-region-links, reduced-motion-support]
affects: [explore-page, vietnam-map, region-data]
tech-stack:
  added: []
  patterns: [useSearchParams URL-driven state, useReducedMotion, Suspense boundary for client hooks]
key-files:
  created: []
  modified:
    - src/data/regions.ts
    - src/app/[locale]/(site)/explore/page.tsx
    - src/components/explore/vietnam-map.tsx
    - src/components/explore/map-detail-view.tsx
    - src/components/explore/map-section-picker.tsx
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
decisions:
  - useSearchParams from next/navigation (one permitted exception — not re-exported by @/i18n/navigation); useRouter and usePathname from @/i18n/navigation as required
  - shouldReduceMotion not propagated to RegionCard (no animations in that component — lint-clean)
metrics:
  duration: ~10 minutes
  completed: 2026-03-24T03:06:21Z
  tasks: 2
  files: 10
requirements: [EXPL-01, EXPL-02]
---

# Phase 03 Plan 01: URL-driven Map + Standardized Region Links Summary

URL-driven VietnamMap using useSearchParams with Suspense boundary, all 11 regions standardized to /tours?region={id} pattern, prefers-reduced-motion support, and "See tours" CTA on RegionCards.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Standardize region data + i18n keys + Suspense boundary | 8c9db37 | regions.ts, 5x messages/*.json, explore/page.tsx |
| 2 | URL-driven VietnamMap + reduced motion + RegionCard link text | eb999d1 | vietnam-map.tsx, map-detail-view.tsx, map-section-picker.tsx |

## What Was Built

**URL-driven map state (EXPL-01, D-03):** VietnamMap now reads `selectedSection` from `useSearchParams()` instead of `useState`. Selecting a section calls `router.replace()` with `?section=north|central|south` and `scroll: false`. The back button deletes the `section` param. Browser history works naturally — back/forward navigates the map drill-down without page reload.

**Suspense boundary (RESEARCH pitfall #1):** `useSearchParams()` requires a Suspense boundary in the parent server component. `explore/page.tsx` now wraps `<VietnamMap />` in `<Suspense fallback={<div className="h-[600px] animate-pulse rounded-2xl bg-neutral-100" />}>`. Without this, `pnpm build` would fail with a static-to-dynamic rendering error.

**Standardized region hrefs (D-02):** The `halong` region href changed from `/cruises` to `/tours?region=halong`. All 11 regions now use the same `/tours?region={regionId}` pattern. This satisfies EXPL-02: the tours page at `/tours?region=halong` surfaces Ha Long Bay products including cruises.

**prefers-reduced-motion (D-14):** `useReducedMotion()` from framer-motion is imported in `VietnamMap` and its boolean value is passed as `shouldReduceMotion` to both `MasterView` and `DetailView`. Both `motion.div` transition durations are set to `shouldReduceMotion ? 0 : 0.3`, disabling animations when the OS accessibility setting is active.

**"See tours" CTA on RegionCards:** Each region card in the detail sidebar now shows a "See tours" text with a right-arrow icon using the `t("seeTours")` i18n key. All 5 locale files received this key plus `regionsCarouselLabel`.

**Crawlable links (D-05, D-07):** `ProvinceShape` SVG path elements and `RegionCard` components both link via `<Link href={region.href}>` which renders as native `<a>` elements — fully crawlable by search engines.

## Decisions Made

- `useSearchParams` is imported from `"next/navigation"` (the one permitted exception to the @/i18n/navigation rule — next-intl does not re-export this hook). `useRouter` and `usePathname` still come from `@/i18n/navigation`.
- `shouldReduceMotion` prop is NOT forwarded to `RegionCard` because that component has no Framer Motion animations — forwarding it would create an unused variable lint warning.
- Ha Long Bay routes to `/tours?region=halong` (not `/cruises`). This fulfills EXPL-02 by surfacing Ha Long products via the tours filter, while simplifying the explore page to a single link pattern per region (D-02).

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — all region hrefs point to live routes.

## Self-Check: PASSED

Files verified:
- `src/data/regions.ts` contains `href: "/tours?region=halong"` ✓
- `src/components/explore/vietnam-map.tsx` contains `useSearchParams`, `useReducedMotion`, `router.replace` ✓
- `src/components/explore/map-detail-view.tsx` contains `shouldReduceMotion` and `seeTours` ✓
- `src/components/explore/map-section-picker.tsx` contains `shouldReduceMotion` ✓
- `src/app/[locale]/(site)/explore/page.tsx` contains `Suspense` ✓
- All 5 locale files contain `seeTours` key ✓
- `pnpm exec tsc --noEmit` passed ✓
- `pnpm build` passed ✓
