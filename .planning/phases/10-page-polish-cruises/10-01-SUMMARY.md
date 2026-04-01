---
phase: 10-page-polish-cruises
plan: "01"
subsystem: ui
tags: [next-intl, cruise, tour, filter, booking, i18n, aria]

requires:
  - phase: 04-product-enhancements
    provides: BookingStub component and cruise filter system
  - phase: 02.3-ux-fixes
    provides: CruiseFilters, TourGrid, StickyMobileCTA pattern

provides:
  - Results count text above product grids on /cruises and /tours (D-06)
  - i18n ARIA labels for BookingStub guest counter (D-08)
  - Lower-pressure "Request to Book" CTA wording across all 5 locales
  - text-sm typography for BookingStub field labels and noPaymentNote (D-11)
  - Cruise filter section ordering aligned with tours (price first) (D-05)

affects: [10-page-polish-cruises]

tech-stack:
  added: []
  patterns:
    - "Compute resultsText inline in grid inner component, display above StaggerGrid using text-sm text-muted-foreground"
    - "BookingStub labels prop pattern — all aria-labels passed as strings from server component for i18n support"

key-files:
  created: []
  modified:
    - src/components/cruise/cruise-grid.tsx
    - src/components/tour/tour-grid.tsx
    - src/components/cruise/booking-stub.tsx
    - src/components/cruise/cruise-filters.tsx
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json

key-decisions:
  - "Cruise filter section order: price → duration → location (region-specific) → rating → bestFor — aligns with tour pattern of price first"
  - "Results count rendered inline in CruiseGridInner/TourGridInner (not relying on FilterBar's resultsText which only shows inside the mobile sheet button and sidebar)"
  - "bookNow changed from 'Book Now' to 'Request to Book' in all 5 locales — lower-pressure wording per DESIGN.md"

requirements-completed: []

duration: 18min
completed: 2026-04-01
---

# Phase 10 Plan 01: Page Polish — Cruises Listing + BookingStub Summary

**Results count above cruise/tour grids, i18n BookingStub ARIA labels and "Request to Book" CTA, cruise filter section order aligned with tours**

## Performance

- **Duration:** ~18 min
- **Started:** 2026-04-01T00:00:00Z
- **Completed:** 2026-04-01T00:18:00Z
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments

- Added results count text ("22 cruises" / "8 of 22 cruises") above the product grids on both /cruises and /tours listing pages — renders inline in the main content column, visible on mobile and desktop
- Polished BookingStub: i18n ARIA labels for guest counter buttons, lower-pressure "Request to Book" CTA in all 5 locales, field labels and noPaymentNote upgraded from text-xs to text-sm for readability
- Verified and fixed cruise filter section ordering — price moved to first position to match tours pattern; label namespaces, activeCount, hasActiveFilters, and resultsText already matched

## Task Commits

1. **Task 1: Add results count above product grids (D-06)** - `ef31daf` (feat)
2. **Task 2: Polish BookingStub — ARIA labels, CTA wording, typography (D-08, D-11)** - `8358337` (feat)
3. **Task 3: Verify and fix cruise filter parity with tours (D-05)** - `cfdf797` (refactor)

## Files Created/Modified

- `src/components/cruise/cruise-grid.tsx` — Added resultsText `<p>` above StaggerGrid using ct("cruisesCount"/"cruisesFiltered")
- `src/components/tour/tour-grid.tsx` — Added resultsText `<p>` above StaggerGrid using t("toursCount"/"toursFiltered")
- `src/components/cruise/booking-stub.tsx` — Added decreaseGuests/increaseGuests to BookingStubLabels, i18n aria-labels, text-xs → text-sm for 4 elements
- `src/components/cruise/cruise-filters.tsx` — Reordered sections: price first, then duration, location, rating, bestFor
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — Pass decreaseGuests and increaseGuests in BookingStub labels object
- `messages/en.json` — booking.bookNow updated to "Request to Book"; added decreaseGuests, increaseGuests
- `messages/vi.json` — Same additions in Vietnamese
- `messages/zh.json` — Same additions in Chinese
- `messages/ko.json` — Same additions in Korean
- `messages/ja.json` — Same additions in Japanese

## Decisions Made

- Cruise filter section order changed to price → duration → location → rating → bestFor (was duration → location → rating → price → bestFor). This aligns with tours filter pattern where price is first, then specifics.
- Results count is rendered directly in the CruiseGridInner/TourGridInner component, not reused from CruiseFilters/TourFilters. The FilterBar's resultsText is only used inside the mobile sheet close button and FilterSidebar — not visible above the grid.
- bookNow wording: "Book Now" → "Request to Book" across all 5 locales, per DESIGN.md principle of low-pressure CTAs.

## Deviations from Plan

None — plan executed exactly as written. Task 3 verification found one discrepancy (section ordering) which was fixed as specified in the task action.

## Issues Encountered

None. TypeScript passed clean after each task. Production build succeeded.

## Known Stubs

None introduced by this plan.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Results count, BookingStub polish, and filter parity are complete for /cruises and /tours
- Plan 10-02 can proceed with cruise detail page polish (D-09, D-10, D-11)

---
*Phase: 10-page-polish-cruises*
*Completed: 2026-04-01*
