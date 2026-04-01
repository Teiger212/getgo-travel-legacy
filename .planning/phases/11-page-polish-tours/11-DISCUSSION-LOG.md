# Phase 11: Page Polish: Tours - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-01
**Phase:** 11-page-polish-tours
**Areas discussed:** Gallery, InquirySidebar & CTA, Filter & region UX, Grid scannability, Detail page flow

---

## Tour Gallery

| Option | Description | Selected |
|--------|-------------|----------|
| Reuse ImageGallery | Same component as cruises — gallery grid + lightbox with swipe/cross-fade | ✓ |
| Simpler gallery | Horizontal thumbnail strip below hero, no lightbox | |

**User's choice:** Reuse ImageGallery — but move from cruise/ to shared/ first
**Notes:** User asked if ImageGallery was a separate component or inside cruise. Confirmed it's in cruise/ but generic. User chose to move to shared/.

---

## ImageGallery Location

| Option | Description | Selected |
|--------|-------------|----------|
| Move to shared/ | Move image-gallery.tsx from cruise/ to shared/. Update cruise import. | ✓ |
| Keep in cruise/, import cross-directory | Tour imports from @/components/cruise/image-gallery | |

**User's choice:** Move to shared/ (Recommended)
**Notes:** None

---

## InquirySidebar & CTA

| Option | Description | Selected |
|--------|-------------|----------|
| Keep InquirySidebar | Simpler sidebar: price + CTA + footnote. Tours don't need date picker or guest counter. | ✓ |
| Match BookingStub style | Upgrade to same visual treatment as cruises | |
| You decide | Claude picks level of parity | |

**User's choice:** Keep InquirySidebar
**Notes:** None

---

## Filter Section Ordering

| Option | Description | Selected |
|--------|-------------|----------|
| Match cruises | Price first, then duration, region, bestFor | ✓ |
| Region first | Tours are region-driven — put region filter at top | |
| You decide | Claude picks based on UX analysis | |

**User's choice:** Match cruises (Recommended)
**Notes:** None

---

## Grid Scannability & Detail Page Flow

| Option | Description | Selected |
|--------|-------------|----------|
| You decide | Claude audits and polishes based on Phase 10 patterns | ✓ |
| I have specifics | User describes what they want | |

**User's choice:** You decide
**Notes:** None

---

## Claude's Discretion

- Detail page section ordering and spacing
- Typography/spacing parity between InquirySidebar and BookingStub
- Grid card differentiation polish
- Highlight presentation in detail page

## Deferred Ideas

None — discussion stayed within phase scope.
