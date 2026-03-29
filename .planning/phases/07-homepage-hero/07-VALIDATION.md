---
phase: 7
slug: homepage-hero
status: draft
nyquist_compliant: false
wave_0_complete: false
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
| 07-01-01 | 01 | 1 | DSGN-05 | E2E smoke | `pnpm exec playwright test tests/homepage.spec.ts` | ✅ | ⬜ pending |
| 07-01-02 | 01 | 1 | DSGN-05 | E2E | `pnpm exec playwright test tests/homepage.spec.ts` | ❌ W0 | ⬜ pending |
| 07-01-03 | 01 | 1 | DSGN-05 | E2E | `pnpm exec playwright test tests/homepage.spec.ts` | ❌ W0 | ⬜ pending |
| 07-02-01 | 02 | 2 | DSGN-05 | type-check | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |
| 07-03-01 | 03 | 3 | DSGN-05 | E2E | `pnpm exec playwright test tests/homepage.spec.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Add hero-specific E2E tests to `tests/homepage.spec.ts`:
  - SVG animation element present on homepage
  - CTA link points to /tours
  - Hero heading text contains expected tagline
- [ ] Existing Playwright infrastructure covers all other phase requirements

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

**Approval:** pending
