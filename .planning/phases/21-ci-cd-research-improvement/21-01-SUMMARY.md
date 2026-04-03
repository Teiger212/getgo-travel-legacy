---
phase: "21"
plan: "01"
subsystem: ci-cd
tags: [ci, playwright, size-limit, github-actions, next-js]
dependency_graph:
  requires: []
  provides: [e2e-in-ci, bundle-size-gate, incremental-build-cache]
  affects: [.github/workflows/ci.yml, package.json]
tech_stack:
  added: [size-limit@12.0.1, "@size-limit/file@12.0.1"]
  patterns: [unconditional-playwright-install, size-limit-file-plugin, scoped-cache-key]
key_files:
  created: []
  modified:
    - .github/workflows/ci.yml
    - package.json
    - pnpm-lock.yaml
decisions:
  - "size-limit threshold 3.5 MB gzip (+25% over baseline 2.8 MB) — room for growth without immediate bloat alerts"
  - "Playwright: unconditional install --with-deps (no browser cache) per official Playwright recommendation"
  - "Next.js cache key scoped to next.config.ts + pnpm-lock.yaml only — src/** was busting 19 MB incremental cache on every PR"
metrics:
  duration: "~3 min"
  completed: "2026-04-03"
  tasks_completed: 3
  files_modified: 3
---

# Phase 21 Plan 01: CI/CD Improvements Summary

**One-liner:** Re-enabled Playwright E2E in CI, added size-limit bundle gate (3.5 MB gzip), and fixed Next.js cache key to stop busting 19 MB incremental build cache on every source change.

## What Was Done

Three targeted CI pipeline improvements, all landing in `.github/workflows/ci.yml` and `package.json`:

### Task 1: Fix Next.js build cache key (D-04)

Changed the GitHub Actions cache key from `hashFiles('src/**')` to `hashFiles('next.config.ts')`. The old key busted the entire `.next/cache/webpack/` directory (19 MB of incremental build artifacts) on every PR that touched any source file — which is every PR. The fix scopes invalidation to when the Next.js config actually changes. Source-level changes are handled by Next.js's own incremental cache internally.

### Task 2: Add size-limit bundle tracking (D-02)

Added `size-limit@12.0.1` + `@size-limit/file@12.0.1` as devDependencies. Config in `package.json` tracks total gzipped JS chunks against a 3.5 MB threshold (current baseline: 2.8 MB, +25% headroom). Uses `@size-limit/file` (not `preset-app`) to read pre-built `.next/` output directly — no re-bundling, completes in <5s. Runs as `pnpm run size` after `pnpm run build` in the `build-and-e2e` job.

### Task 3: Re-enable Playwright E2E in CI (D-01)

Replaced the commented-out 21-line browser cache + conditional install block with 3 clean lines:
- `pnpm exec playwright install --with-deps chromium` (unconditional — no cache)
- `pnpm exec playwright test`
- Upload playwright-report artifact on failure

The browser cache pattern (cache@v5 + conditional install-deps) is officially deprecated by the Playwright team. Cache restore time ≈ download time for Chromium (~150 MB), so the no-cache approach is simpler and equally fast.

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1+3 | 9f13c72 | chore(21-01): fix Next.js build cache key scope + re-enable E2E |
| 2 | 7bc8610 | chore(21-01): add size-limit for JS bundle size tracking |

## Deviations from Plan

None — plan executed as researched. All three decisions from CONTEXT.md (D-01, D-02, D-04) implemented exactly.

## Known Stubs

None. This is a CI infrastructure change only — no application stubs.

## Decisions Made

| Decision | Rationale |
|----------|-----------|
| size-limit threshold: 3.5 MB gzip | Current baseline 2.8 MB + 25% headroom per size-limit guidance. Tighten after first 5 CI runs. |
| No Playwright browser cache | Official recommendation since ~Playwright 1.40. Cache restore ≈ download time. |
| Cache key: next.config.ts only | src/** was busting 19 MB incremental build cache on every commit. Next.js handles page-level invalidation internally. |

## Self-Check: PASSED

- `.github/workflows/ci.yml` exists and verified
- `package.json` contains size-limit config and `size` script
- Commits 9f13c72 and 7bc8610 verified in git log
