---
phase: 22
slug: real-social-proof
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-04
---

# Phase 22 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Playwright v1.58.2 (E2E) + TypeScript type checking |
| **Config file** | `playwright.config.ts` + `tsconfig.json` |
| **Quick run command** | `pnpm exec tsc --noEmit` |
| **Full suite command** | `pnpm build` |
| **Estimated runtime** | ~30 seconds (tsc), ~90 seconds (build) |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec tsc --noEmit`
- **After every plan wave:** Run `pnpm build`
- **Before `/gsd:verify-work`:** Full build must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 22-01-01 | 01 | 1 | Schema | type-check | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |
| 22-01-02 | 01 | 1 | Query | type-check | `pnpm typegen && pnpm exec tsc --noEmit` | ✅ | ⬜ pending |
| 22-01-03 | 01 | 1 | Component | build | `pnpm build` | ✅ | ⬜ pending |
| 22-01-04 | 01 | 1 | i18n | build | `pnpm build` | ✅ | ⬜ pending |
| 22-01-05 | 01 | 1 | Studio | manual | Verify in Sanity Studio | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements. No new test framework or fixtures needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Sanity Studio shows externalReview type | Schema | Studio UI not testable in CI | Navigate to /studio, verify "External Reviews" appears in sidebar |
| Platform badges render correctly | Display | Visual check | View homepage, verify TripAdvisor/Google logos appear on review cards |
| Aggregate score displays in header | Display | Visual check | View homepage testimonials section, verify aggregate score line |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
