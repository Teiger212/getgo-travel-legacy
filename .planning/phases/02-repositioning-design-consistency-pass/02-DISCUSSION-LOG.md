# Phase 2: Repositioning + Design Consistency Pass - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-23
**Phase:** 02-repositioning-design-consistency-pass
**Areas discussed:** Repositioning depth, Visual polish priority, Logo placeholder, Design token standardization
**Mode:** Auto (--auto flag)

---

## Repositioning Depth

| Option | Description | Selected |
|--------|-------------|----------|
| Metadata + structured data + key visible copy | Update JSON-LD, OG tags, manifest, homepage hero tagline, about intro. Leave product copy unchanged. | ✓ |
| Full copy rewrite | Rewrite all visible copy across all pages to de-emphasize Ha Long Bay | |
| Metadata only | Only update structured data and OG tags, no visible copy changes | |

**User's choice:** [auto] Metadata + structured data + key visible copy (recommended default)
**Notes:** Aligns with memory: Vietnam repositioning confirmed. Ha Long Bay stays as product category.

---

## Visual Polish Priority

| Option | Description | Selected |
|--------|-------------|----------|
| All pages, homepage first | Systematic audit, highest-traffic pages prioritized | ✓ |
| Homepage + listings only | Focus on the 3 highest-traffic pages | |
| All pages equally | No prioritization | |

**User's choice:** [auto] All pages, homepage first (recommended default)
**Notes:** None

---

## Logo Placeholder

| Option | Description | Selected |
|--------|-------------|----------|
| Styled text logo | Polish the existing text treatment — font weight, spacing, size | ✓ |
| SVG placeholder | Create a simple SVG icon + text combo | |
| Image placeholder | Use a placeholder image file | |

**User's choice:** User explicitly stated "we need a logo but thats TBD, can add a placeholder for now"
**Notes:** Current header.tsx already renders "GetGo Travel" as text. Refine styling.

---

## Design Token Standardization

| Option | Description | Selected |
|--------|-------------|----------|
| Standardize via Tailwind classes | Use existing Tailwind spacing scale consistently, no custom tokens | ✓ |
| Custom design tokens | Create a design token config file with semantic spacing names | |

**User's choice:** [auto] Standardize via Tailwind classes (recommended default)
**Notes:** Keeps complexity low. Tailwind 4 with OKLch colors already provides the design system.

---

## Claude's Discretion

- Specific spacing values and section padding
- Heading hierarchy fixes
- Component refinement details
- Mobile breakpoint specifics
- Text logo styling refinements

## Deferred Ideas

None — discussion stayed within phase scope.
