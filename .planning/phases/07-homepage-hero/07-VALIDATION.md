---
phase: 7
slug: homepage-hero
status: approved
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-29
---

# Phase 7 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Playwright 1.58.2 (E2E) + TypeScript type checking |
| **Config file** | `playwright.config.ts` / `tsconfig.json` |
| **Quick run command** | `pnpm exec tsc --noEmit` |
| **Full suite command** | `pnpm exec playwright test` |
| **Estimated runtime** | ~30 seconds |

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
| 07-01-01 | 01 | 1 | DSGN-05 | type-check | `pnpm exec tsc --noEmit && pnpm exec biome check --write` | ✅ | ⬜ pending |
| 07-01-02 | 01 | 1 | DSGN-05 | file-check | `ls public/images/hero/*.webp \| wc -l` | ✅ | ⬜ pending |
| 07-01-03 | 01 | 1 | DSGN-05 | checkpoint | human-verify (artwork visual review) | ✅ | ⬜ pending |
| 07-02-01 | 02 | 2 | DSGN-05 | type-check | `pnpm exec tsc --noEmit && pnpm exec biome check --write` | ✅ | ⬜ pending |
| 07-02-02 | 02 | 2 | DSGN-05 | type+json | `pnpm exec tsc --noEmit && node -e "JSON.parse(...)"` | ✅ | ⬜ pending |
| 07-03-01 | 03 | 3 | DSGN-05 | type-check | `pnpm exec tsc --noEmit && pnpm exec biome check --write` | ✅ | ⬜ pending |
| 07-03-02 | 03 | 3 | DSGN-05 | E2E | `pnpm exec playwright test e2e/homepage.spec.ts` | ✅ (created in task) | ⬜ pending |
| 07-03-03 | 03 | 3 | DSGN-05 | file-check | `test ! -f src/app/prototype/` | ✅ | ⬜ pending |
| 07-03-04 | 03 | 3 | DSGN-05 | checkpoint | human-verify (visual verification) | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

No Wave 0 pre-created test files required. Waves 1-2 use `tsc --noEmit` + `biome check` for automated verification. E2E tests are created in Plan 07-03 Task 2 (`e2e/homepage.spec.ts`) and run in the same wave. Existing Playwright infrastructure (`playwright.config.ts` with webServer) covers test execution.

- [x] Existing Playwright infrastructure covers all phase requirements
- [x] `tsc --noEmit` provides type-level verification for Waves 1-2
- [x] `biome check --write` provides lint verification for all waves

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| prefers-reduced-motion shows static state | DSGN-05 | Requires media query emulation | 1. Open Chrome DevTools → Rendering → Emulate `prefers-reduced-motion: reduce` 2. Verify hero shows static map with all landmarks, no animation |
| Watercolor artwork style consistency | DSGN-05 | Visual quality assessment | Compare generated artwork against existing `public/images/map/regions/*.webp` for style consistency |
| LCP under 2.5s on 4G | DSGN-05 | Performance measurement | Run Lighthouse on homepage with simulated 4G throttling |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-03-29
