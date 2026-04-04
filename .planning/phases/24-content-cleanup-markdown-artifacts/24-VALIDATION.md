---
phase: 24
slug: content-cleanup-markdown-artifacts
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-04-04
---

# Phase 24 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest (unit tests) + tsx scripts (integration) |
| **Config file** | vitest.config.ts (project-level) |
| **Quick run command** | `pnpm exec vitest run scripts/cleanup-markdown-artifacts.test.ts` |
| **Full suite command** | `pnpm exec vitest run scripts/cleanup-markdown-artifacts.test.ts && pnpm exec dotenvx run -- tsx scripts/cleanup-markdown-artifacts.ts` |
| **Estimated runtime** | ~15 seconds (tests ~2s, dry-run ~10s) |

---

## Sampling Rate

- **After every task commit:** Run Vitest to verify stripMarkdown tests pass
- **After plan completion:** Run dry-run script to confirm zero errors and correct output log
- **Before `/gsd:verify-work`:** Dry-run must produce `scripts/output/markdown-cleanup-log.json` with correct before/after pairs
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 24-01-T1 | 01 | 1 | CONTENT-CLEANUP | unit | `pnpm exec vitest run scripts/cleanup-markdown-artifacts.test.ts` | Created in task | pending |
| 24-01-T2 | 01 | 1 | CONTENT-CLEANUP | integration | `pnpm exec dotenvx run -- tsx scripts/cleanup-markdown-artifacts.ts` | Extended in task | pending |

*Status: pending / green / red / flaky*

---

## Wave 0 Requirements

None -- both the script and test file are created within Task 1 of Plan 01. No pre-existing test infrastructure needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Before/after text readability | CONTENT-CLEANUP | Subjective quality check | Review `scripts/output/markdown-cleanup-log.json` for 5 sample documents -- verify cleaned text reads naturally |

---

## Validation Sign-Off

- [x] All tasks have automated verify commands
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none needed)
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
