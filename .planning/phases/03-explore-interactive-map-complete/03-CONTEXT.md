# Phase 03: Explore / Interactive Map — Context

**Gathered:** 2026-03-24 (updated from interactive discussion)
**Status:** Ready for planning

<domain>
## Phase Boundary

Complete the interactive Vietnam explore/map page to launch quality with high visual polish. The core map interaction (SVG sections → region drill-down) is already built. This phase: adds live region counts from Sanity, verifies region→product deep-linking end-to-end, applies high-polish map visuals (gradients, animations via impeccable skills), makes URL-driven state shareable, hardens accessibility for SEO, and upgrades mobile to a horizontal scroll carousel with rich cards.

Does NOT include: new map features (search, itinerary builder), region-specific landing pages, or new product types (packages).

</domain>

<decisions>
## Implementation Decisions

### Region Data Accuracy
- **D-01:** Live tour/cruise counts per region from Sanity GROQ queries. Not hardcoded.
- **D-02:** When a region has zero products for a type (e.g., no cruises in Mekong Delta), **hide** the link entirely. Don't show disabled/grayed-out links — cleaner UX, better SEO.
- **D-03:** Region selection state is **URL-driven** (`/explore?region=haLongBay`). Shareable links, browser back/forward works.
- **D-04:** E2E test the full deep-link flow: click region → navigate to `/tours?region=X` → verify filter is active and cards match region.

### Deep-Link Filter Behavior
- **D-05:** "See tours in [region]" navigates to `/tours?region={regionId}` with the region filter pre-applied. The tour grid must show the filter as active (visible chip/select state) on arrival.
- **D-06:** "See cruises in [region]" navigates to `/cruises?region={regionId}` — same pattern.
- **D-07:** Deep-links must be crawlable `<a href>` elements, not JS-only navigation.

### Map Interaction Polish (HIGH)
- **D-08:** **High polish** — Claude's creative direction + impeccable skills (`/impeccable:frontend-design` for map component, `/impeccable:animate` for transitions).
- **D-09:** Subtle gradient fills per region matching the emerald/golden-hour palette. Editorial, magazine-quality feel.
- **D-10:** Labels alongside map in sidebar (current pattern). Not overlaid on SVG.
- **D-11:** Keep existing province hover tooltip (region name, animated motion.div). Optionally enhance during polish pass.

### Map Accessibility (SEO-relevant)
- **D-12:** ARIA labels on interactive SVG path elements (province names). SEO-relevant — screen readers and crawlers benefit.
- **D-13:** Tab-focusable sections (not individual provinces), Enter to select. Basic keyboard nav only.
- **D-14:** `prefers-reduced-motion` fallback for AnimatePresence transitions.

### Mobile Region Experience
- **D-15:** SVG map hidden below `lg` breakpoint. Replace vertical card grid with **horizontal scroll carousel** (use existing Embla Carousel).
- **D-16:** Rich region cards: thumbnail image + region name + short description + live tour/cruise counts.
- **D-17:** Cards link to filtered listings (same deep-link pattern as desktop map).

### Claude's Discretion
- Performance optimization approach (lazy loading map SVG, image optimization)
- Carousel pagination indicators and snap behavior
- Map gradient color values and hover state transitions
- SEO structured data for explore page (if needed beyond current implementation)
- Region card aspect ratios and image sizing

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Explore Page Components
- `src/components/explore/vietnam-map.tsx` — Main map component with section→detail drill-down
- `src/components/explore/map-detail-view.tsx` — Detail view showing SVG + region sidebar (292 lines)
- `src/components/explore/map-section-picker.tsx` — Master view with section selection
- `src/components/explore/map-data.ts` — Section definitions, viewboxes, province mappings, colors
- `src/components/explore/region-cards.tsx` — Mobile region card grid (to be converted to carousel)

### Data Sources
- `src/data/regions.ts` — 11 tourism region definitions (IDs, names, descriptions)
- `src/data/map-manifest.ts` — Region thumbnail image paths
- `src/sanity/lib/queries.ts` — FEATURED_CRUISES_QUERY, FEATURED_TOURS_QUERY (need per-region count queries)

### Filter Integration Points
- `src/components/cruise/cruise-filters.tsx` — Cruise filter bar (reads URL params)
- `src/components/tour/tour-grid.tsx` — Tour grid with region filtering (reads URL params)

### Shared Components
- `src/components/shared/product-card.tsx` — Full-card link ProductCard
- `src/components/shared/empty-state.tsx` — Empty state with clear filters
- `src/components/shared/listing-page-layout.tsx` — Listing page shell

### Libraries
- `embla-carousel-react` — Already installed, use for mobile region carousel

### Requirements
- `.planning/REQUIREMENTS.md` — EXPL-01, EXPL-02, EXPL-03

### Design
- `docs/DESIGN.md` — Editorial + organic aesthetic, emerald/golden-hour palette

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `VietnamMap` component (46 lines) — Section selection state, AnimatePresence transitions
- `DetailView` (292 lines) — SVG rendering, region sidebar with images/links, province hover tooltip
- `RegionCards` (81 lines) — Mobile card grid (to be upgraded to carousel)
- `EmptyState` component — For zero-result filter states
- `Embla Carousel` — Already installed (`embla-carousel-react@8.6.0`), used on homepage
- Province hover tooltip — Already implemented (animated motion.div with region name)

### Established Patterns
- URL-based state: Tour/cruise filters read `?region=X` from URL params
- Region IDs: camelCase (`haLongBay`, `northeast`, `southCoast`) — 11 total
- Responsive hide/show: `hidden lg:block` for desktop map, `lg:hidden` for mobile cards
- AnimatePresence `mode="wait"` for master→detail transitions
- SVG has `role="img"` and `aria-label` per section already

### Integration Points
- Explore page fetches featured cruises/tours via GROQ queries
- Region→listing links: `/tours?region={id}` and `/cruises?region={id}`
- E2E tests exist: `navigation.spec.ts` covers SVG map visibility and region card navigation

</code_context>

<specifics>
## Specific Ideas

- Use impeccable skills for high visual polish: `/impeccable:frontend-design` for map component, `/impeccable:animate` for transitions, `/impeccable:polish` for final pass
- Mobile carousel should feel swipeable and natural — use Embla's snap alignment
- Region cards should be visually rich — aspirational photography with region info overlay

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 03-explore-interactive-map-complete*
*Context gathered: 2026-03-24*
