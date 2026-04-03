# Phase 20: E2E Test Coverage - Context

**Gathered:** 2026-04-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Expand the Playwright E2E test suite with comprehensive functional coverage across all pages and key user flows, plus visual regression baselines on stable pages. Prevent regressions as future feature work reshapes the site.

</domain>

<decisions>
## Implementation Decisions

### Test Scope & Priority
- **D-01:** Functional-first with risk-ordered triage. Priority order:
  1. Contact pre-filled params + i18n disabled locales (zero Sanity dependency, high user-facing value)
  2. Explore URL state + booking stub interactions (state machine logic worth locking down)
  3. Cruise/tour detail page expansions (data-conditional, already smoke-covered)
- **D-02:** Add Playwright `toHaveScreenshot()` visual baselines on stable pages alongside functional tests

### Visual Regression
- **D-03:** Playwright built-in snapshots on stable pages only: 404, contact, about, explore (minimal Sanity data dependency, low churn)
- **D-04:** Desktop viewport only for screenshots (no mobile screenshots — keeps snapshot count manageable)
- **D-05:** Set `prefers-reduced-motion: reduce` in test context for screenshots. Existing FadeIn/StaggerChildren/GSAP hero already respect this. Produces stable, deterministic screenshots.
- **D-06:** Snapshot files committed to git. Accept minor repo size growth as tradeoff for CI-enforced visual regression detection.

### Mobile Viewport Testing
- **D-07:** No separate Mobile Chrome Playwright project. Continue using per-test `page.setViewportSize({ width: 375, height: 812 })` for mobile-specific assertions (existing pattern in navigation.spec.ts).
- **D-08:** Add mobile viewport tests for: StickyMobileCTA visibility, filter sheet interactions, RegionCarousel, mobile nav drawer, responsive hero layout.

### CI Performance
- **D-09:** Keep existing 2-worker config. Re-enable E2E in CI with current setup.
- **D-10:** Defer sharding/parallelization to Phase 21 (CI/CD improvement) once full test count and mobile scope are known.

### Claude's Discretion
- Test file organization (per-page vs per-feature grouping) — follow existing pattern
- Specific assertion strategies for each component
- Data guards for Sanity-dependent tests (follow existing smoke.spec.ts pattern)
- Snapshot threshold/maxDiffPixels configuration

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Test Infrastructure
- `playwright.config.ts` — Current Playwright config (Desktop Chrome, 2 workers, 30s timeout)
- `e2e/*.spec.ts` — 9 existing spec files (1045 lines total) establishing test patterns
- `.github/workflows/` — CI pipeline config (E2E currently disabled)

### Key Pages to Test
- `src/app/[locale]/(site)/page.tsx` — Homepage with hero animation
- `src/app/[locale]/(site)/cruises/page.tsx` — Cruise listing with filters
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — Cruise detail with BookingStub
- `src/app/[locale]/(site)/tours/page.tsx` — Tours with pagination
- `src/app/[locale]/(site)/tours/[slug]/page.tsx` — Tour detail with gallery
- `src/app/[locale]/(site)/explore/page.tsx` — Interactive map with URL state
- `src/app/[locale]/(site)/contact/page.tsx` — Contact form with pre-fill params
- `src/app/[locale]/(site)/about/page.tsx` — About page
- `src/app/[locale]/(site)/blog/page.tsx` — Blog listing

### Components Under Test
- `src/components/cruise/booking-stub.tsx` — Date picker, guest counter, cabin selector
- `src/components/shared/sticky-mobile-cta.tsx` — Mobile-only sticky CTA
- `src/components/explore/region-carousel.tsx` — Mobile-only carousel
- `src/components/explore/vietnam-map.tsx` — Interactive map with URL state
- `src/components/layout/header.tsx` — Navigation with mobile drawer
- `src/components/animations/fade-in.tsx` — FadeIn with reduced-motion support

### Design & Standards
- `docs/DESIGN.md` — Design principles, motion guidelines, reduced-motion requirements
- `CLAUDE.md` — Project conventions, i18n patterns, Sanity patterns

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- 9 existing E2E spec files with established patterns (data guards, error collection, page.goto patterns)
- `smoke.spec.ts` — Pattern for data-conditional tests (checks element exists before asserting content)
- `navigation.spec.ts` — Pattern for mobile viewport tests via `setViewportSize`
- `cruise-filters.spec.ts` / `tour-grid.spec.ts` — Pattern for filter interaction testing

### Established Patterns
- All tests use `@playwright/test` with `test.describe` blocks
- Error collection: `pageErrors` array in beforeEach/afterEach for zero console errors assertion
- Data-conditional guards: check for element presence before asserting content (Sanity data may vary)
- No test fixtures or page object models — direct page interactions

### Integration Points
- `playwright.config.ts` — Add `prefers-reduced-motion` to `use.contextOptions.reducedMotion`
- CI workflow — Re-enable E2E job, no config changes needed
- Snapshot directory — `e2e/__snapshots__/` (Playwright default)

</code_context>

<specifics>
## Specific Ideas

- Use `reducedMotion: "reduce"` in Playwright config's `use` block (global, applies to all tests)
- Stable pages for screenshots: 404, /contact, /about, /explore — all render meaningful content without Sanity cruise/tour data
- Contact pre-fill test: navigate from BookingStub "Request to Book" and verify URL params populate form fields
- i18n test: verify ko/zh/ja NOT present in language switcher dropdown (Phase 19 disabled them)

</specifics>

<deferred>
## Deferred Ideas

- Mobile Chrome Playwright project (systematic mobile coverage) — consider in Phase 21 if CI budget allows
- Screenshot baselines for Sanity-dependent pages — after content stabilizes or seed data is available
- Playwright sharding / CI parallelization — Phase 21 scope
- Visual regression for mobile viewports — Phase 21 scope

</deferred>

---

*Phase: 20-e2e-test-coverage*
*Context gathered: 2026-04-03*
