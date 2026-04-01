---
phase: 11
slug: page-polish-tours
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-01
---

# Phase 11 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Playwright 1.58.2 (E2E) + TypeScript compiler + Biome |
| **Config file** | `playwright.config.ts` |
| **Quick run command** | `pnpm exec tsc --noEmit && pnpm exec biome check src/` |
| **Full suite command** | `pnpm exec playwright test` |
| **Estimated runtime** | ~30 seconds (type check + lint), ~120 seconds (full E2E) |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec tsc --noEmit && pnpm exec biome check src/`
- **After every plan wave:** Run `pnpm exec playwright test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 11-01-01 | 01 | 1 | D-01 | automated | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |
| 11-01-02 | 01 | 1 | D-02, D-03 | manual+auto | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |
| 11-01-03 | 01 | 1 | D-07 | manual | `pnpm exec biome check src/` | ✅ | ⬜ pending |
| 11-02-01 | 02 | 1 | D-04 | manual+auto | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |
| 11-02-02 | 02 | 1 | D-06 | manual+auto | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. No new test framework or fixtures needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| ImageGallery renders on tour detail | D-02 | Visual layout verification | Navigate to `/tours/[slug]` with gallery images, confirm grid renders |
| Single-image fallback | D-03 | Visual edge case | Navigate to a tour with no gallery images, confirm single hero renders |
| Filter order: price first | D-07 | DOM order inspection | Open tour filters, verify price section appears first |
| Detail page spacing/typography | D-04 | Visual polish | Compare tour detail section spacing against cruise detail |
| InquirySidebar typography parity | D-06 | Visual comparison | Compare sidebar label sizes between tour and cruise detail |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
