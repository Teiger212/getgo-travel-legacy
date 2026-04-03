---
phase: 21-ci-cd-research-improvement
verified: 2026-04-03T17:00:00Z
status: passed
score: 3/3 must-haves verified
gaps: []
human_verification: []
---

# Phase 21: CI/CD Research + Improvement Verification Report

**Phase Goal:** CI/CD Research + Improvement — re-enable E2E tests, add bundle size gates, fix build cache key
**Verified:** 2026-04-03
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Playwright E2E tests run in CI after build completes | VERIFIED | `Run Playwright tests` step at ci.yml:92; `Install Playwright browsers` at line 91 unconditionally runs before it; no TODO comments remain |
| 2 | CI fails when JavaScript bundle exceeds size threshold | VERIFIED | `Check bundle size` step at ci.yml:88-89 runs `pnpm run size`; `package.json` contains `size-limit` config with 3.5 MB gzip threshold at `size-limit` key (lines 94-101); `@size-limit/file@^12.0.1` in devDependencies |
| 3 | Next.js build cache is not busted by unrelated source changes | VERIFIED | ci.yml:83 uses `hashFiles('pnpm-lock.yaml')` + `hashFiles('next.config.ts')`; `src/**` glob removed entirely (verified no match) |

**Score: 3/3 truths verified**

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `.github/workflows/ci.yml` | CI pipeline with E2E re-enabled and fixed cache key | VERIFIED | Contains "Run Playwright tests", "Check bundle size", scoped cache key — no `src/**` |
| `.size-limit.json` | Bundle size limits configuration | DEVIATION — NOT CREATED | Plan specified this file; implementation placed config inline in `package.json` under `"size-limit"` key instead. Functionally equivalent. |
| `package.json` | size-limit dependency and script | VERIFIED | `"size": "size-limit"` script at line 18; `size-limit@^12.0.1` at devDep line 83; `@size-limit/file@^12.0.1` at line 63; inline config block at lines 94-101 |

**Note on `.size-limit.json`:** The plan artifact list specified a standalone `.size-limit.json` file. The implementation placed the bundle size config inline in `package.json` under the `"size-limit"` key — a common and valid pattern for this tool. The goal (CI fails on bundle bloat) is fully achieved regardless of config file location.

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `.github/workflows/ci.yml` | `playwright.config.ts` | `pnpm exec playwright test` | VERIFIED | ci.yml:93 runs `pnpm exec playwright test` unconditionally after build |
| `.github/workflows/ci.yml` | size-limit config in `package.json` | `pnpm run size` → `size-limit` | VERIFIED | ci.yml:89 runs `pnpm run size`; package.json `"size"` script resolves to `size-limit`; config block at lines 94-101 |

---

### Data-Flow Trace (Level 4)

Not applicable — this is a CI infrastructure phase with no rendered components or dynamic data.

---

### Behavioral Spot-Checks

| Behavior | Check | Result | Status |
|----------|-------|--------|--------|
| `pnpm run size` script resolves | `grep '"size": "size-limit"' package.json` | Match found | PASS |
| size-limit config block present | `grep -A5 '"size-limit":' package.json` shows array with path/limit | 3.5 MB threshold with `.next/static/chunks/*.js` glob | PASS |
| No old `src/**` cache key | `grep 'src/\*\*' .github/workflows/ci.yml` | No match | PASS |
| New cache key present | `grep "hashFiles('next.config.ts')" .github/workflows/ci.yml` | Match at line 83 | PASS |
| E2E step uncommented | `grep "Run Playwright tests" .github/workflows/ci.yml` | Match at line 92 | PASS |
| No TODO comments remain | `grep "TODO" .github/workflows/ci.yml` | No match | PASS |

---

### Requirements Coverage

No v1 requirement IDs were declared for this phase (infrastructure phase). The PLAN frontmatter explicitly sets `requirements: []`. No REQUIREMENTS.md entries reference Phase 21.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `21-01-SUMMARY.md` | 57-58 | Commit hashes documented as `9f13c72` and `7bc8610` | Info | Actual commits are `3d59667` and `d8ba419` — documentation mismatch only, no functional impact |

---

### Human Verification Required

None — all goal-relevant behaviors are verifiable through static file inspection. CI behavior can only be fully confirmed by triggering a pipeline run, but that is outside the scope of this verification.

---

### Gaps Summary

No blocking gaps. All three observable truths are verified:

1. Playwright E2E is re-enabled with a clean 3-step implementation (install, test, upload-on-failure)
2. Bundle size gate is active via size-limit config in package.json and wired into the build-and-e2e job
3. Build cache key is scoped to next.config.ts + pnpm-lock.yaml only

One plan deviation: `.size-limit.json` was not created as a standalone file — config was placed inline in `package.json`. This is a valid alternative and does not affect goal achievement.

One documentation note: SUMMARY.md recorded incorrect commit short-hashes (9f13c72, 7bc8610). Actual commits are 3d59667 and d8ba419. No functional impact.

---

_Verified: 2026-04-03_
_Verifier: Claude (gsd-verifier)_
