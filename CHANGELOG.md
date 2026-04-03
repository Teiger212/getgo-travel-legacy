# Changelog

All notable changes to GetGo Travel will be documented in this file.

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
