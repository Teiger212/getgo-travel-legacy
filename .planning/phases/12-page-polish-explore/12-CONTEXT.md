# Phase 12: Page Polish: Explore - Context

**Gathered:** 2026-04-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Polish the explore/discovery page (`/explore`) for visual quality, map interactions, responsive behavior, and section flow. No new features — this is a quality pass on existing functionality. The page stays standalone (homepage merge deferred).

</domain>

<decisions>
## Implementation Decisions

### Map Experience & Interactions
- **D-01:** CSS transitions only (no Framer Motion layoutId). Incremental polish on existing hover/select behavior.
- **D-02:** Reposition tooltip to anchor near the hovered province centroid rather than fixed at map top.
- **D-03:** Add subtle `scale(1.03)` on highlighted region card to reinforce map↔card link.
- **D-04:** Tighten sticky map offset so SVG stays visible while scrolling region cards in detail view.

### Mobile Carousel
- **D-05:** Keep current Embla configuration: center-aligned, loop mode, dot pagination.
- **D-06:** No changes to card sizing (75% mobile, 65% sm) or touch behavior.

### Page Structure & Flow
- **D-07:** Both featured product sections (cruises + tours) share a single tinted background band to separate them from the white map section above and the CTA below.
- **D-08:** Tours section gets a distinct grid layout (not identical 3-col as cruises) for visual differentiation.
- **D-09:** Page rhythm: white (map) → tinted band (featured cruises + tours) → emerald-bay/5 CTA.

### Map Standalone vs Homepage
- **D-10:** Keep /explore as a standalone page. Homepage map integration deferred to a future phase pending analytics.

### Claude's Discretion
- Tinted background color choice for the featured sections band (warm-sand/30, neutral-50/50, emerald-bay/3 — whatever looks best in context)
- Tours grid layout variant (asymmetric, 2-col, 1-large+2-small — whatever creates the best visual contrast with the cruises 3-col)
- Detail page section ordering and spacing adjustments
- Animation timing for map hover transitions
- Tooltip styling and positioning specifics

### Folded Todos
None.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Design System
- `docs/DESIGN.md` — Brand personality, aesthetic direction, anti-AI-slop checklist
- `src/app/globals.css` — OKLch color tokens, Tailwind CSS 4 theme

### Explore Components
- `src/app/[locale]/(site)/explore/page.tsx` — Explore page (173 lines)
- `src/components/explore/vietnam-map.tsx` — Map orchestrator with AnimatePresence
- `src/components/explore/map-section-picker.tsx` — 3 section picker cards (MasterView)
- `src/components/explore/map-detail-view.tsx` — Detail view with SVG provinces + region cards (325 lines)
- `src/components/explore/region-carousel.tsx` — Mobile Embla carousel (115 lines)
- `src/components/explore/map-data.ts` — Section/region/province data mappings

### Shared Components (changes affect multiple pages)
- `src/components/shared/listing-page-layout.tsx` — Shared listing wrapper
- `src/components/shared/product-card.tsx` — Shared product card (identical across cruises/tours)
- `src/components/shared/section-header.tsx` — Section header with label + icon
- `src/components/shared/cta-section.tsx` — CTA section component

### Data
- `src/data/regions.ts` — Tourism region definitions
- `src/data/map-manifest.ts` — Map segment images and LQIP data

### Prior Phase Decisions
- `.planning/phases/09.5-cross-page-design-consistency/09.5-CONTEXT.md` — Section background semantic system, spacing tiers, ListingPageLayout constraints
- `.planning/phases/10-page-polish-cruises/10-CONTEXT.md` — ProductCard stays identical, shared component change constraints

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ListingPageLayout` — already wraps the explore page
- `ProductCard` + `mapCruiseToCard`/`mapTourToCard` — featured product rendering
- `SectionHeader` — consistent section titling with label + icon
- `CtaSection` — reusable CTA with configurable content
- `regionColors` + `getFill()` — SVG province color mapping with hover states
- `provinceToRegion` mapping — links SVG provinces to tourism regions

### Established Patterns
- Framer Motion `AnimatePresence` for master↔detail transitions
- `useSearchParams` for section selection (URL-driven state)
- `useReducedMotion` respected throughout
- Embla Carousel for mobile carousels
- CSS `transition-colors duration-150` on SVG paths

### Integration Points
- Map detail view links to `/tours?region={id}` and `/blog?region={id}`
- Featured sections use same ProductCard as listing pages
- ListingPageLayout changes propagate to cruises, tours, blog, contact

</code_context>

<specifics>
## Specific Ideas

- User noted warm-sand/cream tint is uncertain — Claude should evaluate in context and may use a subtler neutral instead
- Both product sections share the tinted band (not just tours)

</specifics>

<deferred>
## Deferred Ideas

- **Homepage map integration** — Consider adding the interactive map (or a simplified version) to the homepage. Depends on post-launch analytics showing /explore traffic patterns. Could be a standalone Phase N addition.

</deferred>

---

*Phase: 12-page-polish-explore*
*Context gathered: 2026-04-02*
