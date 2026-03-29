---
phase: 5
slug: content-sourcing
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-25
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @playwright/test |
| **Config file** | `vitest.config.ts` / `playwright.config.ts` |
| **Quick run command** | `pnpm exec vitest run --reporter=verbose` |
| **Full suite command** | `pnpm exec vitest run --reporter=verbose && pnpm exec tsc --noEmit` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm exec vitest run --reporter=verbose`
- **After every plan wave:** Run `pnpm exec vitest run --reporter=verbose && pnpm exec tsc --noEmit`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 1 | CONT-01 | integration | `pnpm exec tsx scripts/scrape-tours.ts --dry-run` | ❌ W0 | ⬜ pending |
| 05-01-02 | 01 | 1 | CONT-01 | integration | `pnpm exec tsx scripts/validate-scrape.ts` | ❌ W0 | ⬜ pending |
| 05-02-01 | 02 | 2 | CONT-01 | integration | `pnpm exec tsx scripts/import-content.ts --dry-run` | ❌ W0 | ⬜ pending |
| 05-03-01 | 03 | 3 | CONT-01 | typecheck | `pnpm exec tsc --noEmit` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Firecrawl SDK installed (`pnpm add @mendable/firecrawl-js`)
- [ ] `FIRECRAWL_API_KEY` in `.env.example` documentation
- [ ] Script runner pattern verified (`pnpm exec tsx scripts/*.ts`)

*Existing vitest infrastructure covers type-checking and unit test needs.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Scraped content renders correctly on tour detail pages | CONT-01 | Visual verification of imported content | Navigate to 3 imported tour detail pages, verify images, text, and locale switching |
| Match candidates mapping review | CONT-01 | Human judgment on fuzzy matches | Review `scripts/output/match-candidates.json`, verify auto-matched entries are correct |
| Vietnamese AI translations quality | CONT-01 | Translation quality is subjective | Spot-check 5 Vietnamese translations for accuracy and natural phrasing |
| Region filtering includes new tours | CONT-01 | Requires browsing explore/tours pages | Filter by regions that new tours belong to, verify they appear |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
