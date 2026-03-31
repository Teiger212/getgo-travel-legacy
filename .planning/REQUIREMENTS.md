# Requirements: GetGo Travel

**Defined:** 2026-03-22
**Core Value:** Travelers can discover, compare, and confidently choose the right Vietnam travel experience without fear of scams or quality mismatch.

## v1 Requirements

Requirements for launch-ready release. Each maps to roadmap phases.

### Code Quality

- [ ] **QUAL-01**: All 11 functional bugs fixed — locale-stripping imports, relative OG URLs, silent fallback data, revalidation webhook gaps, CSP vulnerability + missing frame-src, GROQ injection in server action, hardcoded en-US dates, not-found.tsx conventions, blog slugs query, nested main elements
- [ ] **QUAL-02**: Architecture cleaned — Product abstraction (BaseProduct discriminated union) for cruise/tour extensibility, sanity-typegen for auto-generated types, no page >400 lines, shared filter bar, single BASE_URL, React.cache() dedup, standardized GROQ fallback, consolidated region data, complete sitemap
- [ ] **QUAL-03**: Convention alignment — all English strings extracted to i18n, next/image in portable-text, Suspense skeletons, lazy-loaded Framer Motion, dead links removed, shared generateMetadata builder, Biome clean

### Content

- [x] **CONT-01**: New tours/destinations ingested from external source into Sanity CMS, rendering correctly across all pages and locales

### Repositioning

- [x] **REPO-01**: Site copy, structured data (JSON-LD), Open Graph tags, and hreflang updated from "Ha Long Bay cruise agency" to "Vietnam travel agency" across all 5 locales (en, vi, zh, ko, ja)
- [x] **REPO-02**: CLAUDE.md and DESIGN.md updated to reflect broader Vietnam travel positioning

### Explore

- [x] **EXPL-01**: Interactive Vietnam map with region drill-down is complete and functional
- [x] **EXPL-02**: Clicking a region shows filtered tours AND cruises available in that area
- [ ] **EXPL-03**: Explore page is accessible — keyboard-navigable, ARIA labels, prefers-reduced-motion fallback (WCAG 2.1 AA)

### Products

- [x] **PROD-01**: Cruise detail pages include inclusions/exclusions section (parity with tour detail pages)
- [x] **PROD-02**: Product cards display "Best for" traveler type tags (Sanity field + rendered badge)
- [x] **PROD-03**: Cruise booking stub UI (date picker, guest count, cabin type selector) implemented as placeholder — no backend wiring; booking flow is v2 (BOOK-01). Cruise CMS content completeness audited: all cruises have photos, cabin photos, and descriptions in Sanity.

### Design & UX

- [x] **DSGN-01**: Consistent spacing, visual hierarchy, and layout flow across all pages
- [x] **DSGN-02**: Component quality (cards, buttons, forms) refined to launch-grade polish
- [x] **DSGN-03**: Mobile experience polished — responsive layouts, 44px touch targets, proper breakpoint behavior
- [x] **DSGN-04**: Site logo added to header/navigation
- [x] **DSGN-05**: Remotion-powered hero video/animation on homepage showcasing Vietnam
- [x] **DSGN-06**: Overall look and feel is cohesive and reflects editorial + organic aesthetic from DESIGN.md

### Infrastructure

- [ ] **INFR-01**: blogPost Sanity schema migrated from per-locale docs to parent+child translation pattern
- [x] **INFR-02**: Testing foundation in place — Vitest + Testing Library covering critical paths (Sanity fetch, i18n routing, utilities, key components)
- [x] **INFR-03**: CI/CD pipeline via GitHub Actions — lint (Biome), typecheck (tsc), test (Vitest), build (next build)
- [x] **INFR-04**: Locale-aware 404 page within [locale] segment respects current locale context

### Blog

- [ ] **BLOG-01**: Blog detail page renders without static-to-dynamic runtime error (with or without posts in Sanity)
- [ ] **BLOG-02**: Blog listing page shows category filter pills that correctly filter posts (5 categories: Destinations, Travel Tips, Food & Culture, Cruise Guides, Itineraries)
- [ ] **BLOG-03**: Blog listing page shows region filter pills; explore map links to `/blog?region=X` pre-select the region
- [ ] **BLOG-04**: Each blog post displays estimated reading time
- [ ] **BLOG-05**: Blog detail page has valid `BlogPosting` JSON-LD structured data
- [ ] **BLOG-06**: All listing pages show user-friendly empty state when Sanity returns 0 results

## v2 Requirements

Deferred to next milestone. Blocked on business decisions (payments, accounting, pricing model).

### Booking & Conversion

- **BOOK-01**: Booking/conversion flow — model TBD (inquiry form, external booking, or on-site)
- **BOOK-02**: Contact form wired to email delivery via server action
- **BOOK-03**: Inquiry CTA on cruise/tour detail pages pre-fills product context
- **BOOK-04**: WhatsApp deep-link button (floating on mobile + inline CTAs)
- **BOOK-05**: Privacy policy page (required before forms go live, GDPR)

### CRM Integration

- **CRM-01**: Contact form submissions pushed to Zoho CRM as leads
- **CRM-02**: Inquiry/booking submissions pushed to Zoho CRM with product context

### Products (Expansion)

- **PKG-01**: Packages product type — Sanity schema (parent+child), listing page, detail page
- **PKG-02**: Packages integrated into explore map region filtering

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Dark mode | Photography-heavy content loses aspirational quality on dark backgrounds |
| User accounts / login | No user-facing authentication needed — adds complexity without value |
| On-site payment processing | PCI compliance, Vietnamese banking regulation, fraud risk — too complex for current stage |
| Live chat widget | JS weight, staffing burden; WhatsApp is more personal and already on travelers' phones |
| Fake urgency / countdown timers | Exactly what DESIGN.md anti-references describe; destroys trust with Western audience |
| Aggregator-style price comparison | Commoditizes the agency; value is curation, not breadth |
| Multi-language AI chat | LLM costs, hallucination risk on booking details, brand control issues |
| Mobile app | Web-first, responsive design covers mobile use case |
| Video hosting | Embed YouTube/Vimeo instead; hosting costs not justified |
| Multi-currency pricing | Show USD, handle currency in booking conversation |
| Cruise comparison side-by-side | High complexity, validate demand first |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Plan | Status |
|-------------|-------|------|--------|
| QUAL-01 | 0 — Code Quality Sweep | 0.1 | Pending |
| QUAL-02 | 0 — Code Quality Sweep | 0.2 | Pending |
| QUAL-03 | 0 — Code Quality Sweep | 0.3 | Pending |
| INFR-02 | 1 — CI/CD + Infrastructure | 1.2 | Pending |
| INFR-03 | 1 — CI/CD + Infrastructure | 1.1 | Pending |
| INFR-04 | 1 — CI/CD + Infrastructure | 1.3 | Pending |
| REPO-01 | 2 — Repositioning + Design | 2.1 | Complete |
| REPO-02 | 2 — Repositioning + Design | 2.1 | Complete |
| DSGN-01 | 2 — Repositioning + Design | 2.2 | Pending |
| DSGN-02 | 2 — Repositioning + Design | 2.2 | Pending |
| DSGN-03 | 2 — Repositioning + Design | 2.3 | Pending |
| DSGN-04 | 2 — Repositioning + Design | 2.4 | Pending |
| DSGN-06 | 2 — Repositioning + Design | 2.2 | Pending |
| EXPL-01 | 3 — Explore / Interactive Map | 3.1 | In Progress |
| EXPL-02 | 3 — Explore / Interactive Map | 3.2 | In Progress |
| EXPL-03 | 3 — Explore / Interactive Map | 3.3 | In Progress |
| PROD-01 | 4 — Product Enhancements | 4.1 | Pending |
| PROD-02 | 4 — Product Enhancements | 4.2 | Pending |
| PROD-03 | 4 — Product Enhancements | 4.3 | Pending |
| CONT-01 | 5 — Content Sourcing | 5.1 | Pending |
| INFR-01 | 6 — Blog Schema Migration | 6.1 | Pending |
| DSGN-05 | 7 — Homepage Hero + Visual Polish | 7.1 | Pending |
| BLOG-01 | 8 — Blog Infrastructure | 08-01 | Pending |
| BLOG-02 | 8 — Blog Infrastructure | 08-02 | Pending |
| BLOG-03 | 8 — Blog Infrastructure | 08-02 | Pending |
| BLOG-04 | 8 — Blog Infrastructure | 08-02 | Pending |
| BLOG-05 | 8 — Blog Infrastructure | 08-03 | Pending |
| BLOG-06 | 8 — Blog Infrastructure | 08-01, 08-02 | Pending |

**Coverage:**
- v1 requirements: 27 total
- Mapped to phases: 27
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-22*
*Last updated: 2026-03-31 — BLOG-01 through BLOG-06 added for Phase 8*
