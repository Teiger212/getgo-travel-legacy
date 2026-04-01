# Phase 10: Page Polish: Cruises - Context

**Gathered:** 2026-04-01
**Status:** Ready for planning

<domain>
## Phase Boundary

Polish the cruise listing (`/cruises`) and detail (`/cruises/[slug]`) pages for comparison confidence, visual quality, and conversion UX. Focus on visual differentiation, gallery interactions, filter polish, and pricing clarity. No new features — this is a quality pass on existing functionality.

**Cross-page consistency constraint:** Cruises and tours share `ListingPageLayout`, `ProductCard`, `FilterBar`, `StaggerGrid`, and `ProductGridSkeleton`. Any changes to shared components must work for both pages. Polish cruise-specific components (ImageGallery, BookingStub, CruiseFilters) independently.

</domain>

<decisions>
## Implementation Decisions

### Card Differentiation (Listing Page)
- **D-01:** Badge-driven differentiation — lean on bestFor badges, star ratings, and duration badges to distinguish cruises. No card layout changes or visual variation between cards.
- **D-02:** Consistent with tours — ProductCard rendering stays identical across cruises and tours listing pages. Any improvements to ProductCard apply to both.

### Gallery & Detail Flow
- **D-03:** Light polish only — fix spacing, improve lightbox transitions, add swipe gestures on mobile. Keep current grid layout (main image + gallery thumbnails).
- **D-04:** No gallery redesign — no masonry, no hero+thumbnail strip, no layout overhaul.

### Filter & Sort UX
- **D-05:** General polish — tighten spacing, improve active state feedback, ensure mobile sheet experience matches tours. No new filter types.
- **D-06:** Results count must be visible above the grid in the main content area (e.g., "Showing 22 cruises"). Currently `resultsText` only appears inside FilterSidebar and mobile sheet — needs to surface in the grid header area. This applies to both cruises and tours via the shared FilterBar/grid pattern.
- **D-07:** No quick-filter chips — keep existing sidebar + mobile sheet pattern.

### Pricing & Conversion
- **D-08:** Clarity pass — improve price hierarchy, cabin comparison readability, and CTA wording. No new booking features.
- **D-09:** No side-by-side cabin comparison — keep existing tab-based cabin switching.

### Shared Component Consistency
- **D-10:** `ListingPageLayout` is the shared wrapper — any spacing/header changes here affect cruises, tours, blog, explore, and contact. Changes must be intentional and tested across all consumers.
- **D-11:** Polish to cruise-specific components (ImageGallery, BookingStub, CruiseFilters, cruise detail page layout) can be done independently without affecting tours.

### Claude's Discretion
- Detail page section ordering and spacing adjustments
- Specific animation timing for gallery lightbox transitions
- Mobile swipe gesture implementation approach for gallery
- Active filter state visual treatment (color, badge count, etc.)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Design System
- `docs/DESIGN.md` — Brand personality, aesthetic direction, anti-AI-slop checklist
- `src/app/globals.css` — OKLch color tokens, Tailwind CSS 4 theme

### Shared Components (changes affect both cruises and tours)
- `src/components/shared/listing-page-layout.tsx` — Shared listing wrapper (cruises, tours, blog, explore, contact)
- `src/components/shared/product-card.tsx` — Shared product card
- `src/components/shared/filter-bar.tsx` — Shared filter bar (desktop sidebar + mobile sheet)
- `src/components/shared/filter-sidebar.tsx` — Filter sections renderer
- `src/components/shared/stagger-grid.tsx` — Grid animation wrapper
- `src/components/shared/product-grid-skeleton.tsx` — Loading skeleton
- `src/hooks/use-filter-state.ts` — URL-driven filter state hook

### Cruise-Specific Components
- `src/components/cruise/cruise-grid.tsx` — Cruise listing grid with filters
- `src/components/cruise/cruise-filters.tsx` — Cruise filter configuration
- `src/components/cruise/image-gallery.tsx` — Detail page image gallery
- `src/components/cruise/booking-stub.tsx` — Detail page booking sidebar

### Pages
- `src/app/[locale]/(site)/cruises/page.tsx` — Cruises listing page
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — Cruise detail page

### Prior Phase Context
- `.planning/phases/09.5-cross-page-design-consistency/09.5-CONTEXT.md` — Cross-page decisions (D-01 through D-15) that constrain this phase
- `.planning/phases/04-product-enhancements/04-CONTEXT.md` — BestFor badges, inclusions/exclusions, BookingStub decisions

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ListingPageLayout` — shared wrapper, already handles breadcrumbs + H1 + description + container
- `ProductCard` — server component with bestFor badges, price display, meta slot
- `FilterBar` — desktop sidebar + mobile sheet, sort select, results text
- `useFilterState` — URL-driven filter/sort state management
- `getBestForLabels` — translation helper for bestFor badge labels
- `ImageGallery` — lightbox with keyboard nav, LQIP placeholders
- `BookingStub` — date picker, guest counter, cabin selector, URL state
- `StickyMobileCTA` — mobile-only sticky bar with price + CTA
- `RelatedProducts` — server component fetching 3 related items
- `InclusionsExclusions` — check/X icon lists
- `BestForBadge` — jade-mist styled tag

### Established Patterns
- Filter state via URL search params (useSearchParams + router.replace)
- `resultsText` computed in cruise-filters.tsx, passed to FilterBar
- Desktop: sidebar filters (sticky, 260px) + grid. Mobile: sheet-based filters
- Detail page: 2/3 + 1/3 grid (content + BookingStub sidebar)
- Cabin types: tab-based switching with card per cabin

### Integration Points
- Results count display needs to surface in grid header area (D-06) — likely a small addition to CruiseGrid or FilterBar
- Gallery lightbox transitions — contained in ImageGallery component
- Any FilterBar changes must be verified on tours page too

</code_context>

<specifics>
## Specific Ideas

- User specifically called out `ListingPageLayout` as the shared component to keep consistent between cruises and tours
- Results count ("Showing 22 cruises") should be visible in the main content area, not just buried in sidebar/sheet — this is a cross-page concern that should also work for tours
- Badge-driven differentiation keeps the visual language simple and lets content (bestFor, ratings, duration) do the distinguishing work

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 10-page-polish-cruises*
*Context gathered: 2026-04-01*
