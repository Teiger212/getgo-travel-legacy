---
phase: 10
slug: page-polish-cruises
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-04-01
---

# Phase 10 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | TypeScript type checking + Next.js build verification |
| **Config file** | `tsconfig.json` |
| **Quick run command** | `pnpm exec tsc --noEmit` |
| **Full suite command** | `pnpm exec tsc --noEmit && pnpm build` |
| **Estimated runtime** | ~30 seconds (type check) / ~120 seconds (type check + build) |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec tsc --noEmit && pnpm build`
- **Before `/gsd:verify-work`:** Full build must be green
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | Status |
|---------|------|------|-------------|-----------|-------------------|--------|
| 10-01-01 | 01 | 1 | D-06 results count | type check + build | `pnpm exec tsc --noEmit && pnpm build` | pending |
| 10-01-02 | 01 | 1 | D-08 BookingStub polish | type check + build | `pnpm exec tsc --noEmit && pnpm build` | pending |
| 10-01-03 | 01 | 1 | D-05 filter polish | type check + build | `pnpm exec tsc --noEmit && pnpm build` | pending |
| 10-02-01 | 02 | 1 | D-03 gallery polish | type check + build | `pnpm exec tsc --noEmit && pnpm build` | pending |

*Status: pending / green / red / flaky*

---

## E2E Test Coverage Note

This is a polish phase with small behavioral changes (5-line results count, touch event handlers). Full E2E tests for results count visibility and gallery swipe are deferred to Phase 20 (E2E Test Coverage). The `pnpm build` step catches SSR issues and missing i18n keys, which is sufficient coverage for these changes.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Gallery swipe on mobile | D-03 | Touch events require real device or emulated mobile | Navigate to cruise detail, resize to mobile, swipe gallery |
| Visual spacing consistency | D-05 | Pixel-level visual check | Compare cruise/tour listing pages side-by-side |
| Results count visible above grid | D-06 | Visual position check | Navigate to /cruises with and without filters active |
| BookingStub CTA and label sizing | D-08 | Visual readability check | Navigate to cruise detail, verify "Request to Book" and label sizes |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify commands
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** ready
