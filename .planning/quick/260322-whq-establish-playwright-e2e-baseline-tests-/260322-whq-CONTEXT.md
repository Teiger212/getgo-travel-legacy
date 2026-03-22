# Quick Task 260322-whq: Establish Playwright E2E baseline tests - Context

**Gathered:** 2026-03-22
**Status:** Ready for planning

<domain>
## Task Boundary

Establish Playwright E2E baseline tests that define correct website UI/UX behavior. These tests serve as a regression safety net as future phases (redesign, explore map, product enhancements) ship changes.

</domain>

<decisions>
## Implementation Decisions

### Test Scope & Depth
- **Smoke + core flows** (~15-20 tests)
- Every page loads without console errors, key elements visible
- Core interactive flows: language switching, mobile nav, cruise filters, explore map interactions
- Key SEO elements: metadata, structured data presence
- NOT comprehensive coverage of every edge case — behavioral tests grow incrementally per phase

### Data Dependency
- **Live Sanity CDN** — tests hit real CMS data
- Acceptable because user controls the CMS content
- Smoke tests are content-agnostic (check element presence, not specific text)
- If content-specific assertions needed, use loose matchers (element exists, has text, not exact text match)

### Baseline Definition
- **Mix: current state + critical specs**
- Assert current behavior as golden for existing features
- Add spec-based assertions for critical behaviors: i18n routing, SEO metadata, accessible navigation
- Tests define what IS true now + what MUST be true per DESIGN.md

### Claude's Discretion
- Test file organization and naming conventions
- Specific Playwright configuration choices
- Which assertions are smoke vs. behavioral

</decisions>

<specifics>
## Specific Ideas

- Test all 10+ pages load correctly
- Verify language switcher navigates to correct locale URLs
- Verify mobile nav hamburger opens/closes drawer
- Verify cruise filters actually filter the grid
- Verify explore map region interactions
- Check og:image, title, description on key pages
- Check hreflang alternate links present
- Reduced-motion: verify animations respect prefers-reduced-motion

</specifics>

<canonical_refs>
## Canonical References

- `docs/DESIGN.md` — Design principles, accessibility requirements, mobile-first constraints
- `CLAUDE.md` — Tech stack, routing conventions, i18n patterns
- `playwright.config.ts` — Existing Playwright configuration
- `.planning/research/FEATURES.md` — Feature inventory for test coverage mapping

</canonical_refs>
