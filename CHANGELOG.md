# Changelog

All notable changes to GetGo Travel will be documented in this file.

## [0.17.0.0] - 2026-04-15

### Added
- Shortlist "Save for later" button on every product card and detail page for cruises and tours, with keyboard + screen-reader accessibility
- Shortlist header badge and side drawer that let guests review, remove, and email their saved picks
- Email capture inside the drawer with consent checkbox, honeypot, and timing-based spam gating
- Two-email Resend nurture sequence: immediate comparison email with 3 decision-aid tips per product type, plus a 48-hour "still deciding?" follow-up, localized in all 5 languages
- Automatic cancellation of the 48-hour follow-up when guests click a link in the first email, submit the contact form, explicitly unsubscribe, or update their shortlist
- RFC 8058 one-click unsubscribe (GET + POST) with a locale-aware confirmation page, paired with `List-Unsubscribe` headers for Gmail/Yahoo native unsubscribe
- Four new GA4 events — `shortlist_save`, `shortlist_capture`, `shortlist_email_click`, `shortlist_unsubscribe` — plus `lead_source: "shortlist"` attribution on qualified leads that came in via the shortlist flow
- `/api/shortlist/click` redirect with open-redirect protection and UTM preservation so inbox clicks land on the right page with attribution intact

### Changed
- Contact form now auto-cancels any pending shortlist nurture email for the same address on successful send, so nobody gets a follow-up after they've already reached out
- Sheet close button now shows a pointer cursor on hover

### Fixed
- i18n parity walker recurses into arrays so locale parity tests catch missing tip entries in nested message trees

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
