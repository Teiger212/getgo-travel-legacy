# Phase 03: Explore / Interactive Map — Context

**Gathered:** 2026-03-23
**Status:** Ready for planning

<domain>
## Phase Boundary

Complete the interactive Vietnam explore/map page to launch quality. The core map interaction (SVG sections → region drill-down) is already built. This phase hardens it: verify region→product deep-linking works end-to-end, add missing ARIA/keyboard accessibility, ensure all 11 regions show accurate data, and polish the mobile experience.

Does NOT include: new map features (search, itinerary builder), region-specific landing pages, or new product types (packages).

</domain>

<decisions>
## Implementation Decisions

### Region Selection UX
- **D-01:** Keep existing section→region drill-down pattern (MasterView → DetailView with AnimatePresence). No redesign needed — focus on completeness and polish.
- **D-02:** All 11 tourism regions must be individually selectable and show accurate tour/cruise counts from Sanity.

### Deep-Link Filter Behavior
- **D-03:** "See tours in [region]" navigates to `/tours?region={regionId}` with the region filter pre-applied. The tour grid must show the filter as active (visible chip/select state) on arrival.
- **D-04:** "See cruises in [region]" navigates to `/cruises?region={regionId}` — same pattern. For regions without cruises (most regions outside Ha Long Bay area), show the empty state component.
- **D-05:** Deep-links must be crawlable `<a href>` elements, not JS-only navigation.

### Map Accessibility
- **D-06:** ARIA labels on all interactive SVG path elements (province names). This is SEO-relevant — screen readers and crawlers benefit.
- **D-07:** Keyboard-focusable regions — Tab through sections, Enter to select. Basic keyboard nav only, no complex focus management.
- **D-08:** `prefers-reduced-motion` fallback for AnimatePresence transitions — skip or reduce animation duration. Standard Framer Motion pattern.

### Mobile Map Experience
- **D-09:** Keep existing pattern: SVG map hidden below `lg` breakpoint, region cards shown instead. Already implemented and tested in E2E.
- **D-10:** Region cards on mobile must link to filtered listings (same deep-link as desktop map).

### Claude's Discretion
- Performance optimization approach (lazy loading map SVG, image optimization)
- Region card visual polish (spacing, typography, image aspect ratios)
- Map color scheme and hover/active state styling
- SEO structured data for explore page (if needed beyond current implementation)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Explore Page Components
- `src/components/explore/vietnam-map.tsx` — Main map component with section→detail drill-down
- `src/components/explore/map-detail-view.tsx` — Detail view showing SVG + region sidebar
- `src/components/explore/map-section-picker.tsx` — Master view with section selection
- `src/components/explore/map-data.ts` — Section definitions, viewboxes, province mappings
- `src/components/explore/region-cards.tsx` — Mobile region card grid

### Data Sources
- `src/data/regions.ts` — 11 tourism region definitions (IDs, names, descriptions)
- `src/data/map-manifest.ts` — Region thumbnail image paths
- `src/sanity/lib/queries.ts` — FEATURED_CRUISES_QUERY, FEATURED_TOURS_QUERY

### Filter Integration Points
- `src/components/cruise/cruise-filters.tsx` — Cruise filter bar (reads URL params)
- `src/components/tour/tour-grid.tsx` — Tour grid with region filtering (reads URL params)

### Shared Components
- `src/components/shared/product-card.tsx` — Full-card link ProductCard
- `src/components/shared/empty-state.tsx` — Empty state with clear filters
- `src/components/shared/listing-page-layout.tsx` — Listing page shell

### Requirements
- `.planning/REQUIREMENTS.md` — EXPL-01, EXPL-02, EXPL-03

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `VietnamMap` component (46 lines) — Already handles section selection state, AnimatePresence transitions
- `DetailView` (292 lines) — SVG rendering, region sidebar with images and links, province hover states
- `RegionCards` (81 lines) — Mobile-friendly card grid with region links
- `EmptyState` component — Available for zero-result filter states
- `ProductCard` — Full-card link pattern, used on explore page for featured products

### Established Patterns
- URL-based state: Tour/cruise filters read `?region=X` from URL params
- Region IDs: camelCase (`haLongBay`, `northeast`, `southCoast`) — 11 total
- Responsive hide/show: `hidden lg:block` for desktop map, `lg:hidden` for mobile cards
- AnimatePresence `mode="wait"` for master→detail transitions

### Integration Points
- Explore page fetches featured cruises/tours via GROQ queries
- Region→listing links: `/tours?region={id}` and `/cruises?region={id}`
- E2E tests exist: `navigation.spec.ts` covers SVG map visibility and region card navigation

</code_context>

<specifics>
## Specific Ideas

No specific requirements — the map is largely built. Focus is on completeness verification, accessibility hardening, and ensuring deep-links work end-to-end.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 03-explore-interactive-map-complete*
*Context gathered: 2026-03-23*
