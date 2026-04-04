---
phase: 20
reviewers: [codex]
reviewed_at: 2026-04-03T21:55:00Z
plans_reviewed: [20-01-PLAN.md, 20-02-PLAN.md]
---

# Cross-AI Plan Review — Phase 20

## Codex Review

### Plan 01: Config + i18n + BookingStub

**Summary:** Plan 01 is well-prioritized and aligned with the phase decisions: it tackles i18n and contact pre-fill first, then booking stub behavior, which matches the stated risk ordering. The scope is reasonable for a first wave. The main weakness is that a few high-risk behaviors are underspecified, especially around navigation assertions, locale persistence, and resilience when Sanity-backed cruise data is absent or partial.

**Strengths:**
- Follows the project's risk order from D-01 by covering i18n and contact pre-fill first
- Keeps scope bounded to 3 files and two related feature areas
- Uses existing repo patterns instead of introducing page objects or abstractions prematurely
- Captures both UI behavior and URL/data flow for booking stub to contact form
- Recognizes data variability with Sanity-dependent guards
- Config change for reducedMotion and screenshot defaults is the right foundation

**Concerns:**
- `HIGH`: "Disabled locale URLs still work" may conflict with product intent. Expected behavior for disabled locale routes needs to be explicit.
- `HIGH`: Booking stub tests focus on happy-path param forwarding but don't explicitly assert URL encoding for product names/cabin slugs or verify hydrated form field values after navigation.
- `MEDIUM`: Guest counter tests don't cover lower-bound behavior (decrement below 1).
- `MEDIUM`: Cabin selection doesn't cover default selection behavior or empty cabin state.
- `MEDIUM`: i18n coverage doesn't mention whether locale switching preserves route context, query params, or current page path.
- `LOW`: Config update adds screenshot defaults before visual tests exist (minor coupling).

**Suggestions:**
- Define expected behavior for disabled locale routes before implementation
- Add locale switching test from a non-home route to verify path preservation
- Add booking stub assertions for default guest count, lower-bound decrement, and contact form field visibility after navigation
- Use parsed query assertions instead of string-fragment checks for URL verification
- Wait on rendered field values rather than relying on immediate DOM state after react-hook-form navigation

**Risk Assessment:** MEDIUM

---

### Plan 02: Mobile + Visual Regression

**Summary:** Plan 02 covers the right remaining surface area: mobile-only interactions and stable-page visual baselines. The main risk is flakiness: mobile sticky CTA behavior, filter sheets, nav drawers, and image-heavy visual snapshots are all sensitive to timing, layout shifts, and content variability.

**Strengths:**
- Correctly uses per-test mobile viewport instead of separate mobile project
- Mobile test targets are high-value and map well to D-08
- Visual scope is disciplined and limited to stable pages from D-03
- Contact iframe masking is a good reliability measure
- About-page threshold adjustment acknowledges known instability
- Dependency on Plan 01 is sensible

**Concerns:**
- `HIGH`: Sticky CTA tests based on IntersectionObserver can be flaky without explicit scroll position control and post-scroll settling
- `HIGH`: "Hero stacked layout on mobile" is underspecified — should target structure/visibility/ordering rather than CSS minutiae
- `MEDIUM`: Cruise filter sheet on mobile depends on data presence and async rendering — no handling for empty states or delayed hydration
- `MEDIUM`: Mobile nav drawer tests can be unstable with animations, focus traps, or scroll locking
- `MEDIUM`: Visual regression on explore may be unstable if map loads dynamically — may need more masking
- `MEDIUM`: No snapshot update discipline defined — can create noisy git churn
- `LOW`: "CTA hidden on desktop" is slightly misplaced in mobile.spec.ts

**Suggestions:**
- Use deterministic scroll steps and assert both pre-scroll hidden and post-scroll visible states
- For hero mobile layout, prefer structural assertions (elements visible, CTA actionable, no overflow)
- For filter sheet and nav drawer, assert accessible open/close state (aria-expanded, dialog visibility)
- Add guard or expectation for empty cruise states
- Stabilize pages before snapshotting (wait for images/fonts, mask unstable elements)
- Document snapshot update rules: only update baselines after intentional UI changes

**Risk Assessment:** MEDIUM-HIGH

---

## Cross-Plan Observations

### Gaps across both plans
- Cross-page coverage from phase brief not fully represented: header nav, footer links, breadcrumbs, blog article navigation, tours pagination/detail, explore back-button/URL-state
- Plans don't explicitly mention pageErrors assertions despite being an existing repo pattern
- No explicit handling for test data volatility beyond conditional guards
- CI impact not addressed (visual + mobile tests may increase runtime)

### Overall recommendation
Good implementation plans, but they read more like execution outlines than fully locked test contracts. Before implementation, tighten expected outcomes for ambiguous product behavior and define flake controls for mobile/visual tests.

---

## Consensus Summary

*(Single reviewer — no cross-reviewer consensus possible. Key themes below.)*

### Top Concerns
1. **Flakiness risk (MEDIUM-HIGH):** Mobile and visual tests target inherently unstable surfaces — need explicit stabilization tactics
2. **Underspecified behaviors (HIGH):** Disabled locale routes, booking param forwarding, and lower-bound guest counter need explicit expected outcomes
3. **Coverage gaps:** Several phase coverage targets not addressed in either plan (hero, tours detail, cross-page navigation)

### Actionable Items for Replanning
- Tighten booking stub assertions: URL encoding, default values, lower bounds, hydrated field verification
- Define disabled locale route behavior explicitly in test
- Add scroll settling for StickyMobileCTA
- Document snapshot update discipline
- Consider coverage for tours detail and cross-page flows (or explicitly defer)
