---
phase: 10
slug: page-polish-cruises
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-01
---

# Phase 10 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Playwright E2E + TypeScript type checking |
| **Config file** | `playwright.config.ts` |
| **Quick run command** | `pnpm exec tsc --noEmit` |
| **Full suite command** | `pnpm exec playwright test` |
| **Estimated runtime** | ~30 seconds (type check) / ~90 seconds (E2E) |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec tsc --noEmit`
- **After every plan wave:** Run `pnpm exec playwright test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 10-01-01 | 01 | 1 | D-06 results count | E2E | `pnpm exec playwright test cruises` | ❌ W0 | ⬜ pending |
| 10-01-02 | 01 | 1 | D-05 filter polish | type check | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |
| 10-02-01 | 02 | 1 | D-03 gallery polish | E2E | `pnpm exec playwright test cruises` | ❌ W0 | ⬜ pending |
| 10-02-02 | 02 | 1 | D-08 pricing clarity | type check | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- Existing E2E infrastructure covers cruise flows
- New tests for results count visibility and gallery swipe needed during execution
- No framework installation required

*Existing infrastructure covers all phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Gallery swipe on mobile | D-03 | Touch events require real device or emulated mobile | Navigate to cruise detail, resize to mobile, swipe gallery |
| Visual spacing consistency | D-05 | Pixel-level visual check | Compare cruise/tour listing pages side-by-side |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
