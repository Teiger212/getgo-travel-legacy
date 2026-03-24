---
phase: 03
slug: explore-interactive-map-complete
status: draft
nyquist_compliant: false
wave_0_complete: true
created: 2026-03-24
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Playwright 1.58.2 |
| **Config file** | `playwright.config.ts` (root) |
| **Quick run command** | `pnpm exec playwright test e2e/navigation.spec.ts --project=chromium` |
| **Full suite command** | `pnpm exec playwright test` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec playwright test e2e/navigation.spec.ts --project=chromium`
- **After every plan wave:** Run `pnpm exec playwright test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | EXPL-01 | e2e | `pnpm exec playwright test e2e/navigation.spec.ts -g "Explore Map"` | Partial | ⬜ pending |
| 03-01-02 | 01 | 1 | EXPL-01 | e2e | `pnpm exec playwright test e2e/navigation.spec.ts -g "URL updates"` | Partial | ⬜ pending |
| 03-02-01 | 02 | 2 | EXPL-02 | e2e | `pnpm exec playwright test e2e/navigation.spec.ts -g "deep-link"` | Plan 02 Task 2 | ⬜ pending |
| 03-02-02 | 02 | 2 | EXPL-03 | e2e | `pnpm exec playwright test e2e/navigation.spec.ts -g "carousel"` | Plan 02 Task 2 | ⬜ pending |
| 03-02-03 | 02 | 2 | EXPL-03 | manual | N/A | Manual | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

*Note: Wave 0 is not required — Plan 02 Task 2 creates and runs all E2E tests in one step.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Reduced motion: no animations when prefers-reduced-motion | EXPL-03 | Requires emulated media in devtools | 1. Open devtools → Rendering → prefers-reduced-motion: reduce. 2. Navigate to /explore. 3. Verify no AnimatePresence transitions fire. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0: not needed — Plan 02 Task 2 creates and runs tests
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
