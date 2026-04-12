# Changelog

All notable changes to GetGo Travel will be documented in this file.

## [0.16.1.0] - 2026-04-12

### Added
- Featured hero card on cruise and tour listing pages — one highlighted product shown above the grid when no filters are active
- Loading skeletons for cruises, tours, and blog listing pages that match the actual sidebar + grid layout
- Infinite-reveal grid on catalogue pages — cards load progressively as the user scrolls instead of all at once

### Changed
- CTA button copy updated to active, specific language across all 5 locales ("Compare Ha Long Bay cruises", "Browse Vietnam tours", "Start planning your trip", etc.)
- Footer redesigned with a compact 4-column layout; Resources section renamed to Discover
- Filter key constants extracted to shared modules — single source of truth for both server-side `hasActiveFilters` check and client-side hook

### Fixed
- Featured hero item no longer appeared twice (once in hero position, once in the grid below)
- Footer social icon `key` prop no longer causes React collision when platform name is null
- Contact page made fully static; `useSearchParams` moved to client island to avoid unnecessary dynamic rendering

## [0.16.0.0] - 2026-04-03

### Changed
- Standardized heading weights to font-semibold across all listing and detail pages for consistent typography
- About page story section now uses white background instead of gray tint, matching site-wide design
- Language selector flags are now inline SVGs instead of emoji, rendering correctly on Windows

### Fixed
- Removed unused imports from cruise detail and blog detail pages
- Blog author credential tags now use semantic design token (bg-muted) instead of raw neutral color

### Added
- Inline SVG flag icons for 5 supported languages (GB, VN, CN, KR, JP), cross-platform compatible
- Semantic section wrapper for explore page featured products
- Cabin types tabs now properly linked to heading via aria-labelledby
