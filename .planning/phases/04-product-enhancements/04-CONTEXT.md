# Phase 4: Product Enhancements - Context

**Gathered:** 2026-03-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Complete product detail page information architecture: cruise inclusions/exclusions, "Best for" traveler type tags on both cruises and tours, cruise content completeness audit, interactive booking stub on cruise detail pages, and listing page layout redesign (sidebar filters + product grid).

</domain>

<decisions>
## Implementation Decisions

### Inclusions/Exclusions (PROD-01)
- **D-01:** Match existing tour layout — same Check/X icon list pattern. Reuse the existing component from tour detail pages.
- **D-02:** Place after itinerary section on cruise detail page. Flow: overview -> itinerary -> inclusions/exclusions -> cabins.
- **D-03:** Add `inclusions` and `exclusions` string array fields to `cruiseTranslation` schema, mirroring `tour-translation.ts` pattern.

### "Best for" Tags (PROD-02)
- **D-04:** Expand to 8-10 traveler types. Base set: Couples, Families, Solo, Groups, Adventure, Luxury, Honeymoon, Photography, Culture, Budget.
- **D-05:** Products can have multiple tags (array field in Sanity). Multi-select in Studio.
- **D-06:** Show badges on both ProductCard listings (max 3 visible) and detail page hero (full set).
- **D-07:** Add `bestFor` field to both `tourTranslation` and `cruiseTranslation` schemas.
- **D-08:** All tag labels need translations in all 5 locale files (en, vi, zh, ko, ja).

### Booking Stub (PROD-03)
- **D-09:** Full interactive UI — date picker, guest count selector, cabin type selector. All interactive with state persisted in URL params (?cabin=deluxe&guests=2) for shareable links.
- **D-10:** "Book Now" button opens inquiry/contact form pre-filled with cruise name, cabin type, dates, and guest count. No payment backend.
- **D-11:** Cabin types already exist in cruise-translation schema (name, slug, image, description, size). Use existing data.

### Content Audit (PROD-03)
- **D-12:** Script-generated markdown report querying all cruises in Sanity. Checks: hero photo, gallery photos, cabin photos, cabin descriptions, itinerary, inclusions/exclusions. Rerunnable script in `scripts/`.
- **D-13:** Output is a CMS editor checklist — they can work through gaps without developer involvement.

### Listing Page Layout Redesign (Plan 4.4)
- **D-14:** Redesign cruise and tour listing pages with sidebar filters (desktop) + product grid layout. Reference: indochinatodaytravel.com layout pattern (collapsible filter categories in left sidebar, tabbed content, product grid).
- **D-15:** Mobile adaptation: sidebar filters collapse to sticky filter bar/button → full-screen sheet/drawer. Existing cruise filter sheet pattern to be extended.
- **D-16:** Filter categories to include: duration, region, travel style/type, price range. Exact categories TBD during research.
- **D-17:** NEEDS DEDICATED RESEARCH — mobile UX for sidebar-to-sheet pattern, filter interaction design, comparable quality across breakpoints. Research agent should investigate best practices from Intrepid Travel, G Adventures, and modern travel booking sites.

### Claude's Discretion
- BestForBadge component styling (Jade Mist tag color per design system, or Claude picks best visual treatment)
- Booking stub date picker library choice (react-day-picker already installed)
- Exact tag type options if 8-10 feels too many or too few after implementation
- Audit script output format (markdown table vs checklist)

</decisions>

<canonical_refs>
## Canonical References

### Existing Schema Patterns
- `src/sanity/schemas/tour-translation.ts` — Has `includes`/`excludes` arrays (lines 64-71) to mirror for cruise
- `src/sanity/schemas/cruise-translation.ts` — Has `cabinTypes` array (line 125+) with name, slug, image, description, size
- `src/sanity/schemas/cruise.ts` — Parent schema with cabinCount, rating, reviewCount

### Existing UI Patterns
- `src/app/[locale]/(site)/tours/[slug]/page.tsx` — Tour detail with Check/X inclusions/exclusions rendering
- `src/components/shared/product-card.tsx` — Shared ProductCard server component (where badges will go)
- `src/components/shared/inquiry-sidebar.tsx` — Existing inquiry sidebar to connect booking stub CTA
- `src/components/cruise/cruise-filters.tsx` — Existing cruise filter bar (inline above grid, sheet on mobile)
- `src/app/[locale]/(site)/cruises/page.tsx` — Cruise listing page (current layout: filters above, grid below)
- `src/app/[locale]/(site)/tours/page.tsx` — Tour listing page with region filter + pagination

### Layout Reference
- indochinatodaytravel.com/destinations/top-vietnam-places-to-visit/ — Sidebar filter + tabbed content + product grid layout (style rejected, layout pattern considered)

### Design System
- `docs/DESIGN.md` — Color palette, Jade Mist for tags, editorial aesthetic
- `src/app/globals.css` — Design tokens

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ProductCard` (server component): shared across cruise/tour listings — add badge slot
- `InquirySidebar`: existing inquiry form component — booking stub CTA should open this pre-filled
- `react-day-picker` v9.14.0: already installed, use for date picker in booking stub
- Tour detail Check/X rendering: extract to shared component for cruise reuse

### Established Patterns
- Sanity parent+child translation pattern: cruise.ts (parent) + cruise-translation.ts (child with locale content)
- GROQ queries with coalesce() for language fallback in `src/sanity/lib/queries.ts`
- URL state via useSearchParams (established in Phase 3 explore map)

### Integration Points
- Cruise detail page: `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — add inclusions/exclusions section, best-for badges, booking stub
- Product cards: `src/components/shared/product-card.tsx` — add best-for badge display
- GROQ queries: `src/sanity/lib/queries.ts` — extend cruise queries with new fields
- Sanity types: `src/sanity/types.ts` — update SanityCruise interface after typegen

</code_context>

<specifics>
## Specific Ideas

- Booking stub state in URL params enables shareable "I'm looking at this cabin for these dates" links
- Inquiry form pre-fill: cruise name + selected cabin + dates + guest count → contact form fields
- Content audit script pattern: similar to existing `scripts/` tooling (e.g., generate-map-assets.ts)
- Listing page layout: sidebar filters on desktop, sheet on mobile — research needed for mobile UX quality parity

</specifics>

<deferred>
## Deferred Ideas

- **Content sourcing from indochinatodaytravel.com** — User wants to crawl https://indochinatodaytravel.com/destinations/top-vietnam-places-to-visit/ and ingest tour/destination data. This belongs in Phase 5 (Content Sourcing / CONT-01). URL noted for research phase.
- **WhatsApp deep-link button** — Mentioned in v2 requirements (BOOK-04). Not in Phase 4 scope.

</deferred>

---

*Phase: 04-product-enhancements*
*Context gathered: 2026-03-24*
