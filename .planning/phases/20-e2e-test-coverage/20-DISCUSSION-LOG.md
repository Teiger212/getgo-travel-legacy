# Phase 20: E2E Test Coverage - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-03
**Phase:** 20-e2e-test-coverage
**Areas discussed:** Test scope & priority, Mobile viewport testing, Visual regression, CI performance

---

## Test Scope & Priority

| Option | Description | Selected |
|--------|-------------|----------|
| Functional-first, risk-ordered | Contact pre-fill + i18n first, then explore/booking stub, then detail pages. No visual regression. | |
| Functional + visual baseline | Add Playwright toHaveScreenshot() on stable pages alongside functional tests | ✓ |

**User's choice:** Functional + visual baseline
**Notes:** User wants visual regression in Phase 20 despite recommendation to defer. Accepted as explicit preference.

---

## Mobile Viewport Testing

| Option | Description | Selected |
|--------|-------------|----------|
| Per-test setViewportSize | Keep existing inline pattern. Add viewport overrides for mobile-only components. | ✓ |
| Add Mobile Chrome project | New Playwright project with Pixel 5 device. Doubles CI time. | |

**User's choice:** Per-test setViewportSize (recommended)
**Notes:** None — aligned with recommendation.

---

## Visual Regression

| Option | Description | Selected |
|--------|-------------|----------|
| Skip for Phase 20 | Stay functional-only. Defer to Phase 21. | |
| Playwright snapshots now | Add toHaveScreenshot() on stable pages. | ✓ |

**User's choice:** Playwright snapshots now
**Notes:** Consistent with test scope decision. Follow-up: stable pages only (404, contact, about, explore), desktop viewport only, prefers-reduced-motion for deterministic screenshots.

---

## Visual Regression Follow-up: Snapshot Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Stable pages only | 404, contact, about, explore — minimal Sanity dependency, low churn | ✓ |
| All pages | Every page gets desktop screenshot. Sanity pages need data guards. | |
| Key viewports on stable pages | Stable pages get both desktop + mobile screenshots. | |

**User's choice:** Stable pages only

---

## Visual Regression Follow-up: Animation Handling

| Option | Description | Selected |
|--------|-------------|----------|
| prefers-reduced-motion | Set reduce in test context. Components already respect it. Stable screenshots. | ✓ |
| Wait for animations | Let animations complete, then screenshot. More realistic but flakier. | |

**User's choice:** prefers-reduced-motion (recommended)

---

## CI Performance

| Option | Description | Selected |
|--------|-------------|----------|
| Keep 2 workers, defer to Phase 21 | Re-enable E2E with current config. Phase 21 adds sharding. | ✓ |
| Increase to 4 workers now | Bump workers. Risk: 2-core runners may thrash. | |

**User's choice:** Keep 2 workers, defer to Phase 21 (recommended)
**Notes:** None — aligned with recommendation.

---

## Claude's Discretion

- Test file organization (per-page vs per-feature)
- Specific assertion strategies per component
- Data guards for Sanity-dependent tests
- Snapshot threshold/maxDiffPixels configuration

## Deferred Ideas

- Mobile Chrome Playwright project — Phase 21 if CI budget allows
- Screenshot baselines for Sanity-dependent pages — after content stabilizes
- Playwright sharding / CI parallelization — Phase 21
- Visual regression for mobile viewports — Phase 21
