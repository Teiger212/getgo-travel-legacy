# Quick Task 260324-hc0: Optimize CI pipeline — Context

**Gathered:** 2026-03-24
**Status:** Ready for planning

<domain>
## Task Boundary

Optimize the GitHub Actions CI pipeline (`.github/workflows/ci.yml`) and Playwright config to reduce total CI wall time.

</domain>

<decisions>
## Implementation Decisions

### Job parallelization
- Run lint, typecheck, and test all in parallel (no `needs` between them)
- Pre-commit (Biome via Husky) and pre-push hooks already catch lint issues locally, so lint failures in CI are rare edge cases
- Build+E2E job gates on all 3 passing via `needs: [lint, typecheck, test]`

### Build + E2E merge
- Merge build and e2e into a single job — eliminates artifact upload/download cycle (~1-2min savings)
- Vercel handles deployment independently (git push triggered), so GitHub CI is purely quality gates
- Build artifact is not needed for deploy pipeline
- Can split back out if a GitHub-based deploy step is added later

### Caching strategy
- Keep current `setup-node` with `cache: "pnpm"` (download cache)
- No additional pnpm store or node_modules caching — current approach is simple and sufficient
- Continue caching Playwright browsers and .next/cache separately

### Claude's Discretion
- Playwright workers: bump from 1 to 2 in CI (GitHub runners have 2 vCPUs)
- Job naming: rename merged job to "Build & E2E" or similar

</decisions>

<specifics>
## Specific Ideas

- Remove `needs: [lint, typecheck]` from test job
- Change build job `needs: [test]` to `needs: [lint, typecheck, test]`
- Merge e2e steps into build job (Playwright browser cache + install + test run + report upload)
- Remove artifact upload/download steps
- Bump `playwright.config.ts` workers from 1 to 2 in CI

</specifics>

<canonical_refs>
## Canonical References

- Current CI: `.github/workflows/ci.yml` (135 lines, 5 jobs)
- Playwright config: `playwright.config.ts` (30 lines)
- Husky pre-commit: `.husky/pre-commit` (runs lint-staged with Biome)

</canonical_refs>
