---
phase: 0
slug: code-quality-sweep
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-22
---

# Phase 0 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | TypeScript compiler + Biome linter (no test runner yet) |
| **Config file** | `tsconfig.json`, `biome.json` |
| **Quick run command** | `npx tsc --noEmit` |
| **Full suite command** | `npx tsc --noEmit && npx biome check src/` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx tsc --noEmit`
- **After every plan wave:** Run `npx tsc --noEmit && npx biome check src/`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 00-01-01 | 01 | 1 | QUAL-01 | grep | `grep -rn "from \"next/navigation\"" src/components/cruise/cruise-filters.tsx src/components/tour/tour-grid.tsx` | ✅ | ⬜ pending |
| 00-01-02 | 01 | 1 | QUAL-01 | grep | `grep -rn "unsafe-eval" next.config.ts` | ✅ | ⬜ pending |
| 00-01-03 | 01 | 1 | QUAL-01 | grep | `grep -rn "frame-src" next.config.ts` | ✅ | ⬜ pending |
| 00-01-04 | 01 | 1 | QUAL-01 | tsc | `npx tsc --noEmit` | ✅ | ⬜ pending |
| 00-01-05 | 01 | 1 | QUAL-01 | manual | Check HTML for nested `<main>` | N/A | ⬜ pending |
| 00-02-01 | 02 | 2 | QUAL-02 | grep | `grep -r "getgotravel.com.vn" src/ --include="*.ts" --include="*.tsx" \| grep -v constants` | ✅ | ⬜ pending |
| 00-02-02 | 02 | 2 | QUAL-02 | wc | `wc -l src/app/[locale]/(site)/cruises/[slug]/page.tsx` (< 400) | ✅ | ⬜ pending |
| 00-02-03 | 02 | 2 | QUAL-02 | grep | `grep -rn "export const revalidate" src/app/` (0 matches) | ✅ | ⬜ pending |
| 00-02-04 | 02 | 2 | QUAL-02 | curl | Check sitemap for tour detail pages | ✅ | ⬜ pending |
| 00-03-01 | 03 | 3 | QUAL-03 | grep | `grep -rn "<img " src/components/portable-text.tsx` (0 matches) | ✅ | ⬜ pending |
| 00-03-02 | 03 | 3 | QUAL-03 | grep | `grep -rn "fallback={null}" src/components/` (0 matches) | ✅ | ⬜ pending |
| 00-03-03 | 03 | 3 | QUAL-03 | biome | `npx biome check src/` (0 errors) | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements. Phase 0 uses TypeScript compiler and Biome linter as validation tools — no test framework needed since this phase is code quality fixes, not feature development.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Nested `<main>` elements | QUAL-01 | Requires rendered HTML inspection | Run dev server, view source on any page, confirm single `<main>` |
| YouTube embeds render | QUAL-01 | Requires browser with CSP enforcement | Open a blog post with YouTube embed, confirm iframe loads |
| Dead footer links removed | QUAL-03 | Requires visual confirmation | Check footer, confirm all links resolve to real pages |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
