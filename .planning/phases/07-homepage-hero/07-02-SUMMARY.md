---
phase: 07-homepage-hero
plan: 02
subsystem: ui
tags: [hero, i18n, responsive, gsap, search-stub]

requires:
  - phase: 07-01
    provides: watercolor artwork assets + updated hero-route-animation.tsx
provides:
  - HeroSection production component with responsive layout and i18n
  - Hero translations in all 5 locale files
affects: [07-03 homepage integration]

tech-stack:
  added: []
  patterns: [client-component-with-useTranslations, search-param-map-variant-toggle]

key-files:
  created:
    - src/components/hero/hero-section.tsx
  modified:
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json

key-decisions:
  - "Map variant toggle via ?map=clean search param for visual comparison"
  - "Search stub uses disabled input + span (not button) with cursor-default"
  - "Vietnamese translations with proper diacritics (not ASCII)"

metrics:
  duration_seconds: 182
  completed: "2026-03-29T09:11:44Z"
---

# Phase 7 Plan 02: HeroSection Component + i18n Summary

Production hero wrapper with responsive split layout, i18n translations, and map variant toggle for A/B comparison.

## What Was Done

### Task 1: Update hero-route-animation.tsx (completed previously)
- Replaced placeholder SVG with watercolor artwork references
- Added mapVariant prop for labeled/clean toggle
- Commit: ad2fe49

### Task 2: Create HeroSection component and add i18n keys
- Created `src/components/hero/hero-section.tsx` as client component
- Desktop: split layout with map at 38% width left, text/CTA right with staggered offsets
- Mobile: pinned dimmed map background (bgOpacity=0.5) with centered text overlay
- Map variant toggle reads `?map=clean` search param for visual comparison
- Search stub with disabled input, cursor-default, emerald-bay styled pill
- CTA links to /tours with data-testid="hero-cta" and 44px min touch target
- Added "hero" namespace to all 5 locale files with 6 keys each
- Vietnamese uses proper diacritics, Chinese uses single quotes in searchHint
- Commit: bba09c6

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

| File | Line | Stub | Reason |
|------|------|------|--------|
| src/components/hero/hero-section.tsx | search input | `disabled` input, non-functional search | Search feature deferred per D-10; space reserved |

## Decisions Made

1. **Map variant toggle** - Uses `useSearchParams` to read `?map=clean` param, defaulting to "labeled". Allows visual comparison at localhost:3000/ vs localhost:3000/?map=clean.
2. **Search stub design** - Uses `<span>` instead of `<button>` for the search action, `cursor-default` on container and input, `disabled` on input. Non-functional per deferred decision D-10.
3. **Vietnamese diacritics** - All Vietnamese translations use proper Unicode diacritics (e.g., "Phải lòng Việt Nam"), addressing review concern about missing diacritics.

## Commits

| Task | Hash | Message |
|------|------|---------|
| 1 | ad2fe49 | feat(07-01): update hero-route-animation with watercolor artwork |
| 2 | bba09c6 | feat(07-02): create HeroSection component with i18n and responsive layout |

## Self-Check: PASSED
