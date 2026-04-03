---
phase: 16
slug: cross-site-design-verification
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-03
---

# Phase 16 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Impeccable skills (audit/critique/normalize) + gstack screenshots |
| **Config file** | none — uses installed Impeccable plugin |
| **Quick run command** | `pnpm exec tsc --noEmit && pnpm build` |
| **Full suite command** | `pnpm exec tsc --noEmit && pnpm build` |
| **Estimated runtime** | ~60 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec tsc --noEmit && pnpm build`
- **After every plan wave:** Run full build
- **Before `/gsd:verify-work`:** Full build must be green + all pages score 8+ on Impeccable audit
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 16-01-01 | 01 | 1 | _(audit)_ | impeccable:audit | `/impeccable:audit` per page | N/A | pending |
| 16-01-02 | 01 | 1 | _(critique)_ | impeccable:critique | `/impeccable:critique` | N/A | pending |
| 16-01-03 | 01 | 1 | _(normalize)_ | impeccable:normalize | `/impeccable:normalize` | N/A | pending |
| 16-02-01 | 02 | 2 | _(fixes)_ | build | `pnpm build` | existing | pending |

*Status: pending · green · red · flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. Impeccable skills are installed. Dev server required for gstack screenshots.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Visual coherence across pages | D-09 (8+ score) | Impeccable audit is semi-automated | Run /impeccable:audit per page, verify all dimensions >= 8 |
| Mobile spot-check | D-07 | Visual rendering | Run gstack mobile screenshots on homepage, contact, cruises |

---

## Validation Sign-Off

- [ ] All tasks have automated verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
