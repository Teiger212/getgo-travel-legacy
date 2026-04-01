# Phase 11: Page Polish: Tours - Context

**Gathered:** 2026-04-01
**Status:** Ready for planning

<domain>
## Phase Boundary

Polish the tour listing (`/tours`) and detail (`/tours/[slug]`) pages for scannability, detail page flow, and conversion confidence. Add image gallery to tour detail pages (reusing existing ImageGallery component). No new features beyond gallery addition — this is a quality pass.

**Phase 10 already delivered (on this branch):** Results count above tour grid (D-06), ProductCard unchanged, ListingPageLayout/FilterBar/StaggerGrid untouched. Phase 11 builds on top of Phase 10.

</domain>

<decisions>
## Implementation Decisions

### Image Gallery for Tours
- **D-01:** Move `ImageGallery` from `src/components/cruise/image-gallery.tsx` to `src/components/shared/image-gallery.tsx`. Update cruise detail import. Zero logic changes to the component.
- **D-02:** Wire ImageGallery into tour detail page. Tour hero image becomes the first gallery image. Gallery data already fetched by `TOUR_BY_SLUG_QUERY` (includes `gallery[]` with LQIP). Same grid layout + lightbox with swipe/cross-fade as cruises.
- **D-03:** If tour has no gallery images (only mainImage), render the current single hero image layout as fallback — don't show an empty gallery grid.

### Detail Page Flow
- **D-04:** Claude's discretion — audit and polish section ordering, spacing, highlight presentation, itinerary accordion, description/fullDescription hierarchy. Apply Phase 10 patterns (consistent `mt-X gap-X`, semantic spacing tiers from Phase 9.5).

### InquirySidebar & CTA
- **D-05:** Keep InquirySidebar as-is (not BookingStub). Tours don't need date picker or guest counter — simpler price + CTA + footnote is correct.
- **D-06:** Claude's discretion on typography/spacing parity with BookingStub (e.g., consistent `text-sm` for labels if applicable). Don't add features.

### Filter & Region UX
- **D-07:** Reorder tour filter sections to match Phase 10's cruises pattern: **price first**, then duration, region, bestFor. Currently tours have region first.
- **D-08:** No new filter types or quick-filter chips. Keep existing sidebar + mobile sheet pattern.

### Grid Scannability
- **D-09:** Claude's discretion — audit card differentiation for tours. Tours have more diversity (day trips vs multi-week, multiple regions) so metadata in ProductCard matters more. Polish within existing ProductCard contract.

### Shared Component Consistency
- **D-10:** Same constraint as Phase 10 — no modifications to ListingPageLayout, FilterBar, ProductCard, or other shared components beyond the ImageGallery move.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase 10 Context (cruises polish — same patterns apply)
- `.planning/phases/10-page-polish-cruises/10-CONTEXT.md` — Cross-page decisions that constrain tours
- `.planning/phases/10-page-polish-cruises/10-UI-SPEC.md` — UI design contract (typography, spacing, color rules)

### Design System
- `docs/DESIGN.md` — Brand personality, aesthetic direction, anti-AI-slop checklist
- `src/app/globals.css` — OKLch color tokens, Tailwind CSS 4 theme

### Component to Move
- `src/components/cruise/image-gallery.tsx` — ImageGallery component (move to shared/)
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — Current ImageGallery consumer (update import)

### Tour-Specific Components
- `src/components/tour/tour-grid.tsx` — Tour listing grid with inline TourFilters
- `src/app/[locale]/(site)/tours/[slug]/page.tsx` — Tour detail page (wire gallery, polish sections)
- `src/app/[locale]/(site)/tours/actions.ts` — Server action for fetching tours

### Shared Components (do NOT modify)
- `src/components/shared/listing-page-layout.tsx` — Shared listing wrapper
- `src/components/shared/product-card.tsx` — Shared product card
- `src/components/shared/filter-bar.tsx` — Shared filter bar
- `src/components/shared/inquiry-sidebar.tsx` — Tour detail sidebar (keep, don't replace)

### Prior Phase Context
- `.planning/phases/09.5-cross-page-design-consistency/09.5-CONTEXT.md` — Spacing tiers, section backgrounds, typography standards

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ImageGallery` — fully generic, takes `images: { url, alt, lqip? }[]` and `labels` object. Has swipe gestures, cross-fade, keyboard nav, reduced-motion support. Just needs to move from cruise/ to shared/.
- `InquirySidebar` — simpler than BookingStub. Price + CTA + footnote. Keep as-is.
- Tour schema already has `gallery[]` field, GROQ query already fetches it with LQIP metadata.
- Results count already in TourGridInner (from Phase 10 D-06).
- BestForBadge, InclusionsExclusions already wired into tour detail.

### Established Patterns
- Tour detail uses `InquirySidebar` (not `BookingStub`) — different sidebar component
- Tour listing has inline `TourFilters` (not extracted to separate file like cruises)
- Tour detail has single hero image (21:9 aspect) — no gallery yet
- Tour filter sections: region → duration → price → bestFor (needs reorder to match cruises)

### Integration Points
- Move ImageGallery → update cruise import → wire into tour detail
- Tour detail gallery: build `galleryImages` array from `tour.mainImage` + `tour.gallery` (same pattern as cruise detail)
- Filter reorder: change section array order in TourFilters (same as Phase 10 Task 3 for cruises)

</code_context>

<specifics>
## Specific Ideas

- User specifically requested tours get a gallery — this is the main new addition beyond polish
- Tour schema already supports gallery field and GROQ fetches it — this is a wiring task, not a schema change
- ImageGallery move to shared/ is a clean refactor — component is already generic
- Filter reorder matches Phase 10 cruises pattern for cross-page consistency

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 11-page-polish-tours*
*Context gathered: 2026-04-01*
