# Phase 21: CI/CD Research + Improvement - Context

**Gathered:** 2026-04-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Improve the existing CI pipeline: re-enable E2E tests, add bundle size gates, fix Next.js build cache strategy. Stay on Vercel for deployment. No VPS migration in this phase.

</domain>

<decisions>
## Implementation Decisions

### Pipeline Quality Gates
- **D-01:** Re-enable the existing Playwright E2E suite in CI (currently commented out in `ci.yml` lines 89-109). 9 spec files already written and configured.
- **D-02:** Add `size-limit` for JavaScript bundle size tracking with CI enforcement. Fail builds that exceed thresholds.
- **D-03:** No Lighthouse CI, no visual regression (Chromatic/Percy), no additional security scanning. Dependabot already covers dependency audits. These are overkill for 1-2 dev team.

### Build Performance
- **D-04:** Fix Next.js build cache key — scope to `next.config.ts` + `pnpm-lock.yaml` only (not `hashFiles('src/**')`). Let Next.js incremental cache handle page-level changes.
- **D-05:** Keep 4 parallel jobs with separate `pnpm install` each. Warm pnpm store cache makes installs ~15-20s — not worth consolidating.

### Preview Deployments
- **D-06:** No preview deployments in this phase. Currently on Vercel (which has built-in previews). Dokploy native previews deferred to VPS migration phase.

### Deployment Target
- **D-07:** Stay on Vercel for this phase. Dokploy/Hetzner VPS migration is a separate future phase.

### Claude's Discretion
- `size-limit` configuration (which bundles to track, threshold values)
- Playwright CI job configuration details (browser caching, parallel shards)
- Whether to add Playwright to the parallel lint/typecheck/test group or keep it sequential after build

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### CI Pipeline
- `.github/workflows/ci.yml` — Current CI configuration (D-01 change point, D-04 cache fix)
- `playwright.config.ts` — Playwright configuration
- `tests/` or `e2e/` — Existing E2E test specs

### Build
- `next.config.ts` — Next.js configuration (cache key dependency)
- `package.json` — Scripts and dependencies (size-limit addition)
- `pnpm-lock.yaml` — Lockfile (cache key dependency)

### Prior Research
- `.planning/research/` — Prior VPS migration research (context for deferred decisions)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Playwright E2E suite: 9 spec files already written, just need CI re-enablement
- `actions/cache@v5` already configured for Next.js build cache
- `pnpm/action-setup@v5` and `actions/setup-node@v6` already in use
- Codecov integration already wired for Vitest coverage

### Established Patterns
- 4 parallel jobs: lint, typecheck, test, then build after all pass
- Concurrency group with cancel-in-progress
- pnpm with frozen lockfile
- Node 22

### Integration Points
- `ci.yml` lines 89-109 — commented Playwright block to re-enable
- `ci.yml` line 83 — build cache key to fix
- `package.json` — add `size-limit` dependency and config

</code_context>

<specifics>
## Specific Ideas

- E2E re-enablement is literally uncommenting 6 lines + ensuring Sanity env vars are available (already are)
- `size-limit` is the lightest bundle tracking option — single config file, runs as CI step
- Build cache key `hashFiles('src/**')` is too aggressive — any source change busts the entire 460-page build cache

</specifics>

<deferred>
## Deferred Ideas

- **Dokploy/VPS migration** — User's preferred future direction (Hetzner + Dokploy). Separate phase when ready.
- **Dokploy native preview deployments** — Depends on VPS migration. traefik.me auto-URLs.
- **Lighthouse CI** — Performance budget enforcement. Add when team grows or perf regressions become an issue.
- **Visual regression testing** — Chromatic/Percy. Add when visual regressions cause production incidents.
- **Docker build pipeline** — Dockerfile + GHCR push + webhook. Part of VPS migration phase.

</deferred>

---

*Phase: 21-ci-cd-research-improvement*
*Context gathered: 2026-04-03*
