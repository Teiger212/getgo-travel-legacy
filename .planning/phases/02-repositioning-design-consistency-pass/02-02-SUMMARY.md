---
phase: 02
plan: 02
subsystem: design-system
tags: [design-tokens, color, animations, accessibility, image-pipeline, layout]
dependency_graph:
  requires: [02-01]
  provides: [consistent-design-system, accessible-animations, brand-token-purity]
  affects: [all-pages, product-card, cruise-filters, tour-grid, animations]
tech_stack:
  added: []
  patterns:
    - useReducedMotion from framer-motion for animation accessibility
    - urlFor() with enforced auto/quality defaults
    - motion-safe: Tailwind prefix for hover transforms
    - active:scale-[0.98] press feedback on all buttons
key_files:
  created: []
  modified:
    - src/app/globals.css
    - src/app/[locale]/(site)/page.tsx
    - src/app/[locale]/(site)/explore/page.tsx
    - src/app/[locale]/(site)/about/page.tsx
    - src/app/[locale]/(site)/loading.tsx
    - src/app/[locale]/(site)/tours/[slug]/page.tsx
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx
    - src/components/animations/fade-in.tsx
    - src/components/animations/stagger-children.tsx
    - src/components/shared/stagger-grid.tsx
    - src/components/shared/product-card.tsx
    - src/components/cruise/cruise-filters.tsx
    - src/components/cruise/image-gallery.tsx
    - src/components/explore/map-detail-view.tsx
    - src/components/explore/map-section-picker.tsx
    - src/components/tour/tour-grid.tsx
    - src/components/ui/button.tsx
    - src/sanity/lib/image.ts
decisions:
  - "urlFor() bakes in .auto('format').quality(80) — existing callers that pass these explicitly are idempotent (harmless double-apply)"
  - "Stats section keeps bg-neutral-900 (not midnight-karst) — high contrast for white text, midnight-karst is a dark teal that is visually distinct"
  - "Testimonial bg changed from bg-amber-50/50 to bg-warm-sand (design token)"
  - "Button active:scale-[0.98] added to base cva string — applies to all button variants globally"
metrics:
  duration: "~45 minutes"
  completed_date: "2026-03-23"
  tasks_completed: 2
  tasks_total: 2
  files_modified: 18
---

# Phase 02 Plan 02: Visual Consistency Pass Summary

Design system audit + fix — brand token purity, accessibility animations, image pipeline defaults, and layout consistency across all pages.

## What Was Built

All 2 tasks completed. Zero TypeScript errors. Production build passes.

### Task 1: Color tokens, component standards, image pipeline, and audit findings

**Audit findings (impeccable audit):**
- Removed `@custom-variant dark` from `globals.css` — dead code, site is light mode only
- Replaced `emerald-600` with `text-primary` in `tours/[slug]/page.tsx` (check icons) and `border-t-primary` in `loading.tsx` (spinner)
- Fixed homepage image priority: `priority={i < 3}` → `priority={i === 0}` (only first card is LCP candidate)
- Added `<h2 className="sr-only">Our Track Record</h2>` to stats section (semantic heading for IA)

**P0 color token fixes:**
- All `teal-*` classes replaced with `emerald-bay` tokens across `explore/page.tsx`, `cruise-filters.tsx`, `map-detail-view.tsx`, `map-section-picker.tsx`
- Bespoke link-buttons in explore CTA section replaced with `<Button asChild>` wrapping `<Link>` (P0 #7)
- Cruise detail sticky sidebar: `top-8` → `top-20` (clears 64px header + 16px gap) (P0 #8)

**P1 fixes:**
- All `amber-500` star ratings replaced with `text-golden-hour` token: `page.tsx`, `product-card.tsx`, `tours/[slug]/page.tsx`, `cruises/[slug]/page.tsx`
- Testimonial cards `bg-amber-50/50` → `bg-warm-sand`
- Inline `style={{}}` in `cruise-filters.tsx` replaced with Tailwind `gap-x-4 gap-y-8` and `ml-6`
- Card hover standardized in `product-card.tsx`: `motion-safe:hover:-translate-y-0.5 hover:shadow-md transition-all duration-300`
- `active:scale-[0.98]` added to button base `cva` string — all buttons get press feedback
- `urlFor()` now enforces `.auto("format").quality(80)` defaults — prevents format drift at new call sites
- Gallery lightbox active image: added `placeholder="blur"` + `blurDataURL` from LQIP
- Homepage cruise card aspect ratio standardized to `aspect-[16/10]` (was `aspect-[4/3]`), removed `gap-0 pt-0` card reset
- Explore page H2: `text-2xl sm:text-3xl` → `text-3xl sm:text-4xl`
- About page story H2: added `sm:text-4xl` responsive step

### Task 2: Spacing, layout, animations, stats heading

**Animation accessibility (P1 #34):**
- `FadeIn`: added `useReducedMotion()` from framer-motion; when true, variants skip opacity/translate animation
- `StaggerChildren` + `StaggerItem`: same pattern — no stagger delay, immediate visible state
- Existing `counter.tsx` already had reduced motion support

**Layout fixes:**
- `StaggerGrid` default column breakpoint: `md:grid-cols-2` → `sm:grid-cols-2` (mobile-first, P1 #30)
- Homepage "Why Choose Us" grid: added `md:grid-cols-3` tablet bridge (was `sm:grid-cols-2 lg:grid-cols-4`, P1 #28)
- Filter bar double padding removed: `cruise-filters.tsx` and `tour-grid.tsx` removed inner `px-4 sm:px-6` (P1 #29)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing] map-section-picker.tsx also had teal- class**
- Found during: Task 1 teal- cleanup grep
- Issue: `focus-visible:outline-teal-600` in map-section-picker.tsx was not listed in the plan
- Fix: Replaced with `focus-visible:outline-emerald-bay`
- Files modified: `src/components/explore/map-section-picker.tsx`
- Commit: 9b5fcc6

**2. [Rule 1 - Bug] cruises/[slug]/page.tsx star had text-amber-500 not in plan list**
- Found during: Task 1 amber-500 grep
- Issue: `fill-current text-amber-500` in cruise detail page wasn't in the originally listed files
- Fix: Replaced with `text-golden-hour`
- Files modified: `src/app/[locale]/(site)/cruises/[slug]/page.tsx`
- Commit: 9b5fcc6

### Out-of-scope items not touched

- jade-mist audit (P1 #22): No jade-mist classes exist in any component currently. The token is defined but unused. Noted as future work — when tags/badges are added to the design system, jade-mist should be applied.
- P1 #39 aspect ratio drift in ProductCard vs homepage cards: Homepage card was changed to `aspect-[16/10]` to match ProductCard. ProductCard was already `aspect-[16/10]`. Consistent now.

## Known Stubs

None — no placeholder data or stub UI blocking plan goals.

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 | 9b5fcc6 | feat(02-02): fix color tokens, component standards, and image pipeline |
| 2 | 1d4ae7d | feat(02-02): fix spacing, animations, stats heading, and layout consistency |

## Acceptance Criteria Verification

- [x] No `teal-` class names in src/ (grep: 0)
- [x] No `emerald-600` class names in src/ (grep: 0)
- [x] No `amber-500` in star rating contexts (grep: 0)
- [x] `page.tsx` does not contain `bg-amber-50/50` (replaced with `bg-warm-sand`)
- [x] `explore/page.tsx` uses `<Button` component (not raw `<a>` link-buttons)
- [x] `cruises/[slug]/page.tsx` sticky sidebar uses `top-20`
- [x] `cruise-filters.tsx` does not contain `style={{` (replaced with Tailwind)
- [x] `product-card.tsx` contains `duration-300` and `motion-safe:` on hover transforms
- [x] `button.tsx` base variant contains `active:scale-[0.98]`
- [x] `image.ts` urlFor helper applies `.auto("format").quality(80)` by default
- [x] `image-gallery.tsx` lightbox image has `placeholder="blur"` prop
- [x] `explore/page.tsx` H2 elements use `text-3xl sm:text-4xl`
- [x] `page.tsx` contains `priority={i === 0}` (not `i < 3`)
- [x] `globals.css` does not contain `@custom-variant dark`
- [x] `tours/[slug]/page.tsx` does not contain `emerald-600`
- [x] `loading.tsx` does not contain `emerald-600`
- [x] `fade-in.tsx` contains `useReducedMotion`
- [x] `stagger-children.tsx` contains `useReducedMotion`
- [x] `page.tsx` stats section contains `<h2>` element (sr-only)
- [x] `stagger-grid.tsx` uses `sm:` for first responsive column (not `md:`)
- [x] At least one grid uses `md:grid-cols-3` (tablet bridge)
- [x] `pnpm exec tsc --noEmit` exits 0
- [x] `pnpm build` exits 0

## Self-Check: PASSED
