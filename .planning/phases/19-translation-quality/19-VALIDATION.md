---
phase: 19
slug: translation-quality
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-03
---

# Phase 19 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Playwright + pnpm build (type check + static generation) |
| **Config file** | `playwright.config.ts` |
| **Quick run command** | `pnpm exec tsc --noEmit` |
| **Full suite command** | `pnpm build && pnpm exec playwright test` |
| **Estimated runtime** | ~60 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec tsc --noEmit`
- **After every plan wave:** Run `pnpm build && pnpm exec playwright test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 19-01-01 | 01 | 1 | D-01 | build | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |
| 19-02-01 | 02 | 1 | D-04 | script | `pnpm exec tsx scripts/translate-vi.ts --dry-run` | ❌ W0 | ⬜ pending |
| 19-02-02 | 02 | 1 | D-05 | build | `pnpm build` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `scripts/translate-vi.ts` — Gemini API batch translation script

*Existing infrastructure covers all other phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Vietnamese text reads naturally | D-06, D-07, D-08 | Linguistic quality assessment | Native speaker review of vi.json diff |
| Language switcher shows only en/vi | D-01 | Visual check | Visit site, verify switcher dropdown |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
