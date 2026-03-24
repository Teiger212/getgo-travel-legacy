# Phase 4: Product Enhancements - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-24
**Phase:** 04-product-enhancements
**Areas discussed:** Inclusions/exclusions presentation, "Best for" tag design, Booking stub scope, Content audit approach

---

## Inclusions/Exclusions Presentation

| Option | Description | Selected |
|--------|-------------|----------|
| Match tour layout | Same Check/X icon list as tour detail pages. Consistent UX, reusable component. | ✓ |
| Two-column side-by-side | Inclusions left, exclusions right in a 2-col grid. | |
| Tabbed view | Toggle between Included/Not Included tabs. | |

**User's choice:** Match tour layout
**Notes:** None — straightforward consistency decision.

### Placement

| Option | Description | Selected |
|--------|-------------|----------|
| After itinerary | Matches ROADMAP spec. Natural flow. | ✓ |
| Before itinerary | Travelers see what's included upfront. | |
| You decide | Claude's discretion. | |

**User's choice:** After itinerary

---

## "Best for" Tag Design

### Tag Options

| Option | Description | Selected |
|--------|-------------|----------|
| 6 types | Couples, Families, Solo, Groups, Adventure, Luxury | |
| Expand to 8-10 types | Add: Honeymoon, Photography, Culture, Budget | ✓ |
| You decide | Claude picks based on catalog | |

**User's choice:** Expand to 8-10 types

### Badge Placement

| Option | Description | Selected |
|--------|-------------|----------|
| Cards + detail hero | Small badges on cards, prominent on detail pages | ✓ |
| Detail pages only | Keep cards clean | |
| Cards only | Quick filtering signal on listings | |

**User's choice:** Cards + detail hero
**Notes:** User asked whether products should support multiple badges. Agreed: yes, multi-select. Max 3 visible on cards, full set on detail pages.

### Card Badge Limit

| Option | Description | Selected |
|--------|-------------|----------|
| Max 3 visible | Show up to 3 on cards, full set on detail | ✓ |
| Max 2 visible | Tighter, very clean cards | |
| Show all | Every badge on cards | |

**User's choice:** Max 3 visible

---

## Booking Stub Scope

### Interactivity Level

| Option | Description | Selected |
|--------|-------------|----------|
| Full interactive UI | Date picker, guest count, cabin selector. URL state. | ✓ |
| Visual mockup only | Renders UI but nothing interactive | |
| Skip entirely | Defer to v2 | |

**User's choice:** Full interactive UI

### Book CTA Behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Open inquiry form pre-filled | Pre-fills cruise, cabin, dates, guests into contact form | ✓ |
| Show 'Coming soon' toast | Toast with option to inquire | |
| Link to WhatsApp | Deep-link with pre-filled message | |

**User's choice:** Open inquiry form pre-filled

---

## Content Audit Approach

| Option | Description | Selected |
|--------|-------------|----------|
| Script-generated report | Query all cruises, produce markdown checklist. Rerunnable. | ✓ |
| Manual Studio review | Review each cruise manually. One-time. | |
| You decide | Claude picks approach | |

**User's choice:** Script-generated report

---

## Claude's Discretion

- BestForBadge component styling
- Date picker library (react-day-picker already installed)
- Exact tag type count (8-10 range)
- Audit script output format

## Deferred Ideas

- Content sourcing from https://indochinatodaytravel.com/destinations/top-vietnam-places-to-visit/ — belongs in Phase 5 (CONT-01)
- WhatsApp deep-link button — v2 requirement (BOOK-04)
