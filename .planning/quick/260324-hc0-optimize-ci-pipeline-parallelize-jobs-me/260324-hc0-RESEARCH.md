# Quick Task 260324-hc0: Optimize CI Pipeline - Research

**Researched:** 2026-03-24
**Domain:** GitHub Actions CI optimization (Next.js + pnpm + Playwright)
**Confidence:** HIGH

## Summary

The current CI pipeline has a fully sequential 5-job chain: lint -> typecheck -> test -> build -> e2e. With ~51 E2E tests across 8 spec files and 36 unit tests, the actual test execution time is modest -- the bottleneck is repeated `pnpm install` (5 times total) and the sequential job dependency chain forcing each step to wait.

**Primary recommendation:** Parallelize lint/typecheck/test, merge build+e2e into one job gated on all three, bump Playwright workers to 2.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Run lint, typecheck, and test all in parallel (no `needs` between them)
- Build+E2E job gates on all 3 passing via `needs: [lint, typecheck, test]`
- Merge build and e2e into a single job (eliminates artifact upload/download)
- Keep current `setup-node` with `cache: "pnpm"` (download cache only)
- No additional pnpm store or node_modules caching
- Continue caching Playwright browsers and .next/cache separately

### Claude's Discretion
- Playwright workers: bump from 1 to 2 in CI
- Job naming for merged job

### Deferred Ideas (OUT OF SCOPE)
- None specified
</user_constraints>

## Current Pipeline Analysis

### Job dependency chain (sequential)
```
lint ──> typecheck ──> test ──> build ──> e2e
```

Each job runs `pnpm install --frozen-lockfile` independently (5 installs total). The `setup-node` cache only caches the pnpm download cache (tarball store), so each job still needs to link/extract packages.

### Estimated time per step (GitHub Actions ubuntu-latest)
| Step | Estimated Time | Notes |
|------|---------------|-------|
| checkout + pnpm setup + node setup | ~10s | Fast with cache |
| pnpm install (cached downloads) | ~15-25s | Download cache hit, but linking needed |
| Biome lint | ~5-10s | Fast single-threaded lint |
| tsc --noEmit | ~15-30s | Type checking whole project |
| Vitest (36 tests) | ~10-15s | Small test suite |
| Next.js build | ~60-120s | SSG for all locales x pages |
| Playwright install | ~20-40s | Cache hit = install-deps only |
| Artifact upload .next | ~30-60s | Large directory |
| Artifact download .next | ~20-40s | Large directory |
| Playwright tests (51 tests, 1 worker) | ~60-120s | Sequential, webServer startup included |

### Current total wall time (estimated): ~5-8 minutes
All sequential -- every minute of every job adds to wall time.

### Proposed pipeline structure
```
lint ─────────┐
typecheck ─────┤──> build-and-e2e
test ──────────┘
```

### Projected savings
| Change | Savings |
|--------|---------|
| Parallel lint/typecheck/test (were sequential) | ~30-60s (overlap) |
| Remove artifact upload/download | ~50-100s |
| Remove 1x pnpm install (was 5 jobs, now 4) | ~15-25s |
| 2 Playwright workers vs 1 | ~15-30s (test parallelism) |
| **Total estimated savings** | **~2-3.5 minutes** |

## Architecture Patterns

### Merged Build + E2E Job Pattern

The `webServer` config in `playwright.config.ts` already handles this correctly:

```typescript
webServer: {
  command: process.env.CI ? "pnpm start" : "pnpm dev",
  port: 3000,
  reuseExistingServer: !process.env.CI,
  timeout: 120_000,
}
```

In CI, Playwright runs `pnpm start` which serves the pre-built `.next` output. The flow in a merged job is:

1. `pnpm build` -- generates `.next/`
2. `pnpm exec playwright test` -- Playwright's webServer spawns `pnpm start`, waits for port 3000, runs tests

No port conflicts. No changes needed to the webServer config. The `.next` directory persists within the same job.

### Playwright Workers on GitHub Actions

GitHub Actions `ubuntu-latest` runners have:
- 4 vCPUs (as of 2025, upgraded from 2)
- 16 GB RAM

With 4 vCPUs, 2 Playwright workers is conservative and safe. The webServer (Next.js) itself needs 1 core, leaving 3 for test workers. 2 workers is the right choice -- it doubles throughput without risking OOM or CPU contention.

**Confidence: MEDIUM** -- GitHub upgraded ubuntu-latest to 4 vCPUs in late 2024. The CONTEXT.md mentions 2 vCPUs which was the older spec. Either way, 2 workers is safe for both 2-core and 4-core runners.

### Caching Strategy Validation

The `setup-node` with `cache: "pnpm"` caches `~/.local/share/pnpm/store/v10` (the content-addressable store of downloaded tarballs). This means:
- First run: downloads + links (~40-60s)
- Cache hit: links only (~15-25s for a medium project)

For this project size (~80 dependencies), the install time with cache hits is already fast. Adding explicit pnpm store or node_modules caching would save ~5-10s per job at the cost of:
- More complex cache key management
- Potential stale cache bugs
- Larger cache storage

**Decision validated:** Not worth the complexity for this project size.

## Common Pitfalls

### Pitfall 1: Playwright system deps on cache hit
**What goes wrong:** Playwright browser cache restores binaries but NOT system dependencies (libatk, libgbm, etc.). Tests fail with shared library errors.
**Current handling:** The existing CI already handles this correctly with the split:
```yaml
- name: Install Playwright browsers
  if: steps.playwright-cache.outputs.cache-hit != 'true'
  run: pnpm exec playwright install --with-deps chromium
- name: Install Playwright system deps
  if: steps.playwright-cache.outputs.cache-hit == 'true'
  run: pnpm exec playwright install-deps chromium
```
**Action:** Preserve this pattern in the merged job.

### Pitfall 2: .next/cache key collision
**What goes wrong:** The .next/cache is a build cache for incremental compilation. If the cache key is too broad, stale cache entries can cause build failures.
**Current handling:** Key includes `hashFiles('pnpm-lock.yaml')` + `hashFiles('src/**')` with fallback restore keys. This is correct.
**Action:** Preserve as-is.

### Pitfall 3: Codecov upload in parallel test job
**What goes wrong:** Nothing specific, but the `if: always()` on codecov upload means it runs even if tests fail. This is intentional -- you want coverage data even on failures.
**Action:** No change needed.

### Pitfall 4: E2E webServer timeout
**What goes wrong:** `pnpm start` on a cold .next build can take a few seconds. The 120s timeout is generous.
**Potential issue in merged job:** None. `pnpm build` completes before Playwright launches, and `pnpm start` serves pre-built assets almost instantly.

## Code Examples

### Merged build-and-e2e job structure

```yaml
build-and-e2e:
  name: Build & E2E
  needs: [lint, typecheck, test]
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v6
    - uses: pnpm/action-setup@v5
    - uses: actions/setup-node@v5
      with:
        node-version: ${{ env.NODE_VERSION }}
        cache: "pnpm"
    - run: pnpm install --frozen-lockfile
    - name: Cache Next.js build
      uses: actions/cache@v5
      with:
        path: .next/cache
        key: nextjs-${{ runner.os }}-${{ hashFiles('pnpm-lock.yaml') }}-${{ hashFiles('src/**') }}
        restore-keys: |
          nextjs-${{ runner.os }}-${{ hashFiles('pnpm-lock.yaml') }}-
          nextjs-${{ runner.os }}-
    - run: pnpm run build
    - name: Cache Playwright browsers
      id: playwright-cache
      uses: actions/cache@v5
      with:
        path: ~/.cache/ms-playwright
        key: playwright-${{ runner.os }}-${{ hashFiles('pnpm-lock.yaml') }}
    - name: Install Playwright browsers
      if: steps.playwright-cache.outputs.cache-hit != 'true'
      run: pnpm exec playwright install --with-deps chromium
    - name: Install Playwright system deps
      if: steps.playwright-cache.outputs.cache-hit == 'true'
      run: pnpm exec playwright install-deps chromium
    - name: Run Playwright tests
      run: pnpm exec playwright test
    - name: Upload test results
      if: failure()
      uses: actions/upload-artifact@v5
      with:
        name: playwright-report
        path: playwright-report/
        retention-days: 7
```

### Playwright workers config change

```typescript
// playwright.config.ts - line 8
workers: process.env.CI ? 2 : undefined,
```

### Parallel jobs (remove `needs` from test, update build-and-e2e)

```yaml
# test job: remove "needs: [lint, typecheck]"
test:
  name: Vitest Unit Tests
  runs-on: ubuntu-latest
  # no needs -- runs in parallel with lint and typecheck
```

## Project Constraints (from CLAUDE.md)

- E2E tests: `pnpm exec playwright test`
- Type check: `pnpm exec tsc --noEmit`
- Lint: `pnpm run lint` (Biome)
- Build: `pnpm build`
- No dark mode
- Sanity env vars required for build (SSG fetches from CMS)

## Sources

### Primary (HIGH confidence)
- Direct analysis of `.github/workflows/ci.yml` (135 lines, 5 jobs)
- Direct analysis of `playwright.config.ts` (30 lines)
- Direct analysis of `package.json` scripts

### Secondary (MEDIUM confidence)
- GitHub Actions runner specs: ubuntu-latest upgraded to 4 vCPUs / 16GB RAM in late 2024 (verify if critical)
- Playwright webServer behavior from training data (well-documented, stable API)

## Metadata

**Confidence breakdown:**
- Pipeline restructuring: HIGH - straightforward GitHub Actions yaml changes
- Build+E2E merge: HIGH - webServer config already handles this; no code changes needed beyond yaml
- Playwright workers: HIGH - 2 workers is conservative on any runner spec (2 or 4 vCPU)
- Caching strategy: HIGH - current approach validated as sufficient for project size

**Research date:** 2026-03-24
**Valid until:** 2026-04-24 (stable domain, no fast-moving dependencies)
