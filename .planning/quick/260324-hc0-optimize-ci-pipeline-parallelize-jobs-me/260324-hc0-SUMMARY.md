---
phase: quick
plan: 260324-hc0
subsystem: ci
tags: [ci, performance, github-actions]
dependency_graph:
  requires: []
  provides: [optimized-ci-pipeline]
  affects: [.github/workflows/ci.yml, playwright.config.ts]
tech_stack:
  patterns: [parallel-ci-jobs, merged-build-e2e]
key_files:
  modified:
    - .github/workflows/ci.yml
    - playwright.config.ts
decisions:
  - "Merged build and e2e into single job to eliminate artifact upload/download overhead"
  - "Bumped Playwright CI workers from 1 to 2 for faster E2E execution"
metrics:
  duration: 1m
  completed: 2026-03-24
---

# Quick Task 260324-hc0: Optimize CI Pipeline Summary

Parallelized CI from 5 sequential jobs to 3 parallel + 1 gated job, eliminating artifact transfer and reducing estimated wall time by ~2-3 minutes.

## What Changed

### ci.yml (5 jobs to 4 jobs)

**Before:**
```
lint -> typecheck -> test -> build -> e2e (sequential chain)
```

**After:**
```
lint --------\
typecheck ----+--> build-and-e2e
test ---------/
```

- Removed `needs: [lint, typecheck]` from test job so it runs in parallel
- Merged separate `build` and `e2e` jobs into single `build-and-e2e` job
- Added `needs: [lint, typecheck, test]` to gate build-and-e2e on all parallel jobs
- Removed artifact upload (`upload-artifact` for `nextjs-build`) from old build job
- Removed artifact download (`download-artifact` for `nextjs-build`) from old e2e job
- Preserved: Next.js build cache, Playwright browser cache (with conditional install), failure report upload, all env vars, concurrency settings

### playwright.config.ts

- Changed `workers: process.env.CI ? 1 : undefined` to `workers: process.env.CI ? 2 : undefined`

## Verification Results

- ci.yml has exactly 4 jobs: lint, typecheck, test, build-and-e2e
- Exactly 1 `needs` directive: `[lint, typecheck, test]` on build-and-e2e only
- No `download-artifact` or `nextjs-build` references remain
- Playwright browser cache pattern preserved (cache-hit conditional)
- TypeScript compiles cleanly
- YAML structure valid

## Commits

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Parallelize jobs and merge build+e2e | e08bd07 | .github/workflows/ci.yml, playwright.config.ts |
| 2 | Validate CI config and type check | (validation only, no file changes) | - |

## Deviations from Plan

None -- plan executed exactly as written. Changes were pre-staged in the worktree.

## Known Stubs

None.

## Self-Check: PASSED
