---
phase: 20
slug: e2e-test-coverage
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-03
---

# Phase 20 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | @playwright/test 1.58.2 |
| **Config file** | `playwright.config.ts` (exists) |
| **Quick run command** | `pnpm exec playwright test e2e/{spec}.spec.ts` |
| **Full suite command** | `pnpm exec playwright test` |
| **Estimated runtime** | ~60 seconds (full suite with new tests) |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec playwright test e2e/{new-file}.spec.ts` (file under test)
- **After every plan wave:** Run `pnpm exec playwright test` (full suite)
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Coverage Target | Test Type | File | Automated Command | Status |
|---|---|---|---|---|
| Playwright config update | infra | `playwright.config.ts` | `pnpm exec playwright test e2e/smoke.spec.ts` | pending |
| i18n disabled locales | functional | `e2e/i18n.spec.ts` | `pnpm exec playwright test e2e/i18n.spec.ts` | pending |
| Contact pre-fill params | functional | `e2e/booking-stub.spec.ts` | `pnpm exec playwright test e2e/booking-stub.spec.ts` | pending |
| BookingStub interactions | functional | `e2e/booking-stub.spec.ts` | `pnpm exec playwright test e2e/booking-stub.spec.ts` | pending |
| StickyMobileCTA + mobile | functional | `e2e/mobile.spec.ts` | `pnpm exec playwright test e2e/mobile.spec.ts` | pending |
| Visual baselines (4 pages) | visual | `e2e/visual.spec.ts` | `pnpm exec playwright test e2e/visual.spec.ts` | pending |

*Status: pending / green / red / flaky*

---

## Wave 0 Requirements

- [ ] `playwright.config.ts` — add `reducedMotion: "reduce"` + `expect.toHaveScreenshot` defaults
- [ ] `e2e/i18n.spec.ts` — stub for locale switching + disabled locale assertions
- [ ] `e2e/booking-stub.spec.ts` — stub for BookingStub + contact pre-fill tests
- [ ] `e2e/mobile.spec.ts` — stub for mobile-specific component tests
- [ ] `e2e/visual.spec.ts` — stub for 4 stable page screenshot baselines
