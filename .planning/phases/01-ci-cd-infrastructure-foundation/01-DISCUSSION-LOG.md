# Phase 1: CI/CD + Infrastructure Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-23
**Phase:** 01-ci-cd-infrastructure-foundation
**Areas discussed:** CI pipeline gates, Unit test scope, Deployment wiring

---

## CI Pipeline Gates

### E2E Trigger

| Option | Description | Selected |
|--------|-------------|----------|
| PRs + main (Recommended) | Every PR runs E2E smoke tests. Catches regressions before merge. Slower CI (~2-3 min for Chromium-only) but safer. | ✓ |
| Main only | E2E runs only after merge to main. PRs get lint + typecheck + unit tests only. Faster PR feedback, but regressions slip through to main. | |
| You decide | Claude picks based on project size and test count | |

**User's choice:** PRs + main (Recommended)
**Notes:** None

### Branch Protection

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, enforce (Recommended) | Set up GitHub branch protection on main: require CI status checks to pass. No one can merge a red build. | ✓ |
| CI runs but doesn't block | CI reports status but merging is still allowed on failure. Useful if you sometimes need to force-merge. | |
| You decide | Claude picks the appropriate strictness level | |

**User's choice:** Yes, enforce (Recommended)
**Notes:** None

### PR Triggers

| Option | Description | Selected |
|--------|-------------|----------|
| PRs to main only (Recommended) | CI triggers on pull_request to main. Feature branch pushes don't trigger CI until a PR is opened. Saves Actions minutes. | ✓ |
| All pushes + PRs | CI runs on every push to any branch AND on PRs. More feedback, more Actions usage. | |
| You decide | Claude picks based on team size and workflow | |

**User's choice:** PRs to main only (Recommended)
**Notes:** None

---

## Unit Test Scope

### Initial Coverage

| Option | Description | Selected |
|--------|-------------|----------|
| Utilities + data layer (Recommended) | Test pure functions (cn, getIcon, getAlternateLanguages, structured-data helpers) + sanityFetch mock + i18n routing config. No component rendering tests yet. | ✓ |
| Utilities + data + components | All the above plus smoke-render tests for ProductCard, FadeIn, etc. More coverage but more setup. | |
| Minimal — just prove it works | 1-2 trivial tests to verify Vitest runs in CI. Expand coverage in later phases. | |

**User's choice:** Utilities + data layer (Recommended)
**Notes:** None

### Coverage Thresholds

| Option | Description | Selected |
|--------|-------------|----------|
| No thresholds yet (Recommended) | Track coverage for visibility but don't fail CI on it. Initial test suite too small for meaningful thresholds. | ✓ |
| Set thresholds now | Enforce minimum coverage (e.g., 60% lines) from day one. | |
| You decide | Claude picks based on test count and project maturity | |

**User's choice:** No thresholds yet (Recommended)
**Notes:** None

---

## Deployment Wiring

### CI Deploy Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Quality gates only (Recommended) | CI runs lint, typecheck, unit tests, build, E2E. No deploy step. Vercel's native GitHub integration handles deploys automatically. | ✓ |
| CI deploys via Vercel Action | Add a deploy job to the workflow using vercel/action. Gives explicit control but duplicates Vercel's GitHub integration. | |
| Not using Vercel | Tell Claude where this deploys so CI can be wired appropriately | |

**User's choice:** Quality gates only (Recommended)
**Notes:** None

### Platform

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, Vercel | Vercel's GitHub integration is active — CI should focus on quality gates, Vercel handles deploys | ✓ |
| Not yet / different platform | Deployment platform is TBD or something else | |
| You decide | Claude sets up quality gates only; deployment wiring deferred | |

**User's choice:** Yes, Vercel
**Notes:** None

---

## Claude's Discretion

- Vitest config details (jsdom vs happy-dom, setup files, path alias resolution)
- CI caching strategy (node_modules, .next/cache, Playwright browsers)
- Job dependency graph optimization
- 404 page design and copy
- GitHub Actions runner and Node version selection

## Deferred Ideas

None — discussion stayed within phase scope.
