---
phase: 01-ci-cd-infrastructure-foundation
plan: "02"
subsystem: infra
tags: [github-actions, ci-cd, biome, vitest, playwright, dependabot, codecov]

# Dependency graph
requires:
  - phase: 01-01
    provides: "Vitest testing foundation (npm run test), lcov.info coverage output"
  - phase: 01-03
    provides: "Playwright E2E tests in e2e/ directory"
provides:
  - "GitHub Actions CI pipeline with 5 sequential quality gates"
  - "Dependabot config for npm and GitHub Actions version updates"
  - "Playwright config updated for CI production server (npm run start)"
affects:
  - "All future phases — every PR must pass CI before merge"
  - "Branch protection on main (manual setup required by user)"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "CI gate order: lint + typecheck (parallel) -> test -> build -> e2e (sequential)"
    - "Build artifact sharing between build and e2e jobs via actions/upload-artifact"
    - "Playwright cache keyed on package-lock.json hash to avoid redundant browser installs"
    - "process.env.CI ? 'npm run start' : 'npm run dev' pattern in playwright.config.ts"

key-files:
  created:
    - .github/workflows/ci.yml
    - .github/dependabot.yml
  modified:
    - playwright.config.ts

key-decisions:
  - "D-01: CI triggers on pull_request to main and push to main only (not feature branches)"
  - "D-02: E2E runs on every PR, not deferred to post-merge"
  - "D-03: Five jobs in dependency order: lint+typecheck parallel, then test, build, e2e"
  - "D-05: No deploy step — Vercel handles deploys automatically"
  - "D-08: Coverage uploaded to Codecov with fail_ci_if_error: false (visibility only)"
  - "D-10: Dependabot covers both npm packages and GitHub Actions versions"
  - "D-12: .next build output shared via artifact between build and e2e jobs"

patterns-established:
  - "Artifact sharing pattern: upload-artifact in build job, download-artifact in e2e job"
  - "Playwright browser caching: cache hit -> install-deps only; miss -> install --with-deps"
  - "Concurrency group cancels in-progress runs on same branch to save CI minutes"

requirements-completed:
  - INFR-03

# Metrics
duration: 15min
completed: 2026-03-23
---

# Phase 1 Plan 02: GitHub Actions CI Pipeline Summary

**GitHub Actions CI with 5 quality gates (Biome lint, tsc, Vitest, next build, Playwright E2E) plus Dependabot for automated dependency updates**

## Performance

- **Duration:** ~15 min
- **Completed:** 2026-03-23
- **Tasks:** 1/2 (Task 2 is checkpoint:human-verify — awaiting user verification)
- **Files modified:** 3

## Accomplishments

- Created `.github/workflows/ci.yml` with 5 ordered jobs: lint + typecheck in parallel, then test (needs both), build (needs test), e2e (needs build)
- Created `.github/dependabot.yml` covering npm packages (grouped by ecosystem: radix-ui, sanity, testing, intl) and GitHub Actions version updates
- `playwright.config.ts` already had `process.env.CI ? "npm run start" : "npm run dev"` — no change needed
- Configured Codecov coverage upload with `fail_ci_if_error: false` to avoid blocking CI on coverage upload errors
- Build artifact sharing: `.next` output uploaded after build, downloaded in e2e job to avoid rebuilding

## Task Commits

Each task was committed atomically:

1. **Task 1: Create GitHub Actions CI workflow and Dependabot config** - `3dd0b71` (feat)

**Plan metadata:** pending final docs commit (after checkpoint)

## Files Created/Modified

- `.github/workflows/ci.yml` - Full CI pipeline: 5 jobs, secrets, caching, artifact sharing
- `.github/dependabot.yml` - Weekly npm + GitHub Actions updates with package grouping
- `playwright.config.ts` - Already correct (CI-aware webServer command pre-existing)

## Decisions Made

- Codecov upload uses `fail_ci_if_error: false` — coverage visibility is informational; CI should not fail due to Codecov service outages
- Playwright browser caching is keyed on `package-lock.json` hash — invalidates when deps change, stable otherwise
- Concurrency group uses `cancel-in-progress: true` — saves CI minutes on force-push
- `NODE_VERSION: "22"` pinned globally in env to keep all jobs consistent

## Deviations from Plan

None - plan executed exactly as written.

`playwright.config.ts` already contained the CI-aware webServer command from earlier work — confirmed no change needed.

## User Setup Required

**External services require manual configuration before Task 2 can complete:**

### GitHub Secrets (repo Settings -> Secrets and variables -> Actions)

| Secret Name | Source |
|-------------|--------|
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Sanity Dashboard -> Manage -> Project ID |
| `NEXT_PUBLIC_SANITY_DATASET` | Sanity Dashboard -> usually "production" |
| `SANITY_API_TOKEN` | Sanity Dashboard -> Manage -> API -> Tokens (read token) |

### GitHub Branch Protection (repo Settings -> Branches)

1. Add rule for `main` branch
2. Enable "Require status checks to pass before merging"
3. Add required checks: `Biome Lint`, `TypeScript Check`, `Vitest Unit Tests`, `Next.js Build`, `Playwright E2E`

### CI Verification Steps

1. Push branch: `git push -u origin feature/cicd-infrastructure-foundation`
2. Open PR to `main` on GitHub
3. Watch all 5 CI jobs pass in order
4. Configure branch protection as above

## Next Phase Readiness

- Task 1 complete: CI config files committed and ready
- Task 2 (checkpoint) blocked on: push branch + open PR + verify CI passes + configure branch protection
- Once Task 2 is verified, Plan 02 is complete and Phase 01 is fully done (Plans 01, 02, 03 all complete)

## Self-Check: PASSED

- FOUND: `.github/workflows/ci.yml`
- FOUND: `.github/dependabot.yml`
- FOUND: `playwright.config.ts`
- FOUND: `.planning/phases/01-ci-cd-infrastructure-foundation/01-02-SUMMARY.md`
- FOUND: commit `3dd0b71`

---
*Phase: 01-ci-cd-infrastructure-foundation*
*Completed: 2026-03-23 (Task 1 only — Task 2 pending human verification)*
