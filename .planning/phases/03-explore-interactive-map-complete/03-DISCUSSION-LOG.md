# Phase 03: Explore / Interactive Map — Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-23
**Phase:** 03-explore-interactive-map-complete
**Areas discussed:** Region selection UX, Deep-link filter behavior, Map accessibility, Mobile map experience
**Mode:** --auto (all areas auto-selected with recommended defaults)

---

## Region Selection UX

| Option | Description | Selected |
|--------|-------------|----------|
| Keep existing drill-down | Section→region with AnimatePresence, already built | ✓ |
| Redesign to flat list | All 11 regions visible at once, no sections | |
| Searchable regions | Add search/filter to region list | |

**User's choice:** [auto] Keep existing drill-down (recommended default)
**Notes:** Core interaction already functional. Focus on completeness, not redesign.

---

## Deep-Link Filter Behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Navigate with filter pre-applied | /tours?region=X, filter chip visible on arrival | ✓ |
| Navigate without filter | /tours, user clicks filter manually | |
| Region landing page | Dedicated /explore/halong page with filtered content | |

**User's choice:** [auto] Navigate with filter pre-applied (recommended default)
**Notes:** Matches existing URL param pattern in cruise-filters.tsx and tour-grid.tsx.

---

## Map Accessibility

| Option | Description | Selected |
|--------|-------------|----------|
| SEO-relevant only | ARIA labels, keyboard-focusable, reduced-motion fallback | ✓ |
| Full WCAG 2.1 AA | Complete screen reader support, focus management, live regions | |
| Minimal | No accessibility additions | |

**User's choice:** [auto] SEO-relevant only (recommended default)
**Notes:** Per user's stated preference — accessibility that impacts SEO/rankings, not WCAG for its own sake.

---

## Mobile Map Experience

| Option | Description | Selected |
|--------|-------------|----------|
| Keep existing cards pattern | SVG hidden below lg, region cards shown instead | ✓ |
| Simplified mobile map | Pinch-to-zoom SVG on mobile | |
| Bottom sheet drill-down | Map visible, regions open bottom sheet | |

**User's choice:** [auto] Keep existing cards pattern (recommended default)
**Notes:** Already implemented and tested in E2E (navigation.spec.ts).

---

## Claude's Discretion

- Performance optimization approach
- Region card visual polish
- Map color scheme and hover states
- SEO structured data additions

## Deferred Ideas

None.
