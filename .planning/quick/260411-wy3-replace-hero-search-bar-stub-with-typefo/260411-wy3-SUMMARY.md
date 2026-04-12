---
quick_task: 260411-wy3
title: Replace hero search stub with Typeform-style HeroGuidedSelector + DecisionShortcuts
completed: 2026-04-11
duration: ~25 min
tasks_completed: 4/4
commits:
  - 583ed08
  - 9ab7267
  - 19fd009
  - 70826d7
key_files:
  created:
    - src/components/hero/hero-guided-selector.tsx
    - src/components/conversion/decision-shortcuts.tsx
  modified:
    - src/components/hero/hero-section.tsx
    - src/app/[locale]/(site)/page.tsx
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
---

# Quick Task 260411-wy3: Replace Hero Search Stub with HeroGuidedSelector + DecisionShortcuts

## What was built

Typeform-style guided decision selector replacing the disabled search input in the homepage hero. Three sequential questions (trip length → budget → travel style), auto-advance on selection, animated slide transitions via Framer Motion AnimatePresence, and routing to `/cruises` (short trips) or `/tours` (medium/long) with price/style/length query params. Also ported `DecisionShortcuts` — three shortcut cards (cruises, tours, explore by region) rendered below the hero gradient.

## Commits

| Hash | Message |
|------|---------|
| `583ed08` | feat(i18n): add guidedSelector and decisionShortcuts keys to all 5 locales |
| `9ab7267` | feat(hero): add HeroGuidedSelector typeform-style component |
| `19fd009` | feat(hero): wire HeroGuidedSelector into hero section, remove search stub |
| `70826d7` | feat(home): add DecisionShortcuts section below hero |

## Task breakdown

**Task 1 — i18n keys (583ed08)**
Added `guidedSelector` and `decisionShortcuts` namespaces to all 5 locale files (en, vi, zh, ko, ja), inserted after the `hero` block. Non-English values are natural-language translations, not machine-literal. "Ha Long" terminology preserved in all locales.

**Task 2 — HeroGuidedSelector component (9ab7267)**
New `"use client"` component at `src/components/hero/hero-guided-selector.tsx`. Three-step flow with `useState` tracking step, selections, direction, and navigating state. AnimatePresence `mode="wait"` with direction-aware slide variants (forward: x 24→0→-24, back: x -24→0→24). 600ms "Finding your trips…" spinner before `router.push`. Back arrow shown on steps 1 and 2. Uses `useRouter` from `@/i18n/navigation`.

**Task 3 — Wire into hero-section.tsx (19fd009)**
Removed disabled `<input>` stubs from both mobile and desktop layouts. Removed `Search` icon import, `Button` import, and the `<Link href="/tours">` CTA that followed the mobile stub. Both layout slots now render `<HeroGuidedSelector />`. Translation calls for `searchPlaceholder`, `searchHint`, `searchButton`, `exploreTours` removed from JSX (keys left in en.json untouched).

**Task 4 — DecisionShortcuts + homepage wiring (70826d7)**
Ported `DecisionShortcuts` as an async server component to `src/components/conversion/decision-shortcuts.tsx`. Created `src/components/conversion/` directory. Wired into `src/app/[locale]/(site)/page.tsx` between the hero gradient div and the main content block.

## Deviations from plan

None — plan executed exactly as written.

## Verification

- `pnpm exec tsc --noEmit` passes after every task
- `pnpm build` passes after Task 4 — all routes compile, no hydration mismatches
- No `next/link` or `next/navigation` imports introduced
- No dark mode classes
- No `Search` icon remains in hero-section.tsx
- No disabled `<input>` remains

## Known stubs

None. `HeroGuidedSelector` routes to real filtered URLs. `DecisionShortcuts` links to real pages.
