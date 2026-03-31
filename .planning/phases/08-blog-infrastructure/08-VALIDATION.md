---
phase: 8
slug: blog-infrastructure
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-31
---

# Phase 8 — Validation Strategy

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
| 08-01-01 | 01 | 1 | INFR-01 | smoke | `pnpm exec playwright test e2e/smoke.spec.ts -g "blog"` | ✅ | ⬜ pending |
| 08-02-00 | 02 | 2 | INFR-01 | E2E | `pnpm exec playwright test e2e/blog-filters.spec.ts --list` | ❌ W0 | ⬜ pending |
| 08-02-01 | 02 | 2 | INFR-01 | E2E | `pnpm exec playwright test e2e/blog-filters.spec.ts -g "category"` | ❌ W0 | ⬜ pending |
| 08-02-02 | 02 | 2 | INFR-01 | E2E | `pnpm exec playwright test e2e/blog-filters.spec.ts -g "region"` | ❌ W0 | ⬜ pending |
| 08-02-03 | 02 | 2 | INFR-01 | E2E | `pnpm exec playwright test e2e/blog-filters.spec.ts -g "reading time"` | ❌ W0 | ⬜ pending |
| 08-03-01 | 03 | 2 | INFR-01 | E2E | `pnpm exec playwright test e2e/seo.spec.ts -g "BlogPosting"` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `e2e/blog-filters.spec.ts` — stubs for category pill filtering, region pre-select from URL, reading time display, empty state (created in Plan 02, Task 0)
- [ ] Re-enable skipped test in `e2e/smoke.spec.ts` — "blog post page loads via navigation" (Plan 01, Task 3)

*Existing infrastructure covers test framework — only new spec files needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Editorial card aesthetic matches DESIGN.md | D-06 | Visual quality subjective | Compare cards against Intrepid Travel / G Adventures reference |
| Seed data looks realistic | D-02 | Content quality | Review generated posts for variety and realism |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
