---
phase: 04-product-enhancements
plan: 03
subsystem: cruise-detail
tags: [booking-stub, date-picker, url-state, content-audit, sanity]
dependency_graph:
  requires: [04-01]
  provides: [PROD-03]
  affects: [cruise-detail-page, booking-flow]
tech_stack:
  added: []
  patterns:
    - useSearchParams + router.replace for URL-driven state in client components
    - Suspense boundary wrapping for components using useSearchParams
    - Sanity content audit script with markdown report output
key_files:
  created:
    - src/components/cruise/booking-stub.tsx
    - scripts/audit-cruise-content.ts
  modified:
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx
    - .gitignore
decisions:
  - "BookingStub is desktop-only (hidden lg:block) — mobile uses StickyMobileCTA pattern"
  - "URL state via useSearchParams + router.replace with scroll:false, Suspense boundary required"
  - "Guest count stored in both local useState and URL param for immediate UI feedback"
  - "Book Now uses router.push to /contact with product, type, cabin, checkin, guests params"
  - "Audit script outputs to scripts/output/ which is now gitignored (generated data)"
metrics:
  duration: 12m
  completed: "2026-03-24"
  tasks: 2
  files: 4
---

# Phase 04 Plan 03: Booking Stub + Content Audit Summary

**One-liner:** Interactive booking stub with date picker, guest counter, and cabin selector replaces InquirySidebar on cruise detail; URL-driven state; content audit script outputs per-cruise completeness report.

## What Was Built

### Task 1: BookingStub Component + Cruise Detail Integration

Created `src/components/cruise/booking-stub.tsx` — a client component that replaces `InquirySidebar` on the cruise detail page sidebar.

**Key features:**
- Date picker via `Calendar` component + `Popover`, formatted with `date-fns`
- Guest counter (1–20) with ARIA-compliant buttons and `aria-live="polite"` on count
- Cabin type selector with `role="radiogroup"`, `aria-checked`, keyboard support (Enter/Space)
- All state persisted in URL via `useSearchParams` + `router.replace({ scroll: false })`
- Book Now navigates to `/contact?product=...&type=cruise&cabin=...&checkin=...&guests=...`
- Desktop-only: `hidden lg:block` — mobile continues using `StickyMobileCTA`

Updated `src/app/[locale]/(site)/cruises/[slug]/page.tsx`:
- Removed `InquirySidebar` import, removed `bookingFeatureIcons` array
- Added `BookingStub` wrapped in `<Suspense>` boundary (required for `useSearchParams`)
- Added `getTranslations("booking")` for `tb` labels passed as props

### Task 2: Cruise Content Completeness Audit Script

Created `scripts/audit-cruise-content.ts` — a rerunnable TSX script that:
- Queries all cruise docs from Sanity with English translations
- Checks 8 primary fields: mainImage, gallery (2+), description, fullDescription, itinerary (1+), inclusions, exclusions, cabinTypes (1+)
- Checks per-cabin: image, description, price > 0
- Outputs markdown report to `scripts/output/cruise-content-audit.md`
- Prints console summary table with score per cruise

Run: `pnpm exec tsx scripts/audit-cruise-content.ts`

Added `scripts/output/` to `.gitignore` to exclude generated audit reports from version control.

## Decisions Made

| Decision | Rationale |
|----------|-----------|
| Desktop-only BookingStub (hidden lg:block) | Mobile uses StickyMobileCTA — no inline booking widget on mobile per plan spec |
| Suspense boundary around BookingStub | Next.js requires Suspense for components using useSearchParams in RSC pages |
| Local useState for guest count + URL sync | Immediate UI responsiveness without waiting for URL update |
| router.replace with scroll:false | Consistent with cruise-filters.tsx pattern — URL updates without scroll jump |
| scripts/output/ gitignored | Audit output is generated data, not source — should not be committed |

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None. The BookingStub navigates to `/contact` with pre-filled params. The contact form itself was wired in Phase 02.3. This is complete end-to-end for the booking inquiry flow.

## Verification

- `pnpm exec tsc --noEmit` exits 0
- `pnpm build` exits 0
- BookingStub imports: Calendar, Popover/PopoverContent/PopoverTrigger, format from date-fns, useSearchParams, useRouter/usePathname from @/i18n/navigation
- Cruise detail page wraps BookingStub in Suspense, uses getTranslations("booking")
- Audit script queries `_type == "cruise"`, checks all required fields, outputs markdown

## Self-Check: PASSED

Files verified:
- `src/components/cruise/booking-stub.tsx` — FOUND
- `scripts/audit-cruise-content.ts` — FOUND
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — imports BookingStub, has Suspense, has tb = getTranslations("booking")

Commits:
- `7579fd5` — Task 1: BookingStub + cruise detail page
- `9449ade` — Task 2: audit-cruise-content.ts + .gitignore
