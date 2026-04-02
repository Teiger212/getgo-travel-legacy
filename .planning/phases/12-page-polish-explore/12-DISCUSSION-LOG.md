# Phase 12: Page Polish: Explore - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-02
**Phase:** 12-page-polish-explore
**Areas discussed:** Map experience & interactions, Mobile carousel & responsive, Page structure & flow, Map standalone vs homepage
**Mode:** Advisor (minimal_decisive calibration)

---

## Map Experience & Interactions

| Option | Description | Selected |
|--------|-------------|----------|
| CSS transitions, polished | Incremental polish: tooltip positioning, card scale on hover, sticky map offset | ✓ |
| Framer Motion layoutId | Shared-element transitions between SVG provinces and cards | |

**User's choice:** CSS transitions, polished
**Notes:** Recommended option. Editorial restraint aligns with project aesthetic.

---

## Mobile Carousel & Responsive

| Option | Description | Selected |
|--------|-------------|----------|
| Start-align + counter ("3/11") | Replace dots with counter, start-aligned for natural reading | |
| Keep current (center, loop, dots) | Keep existing center-aligned loop with dot pagination | ✓ |

**User's choice:** Keep current
**Notes:** User preferred existing behavior despite 11-dot density.

---

## Page Structure & Flow

| Option | Description | Selected |
|--------|-------------|----------|
| Differentiated grids | Tours gets distinct layout + background tint to break visual monotony | ✓ |
| Keep identical grids | Both sections stay 3-col white as-is | |

**User's choice:** Differentiated grids, but both sections share the tinted band (not just tours). User uncertain about warm-sand/cream — Claude to evaluate in context.
**Notes:** User initially asked for elaboration on the option. After explanation, chose differentiated but adjusted the tint scope to cover both product sections.

---

## Map Standalone vs Homepage

| Option | Description | Selected |
|--------|-------------|----------|
| Keep standalone | Polish /explore as its own page, revisit later | ✓ |
| Merge into homepage | Embed map on homepage, demote /explore | |

**User's choice:** Keep standalone (deferred to future phase)
**Notes:** User initially wanted to discuss merge placement, but agreed deferral is right for a polish phase.

---

## Claude's Discretion

- Tinted background color for featured sections band
- Tours grid layout variant
- Tooltip styling and positioning specifics
- Animation timing for map hover transitions

## Deferred Ideas

- Homepage map integration — future phase pending analytics
