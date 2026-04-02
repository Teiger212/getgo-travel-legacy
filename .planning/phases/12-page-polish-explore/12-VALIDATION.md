---
phase: 12
slug: page-polish-explore
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-02
---

# Phase 12 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Playwright 1.58.2 |
| **Config file** | `playwright.config.ts` |
| **Quick run command** | `pnpm exec playwright test e2e/smoke.spec.ts --project="Desktop Chrome"` |
| **Full suite command** | `pnpm exec playwright test` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec playwright test e2e/smoke.spec.ts --project="Desktop Chrome"`
- **After every plan wave:** Run `pnpm exec playwright test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 12-01-01 | 01 | 1 | polish | smoke | `pnpm exec playwright test e2e/smoke.spec.ts --project="Desktop Chrome"` | ✅ | ⬜ pending |
| 12-01-02 | 01 | 1 | polish | smoke | `pnpm exec playwright test e2e/smoke.spec.ts --project="Desktop Chrome"` | ✅ | ⬜ pending |
| 12-02-01 | 02 | 1 | polish | smoke | `pnpm exec playwright test e2e/smoke.spec.ts --project="Desktop Chrome"` | ✅ | ⬜ pending |
| 12-02-02 | 02 | 1 | polish | smoke | `pnpm exec playwright test e2e/smoke.spec.ts --project="Desktop Chrome"` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. No new test files needed for a polish pass.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Tooltip renders near province centroid | D-02 | Hover state visual positioning | Hover provinces in detail view; tooltip should appear near the hovered province, not fixed at map top |
| Region card scale on highlight | D-03 | Visual hover state | Hover province; corresponding region card should scale(1.03) |
| Tinted band color reads well | D-07/D-09 | Visual judgment | Verify warm-sand/20 band creates clear section separation between white map and emerald CTA |
| Tours grid distinct from cruises | D-08 | Visual layout comparison | Tours section should have visibly different column count than cruises 3-col grid |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
