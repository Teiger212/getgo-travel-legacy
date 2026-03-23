---
phase: 02-repositioning-design-consistency-pass
plan: "03"
subsystem: mobile-ux
tags: [mobile, touch-targets, i18n, accessibility, CJK, typography]
dependency_graph:
  requires: [02-01]
  provides: [mobile-touch-targets, viewport-fit, CJK-font-stack, safe-area-insets]
  affects: [all-pages]
tech_stack:
  added: []
  patterns:
    - "viewport-fit=cover via Next.js Viewport export"
    - "CJK font fallback via :lang() CSS selectors"
    - ":lang(ko) word-break: keep-all for Korean"
    - "latin-ext subset for Plus Jakarta Sans (Vietnamese diacritics)"
key_files:
  created: []
  modified:
    - src/components/layout/header.tsx
    - src/components/layout/mobile-nav.tsx
    - src/app/[locale]/layout.tsx
    - src/app/globals.css
    - src/components/ui/button.tsx
    - src/app/[locale]/(site)/page.tsx
    - src/components/cruise/cruise-filters.tsx
    - src/components/tour/tour-grid.tsx
    - src/components/layout/footer.tsx
decisions:
  - "Use CSS :lang() selectors for CJK font fallback rather than loading Google Noto CJK fonts (avoids 2-5MB bandwidth overhead; system fonts are high quality on iOS/macOS/Windows)"
  - "Tour filter sheet standardized to rounded-t-2xl (matches cruise filter)"
  - "Remove uppercase tracking-wide from filter labels globally (simpler than locale-conditional; font-medium provides visual emphasis)"
metrics:
  duration: "~20 minutes"
  completed: "2026-03-23"
  tasks_completed: 2
  files_modified: 9
---

# Phase 02 Plan 03: Mobile Responsiveness + Touch Target Compliance Summary

**One-liner:** Fixed all P0/P1 mobile compliance issues — usePathname violations, 44px touch targets across buttons/hamburger/footer icons, viewport-fit=cover, CJK font fallback, Vietnamese latin-ext, Korean word-break, and consistent mobile sheet UX.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | P0 import violations, touch targets, viewport-fit, CJK font, latin-ext | `1de2a01` | header.tsx, mobile-nav.tsx, layout.tsx, globals.css, button.tsx, page.tsx |
| 2 | Mobile sheets, filter labels, footer touch targets | `ab16555` | cruise-filters.tsx, tour-grid.tsx, footer.tsx |

## Decisions Made

1. **CJK font via CSS :lang() selectors** — CSS fallback to system CJK fonts (Hiragino Sans, Microsoft YaHei, Malgun Gothic) rather than loading Google Noto CJK fonts. Avoids 2-5MB bandwidth overhead; system CJK fonts are high quality on all major OS/browsers.

2. **Filter labels: remove uppercase tracking-wide globally** — Simpler than locale-conditional approach. `font-medium` provides the visual hierarchy that `uppercase` was achieving, and works correctly for all 5 locales.

3. **Tour filter sheet standardized to rounded-t-2xl** — Matches cruise filter pattern (the larger radius is more modern, consistent with iOS design conventions).

## Deviations from Plan

### Auto-fixed Issues

None — plan executed exactly as described.

### Notes

- **Sticky CTAs**: Cruise detail and tour detail pages have sidebar sticky elements (`sticky top-8`, `sticky top-24`) — these are desktop sidebars, not mobile fixed-bottom CTAs. No `env(safe-area-inset-bottom)` needed. The `viewport-fit=cover` is correctly set for when bottom-fixed CTAs are added in a future plan (P2 scope per design review).

## Known Stubs

None — all changes are complete behavioral fixes with no stubs.

## Self-Check: PASSED

Files verified:
- `src/components/layout/header.tsx` — `usePathname` from `@/i18n/navigation`, hamburger `size-11`
- `src/components/layout/mobile-nav.tsx` — `usePathname` from `@/i18n/navigation`
- `src/app/[locale]/layout.tsx` — `viewportFit: "cover"`, `subsets: ["latin", "latin-ext"]`
- `src/app/globals.css` — `:lang(zh/ko/ja)` CJK font stack, `:lang(ko) word-break: keep-all`
- `src/components/ui/button.tsx` — `lg: "h-11..."` (44px)
- `src/app/[locale]/(site)/page.tsx` — hero H1 `leading-snug`
- `src/components/cruise/cruise-filters.tsx` — filter labels `font-medium` (no uppercase tracking-wide)
- `src/components/tour/tour-grid.tsx` — `rounded-t-2xl`, apply/close button
- `src/components/layout/footer.tsx` — social icons `size-11`

Commits verified:
- `1de2a01` — Task 1
- `ab16555` — Task 2

Build verified: `pnpm build` exits 0, `tsc --noEmit` exits 0.
