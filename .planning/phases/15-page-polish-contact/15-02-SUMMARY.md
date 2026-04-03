---
phase: 15-page-polish-contact
plan: "02"
subsystem: contact
tags: [layout, mobile-first, collapsible, i18n]
dependency_graph:
  requires: []
  provides: [collapsible-component, contact-mobile-layout]
  affects: [contact-page]
tech_stack:
  added: [collapsible-component]
  patterns: [duplicate-render-responsive, flex-col-gap, collapsible-mobile]
key_files:
  created:
    - src/components/ui/collapsible.tsx
  modified:
    - src/app/[locale]/(site)/contact/page.tsx
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
decisions:
  - "Collapsible scaffolded manually from radix-ui (shadcn CLI fails in pnpm workspace worktree)"
  - "Duplicate-render pattern for channels (not CSS order) — simpler, DOM order matches visual"
  - "ChannelSection as inline JSX variable (not extracted component) — server component, no prop threading needed"
metrics:
  duration_minutes: 3
  tasks_completed: 1
  tasks_total: 2
  files_changed: 7
  completed_date: "2026-04-03"
---

# Phase 15 Plan 02: Contact Page Layout Restructure Summary

**One-liner:** Mobile-first contact page with channels above form, sidebar Card chrome removed, collapsible office details on mobile, flex-col gap spacing applied.

## What Was Built

### Task 1: Scaffold collapsible + restructure contact page layout (COMPLETE)

**Collapsible component** (`src/components/ui/collapsible.tsx`): Scaffolded manually using `radix-ui` package (same import pattern as accordion.tsx). Exports `Collapsible`, `CollapsibleTrigger`, `CollapsibleContent`.

**Contact page restructure** (`src/app/[locale]/(site)/contact/page.tsx`):
- Channel buttons (Email, Call, WhatsApp, Zalo) now render above the form on mobile via `block lg:hidden` wrapper
- Sidebar channels wrapped in `hidden lg:block` — desktop-only
- Sidebar Card wrapper removed — channels render as bare `<div>` (form keeps its `<Card>`)
- Office details: collapsible on mobile (`block lg:hidden` + `<Collapsible>`), always visible on desktop (`hidden lg:block`)
- Google Maps embed is always visible (outside Collapsible)
- Sidebar FadeIn: `space-y-6` → `flex flex-col gap-6` (D-08 pattern)

**i18n** (`messages/*.json`): Added `officeDetails` key to all 5 locale files.

### Task 2: Visual QA (PENDING — checkpoint:human-verify)

Awaiting human visual verification of mobile + desktop layouts.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] shadcn CLI fails in pnpm workspace worktree**
- **Found during:** Task 1, Step 1
- **Issue:** `npx shadcn@latest add collapsible` fails with `ERR_PNPM_ADDING_TO_ROOT` — CLI tries to install `radix-ui` but pnpm workspace blocks root installs without `-w` flag
- **Fix:** Scaffolded `collapsible.tsx` manually using the same `radix-ui` import pattern as `accordion.tsx` (already installed, already exports `Collapsible`)
- **Files modified:** `src/components/ui/collapsible.tsx`
- **Commit:** 62821be

## Known Stubs

None — all layout changes are fully wired with real data.

## Self-Check: PASSED

- `src/components/ui/collapsible.tsx` exists: FOUND
- `src/app/[locale]/(site)/contact/page.tsx` updated: FOUND
- `messages/en.json` has officeDetails: FOUND
- Commit 62821be: FOUND
- All 7 E2E tests pass
- TypeScript type check: PASS
