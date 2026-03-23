# Phase 3: Explore / Interactive Map — Context Draft

**Status:** Discussion started, paused by user
**Date:** 2026-03-23

## Codebase Scout Summary

### Existing Assets
- `src/app/[locale]/(site)/explore/page.tsx` (187 lines) — server component, fetches featured cruises/tours, renders map + region cards + featured products
- `src/components/explore/vietnam-map.tsx` (46 lines) — client component, AnimatePresence master/detail toggle
- `src/components/explore/map-detail-view.tsx` (292 lines) — SVG province-level map with region hover, detail panel with region images and links
- `src/components/explore/map-section-picker.tsx` (78 lines) — 3-section picker (north/central/south)
- `src/components/explore/region-cards.tsx` (81 lines) — mobile grid with region images, organized by north/central/south
- `src/components/explore/map-data.ts` (161 lines) — section→province mapping, colors, viewboxes
- `src/data/regions.ts` — 11 tourism regions with IDs, province mappings, hrefs, images
- `src/data/map-manifest.ts` — AI-generated region square images with LQIP
- `@svg-maps/vietnam` — SVG province boundaries

### Existing Patterns
- Tours page already accepts `?region=` URL param for filtering via `tour-grid.tsx`
- Sanity queries support region-based tour filtering (`TOURS_BY_REGION_QUERY`, `TOURS_COUNT_BY_REGION_QUERY`)
- Region hrefs point to `/tours?region=<id>` — no cruise equivalent yet
- Map state is React state only (not URL-driven)

### Key Gaps (from ROADMAP requirements)
1. **URL-driven map state** — `?region=northeast` for shareable links, browser back/forward — currently React state only
2. **Region → cruise deep-linking** — tours work, cruises page doesn't accept `?region=`
3. **Region product counts** — detail panel should show count of tours + cruises per region
4. **SEO** — semantic HTML audit, crawlable `<a>` links, alt text on region images
5. **Accessibility** — keyboard navigation and ARIA labels on SVG map regions
6. **Performance** — lazy-load region images until selected, verify no CLS from map render

## Gray Areas Identified (not yet discussed)

1. **Map region selection UX** — URL structure (section + region vs region only), auto-scroll behavior on selection
2. **Region detail panel content** — live product counts from Sanity, region descriptions, what links to show
3. **Mobile map experience** — card grid sufficient vs interactive map on mobile

## Requirements
- EXPL-01: Interactive Vietnam map with region drill-down is complete and functional
- EXPL-02: Clicking a region shows filtered tours AND cruises available in that area
- EXPL-03: Explore page is accessible — keyboard-navigable, ARIA labels, prefers-reduced-motion fallback

---

*Phase: 03-explore-interactive-map-complete*
*Context draft saved: 2026-03-23 (discussion incomplete)*
