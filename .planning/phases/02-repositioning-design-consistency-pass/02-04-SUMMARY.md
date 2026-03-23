---
phase: 02-repositioning-design-consistency-pass
plan: "04"
subsystem: layout
tags: [logo, header, mobile-nav, next-image, transparency]
dependency_graph:
  requires: [02-01]
  provides: [image-based-logo-layout]
  affects: [header, mobile-nav]
tech_stack:
  added: []
  patterns: [next/image cross-fade opacity, aria-label on logo Link, object-contain aspect-ratio]
key_files:
  created:
    - public/images/logo-placeholder.png
    - public/images/logo-white.png
  modified:
    - src/components/layout/header.tsx
    - src/components/layout/mobile-nav.tsx
decisions:
  - "GT monogram (not wordmark) used for placeholders per logo_override directive — establishes image layout for future real logo swap"
  - "Cross-fade via dual overlapping Images with opacity transition (not src swap) — smoother UX, no layout shift"
  - "White logo has aria-hidden=true + alt='' — decorative duplicate; screen readers use primary Image alt text"
metrics:
  duration: "~20 minutes"
  completed: "2026-03-23"
  tasks: 2
  files: 4
---

# Phase 02 Plan 04: Logo Placeholder — Summary

**One-liner:** GT monogram PNG placeholders in header and mobile nav via next/image with cross-fade opacity transition on scroll state.

## What Was Built

Two PNG placeholder logos and updated layout components that establish the correct image-based logo layout for future real logo swap.

### Task 1: Create GT Monogram Logo PNGs

Generated via SVG-to-sharp pipeline (tsx script, deleted after use):
- `public/images/logo-placeholder.png` — "GT" in emerald-bay (#0F766E), transparent background, 144x144px
- `public/images/logo-white.png` — "GT" in white (#FFFFFF), transparent background, 144x144px

### Task 2: Replace Text Logos with Image Components

**header.tsx:**
- Added `import Image from "next/image"`
- Replaced text Link with two overlapping `<Image>` elements using opacity cross-fade
- Dark logo: `opacity-0`/`opacity-100` based on `isTransparent`
- White logo: inverse opacity, `absolute left-0 top-0`, `aria-hidden="true"`, `alt=""`
- `transition-opacity duration-300` matches header background transition speed
- `aria-label="GetGo Travel — home"` on the Link wrapper
- `priority` on both images (above fold on every page)

**mobile-nav.tsx:**
- Added `import Image from "next/image"`
- Replaced text Link with single `<Image>` (dark variant only — white sheet background)
- `object-contain` for aspect ratio, no cross-fade needed (no transparency state)
- `aria-label="GetGo Travel — home"` on the Link wrapper

## Deviations from Plan

### Auto-applied Override

**Logo override (per prompt directive):** Plan called for wordmark "GetGo Travel" text. Overridden to "GT" monogram on 144x144px square canvas. This establishes the same image layout pattern but as an explicit placeholder. The real logo is a one-file swap.

### Script runner adjustment

**[Rule 3 - Blocking]** `pnpm exec tsx` failed in the worktree (tsx not in worktree node_modules). Used `/Users/eyal/Dev/getgo-travel/node_modules/.bin/tsx` directly. Also removed top-level await from script (unsupported in CJS output mode) — wrapped in `async function main()`.

## Known Stubs

- `public/images/logo-placeholder.png` — GT monogram placeholder. Real branded logo will replace this file.
- `public/images/logo-white.png` — GT monogram white variant placeholder. Real branded logo (white) will replace this file.

These stubs are intentional: the plan's goal is to establish the image-based layout, not ship the final logo. Future plan (or direct asset swap) will resolve.

## Self-Check: PASSED

- `public/images/logo-placeholder.png` — exists, 1674 bytes
- `public/images/logo-white.png` — exists, 1410 bytes
- Task 1 commit: 71e5b63
- Task 2 commit: 637a652
- `pnpm exec tsc --noEmit` — exits 0
- `grep "next/image" src/components/layout/header.tsx` — found
- `grep "object-contain" src/components/layout/header.tsx` — found (2 occurrences)
- `grep "transition-opacity" src/components/layout/header.tsx` — found (2 occurrences)
- No `>GetGo Travel</` visible text in header.tsx or mobile-nav.tsx
- `scripts/generate-logo.ts` — deleted after use
