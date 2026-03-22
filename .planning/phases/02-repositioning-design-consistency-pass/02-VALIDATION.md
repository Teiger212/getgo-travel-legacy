---
phase: 2
slug: repositioning-design-consistency-pass
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-23
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.x + @playwright/test 1.58 |
| **Config file** | `vitest.config.ts` / `playwright.config.ts` |
| **Quick run command** | `pnpm exec vitest run --reporter=verbose` |
| **Full suite command** | `pnpm exec vitest run && pnpm exec playwright test` |
| **Estimated runtime** | ~30 seconds (unit) + ~60 seconds (E2E) |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec vitest run --reporter=verbose`
- **After every plan wave:** Run `pnpm exec vitest run && pnpm exec playwright test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 90 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | REPO-01 | unit | `pnpm exec vitest run src/lib/__tests__/structured-data.test.ts` | ✅ | ⬜ pending |
| 02-01-02 | 01 | 1 | REPO-01 | build | `pnpm build` | ✅ | ⬜ pending |
| 02-01-03 | 01 | 1 | REPO-02 | manual | grep for "Vietnam travel" in CLAUDE.md/DESIGN.md | N/A | ⬜ pending |
| 02-02-01 | 02 | 2 | DSGN-01 | build | `pnpm build` | ✅ | ⬜ pending |
| 02-02-02 | 02 | 2 | DSGN-02 | build | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |
| 02-03-01 | 03 | 2 | DSGN-03 | E2E | `pnpm exec playwright test` | ✅ | ⬜ pending |
| 02-04-01 | 04 | 1 | DSGN-04 | build | `pnpm build` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements. Vitest and Playwright already configured from Phase 1.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Visual spacing consistency | DSGN-01 | Subjective visual assessment | Review all pages at desktop + mobile viewports |
| 44px touch targets | DSGN-03 | Requires viewport measurement | Inspect interactive elements at 375px viewport |
| Logo visibility in both header states | DSGN-04 | Visual verification | Scroll homepage to verify transparent→solid transition |
| Editorial aesthetic consistency | DSGN-06 | Subjective design assessment | Compare against DESIGN.md anti-references |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 90s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
