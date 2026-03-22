# Phase 1: CI/CD + Infrastructure Foundation - Research

**Researched:** 2026-03-23
**Domain:** GitHub Actions CI/CD, testing infrastructure, quality tooling for Next.js 16
**Confidence:** HIGH

## Summary

This phase sets up a GitHub Actions CI pipeline with five quality gates (Biome lint, tsc, Vitest, next build, Playwright E2E), establishes Vitest unit testing, and creates a locale-aware 404 page. The core CI pipeline is straightforward -- the tools are mature and well-documented. Beyond the core pipeline, there are several free/low-cost GitHub integrations worth evaluating for a small team.

The research below covers both the required CI pipeline tooling AND the supplementary tools (bundle monitoring, performance CI, visual regression, dependency security, PR automation, code quality) that could be added now or later. The primary recommendation is: **keep the initial CI lean (5 gates only), add Dependabot immediately (zero effort), and defer everything else until after launch unless a specific pain point emerges.**

**Primary recommendation:** Implement the 5-gate CI pipeline, enable Dependabot, add Codecov for visibility. Skip bundle monitoring, Lighthouse CI, visual regression, SonarCloud, and PR automation bots -- they add overhead without proportional value for a 1-2 person team at this stage.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** CI triggers on `pull_request` to `main` only -- no triggers on feature branch pushes (saves Actions minutes)
- **D-02:** E2E tests (Playwright) run on every PR and on pushes to main -- not deferred to main-only
- **D-03:** Five jobs in dependency order: Biome lint -> tsc --noEmit -> Vitest unit tests -> next build -> Playwright E2E smoke
- **D-04:** GitHub branch protection enforced on `main` -- all CI status checks must pass before merge
- **D-05:** Quality gates only -- no deploy step in CI. Vercel's native GitHub integration handles preview deploys on PRs and production deploys on main merge
- **D-06:** Initial Vitest tests cover utilities + data layer: `cn()`, `getIcon()`, `getAlternateLanguages()`, structured-data helpers, `sanityFetch` (mocked), i18n routing config
- **D-07:** No component rendering tests in this phase
- **D-08:** No coverage thresholds enforced in CI -- track coverage for visibility only
- **D-09:** Site is deployed on Vercel with native GitHub integration active

### Claude's Discretion
- Vitest config details (jsdom vs happy-dom, setup files, path alias resolution)
- CI caching strategy (node_modules, .next/cache, Playwright browsers)
- Job dependency graph (parallel where possible, sequential where needed)
- 404 page design
- Whether to use `actions/cache` or native npm caching in setup-node

### Deferred Ideas (OUT OF SCOPE)
None
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| INFR-02 | Testing foundation -- Vitest + Testing Library covering critical paths | Vitest config, test patterns, CI integration |
| INFR-03 | CI/CD pipeline via GitHub Actions -- lint, typecheck, test, build | Core CI pipeline architecture, caching strategies, action versions |
| INFR-04 | Locale-aware 404 page within [locale] segment | Existing i18n patterns, not-found.tsx conventions |
</phase_requirements>

## Standard Stack

### Core CI/CD (Required for Phase 1)

| Tool | Version/Action | Purpose | Why Standard |
|------|---------------|---------|--------------|
| `actions/checkout` | v4 | Clone repo in CI | Official GitHub action, universal |
| `actions/setup-node` | v4 | Install Node.js + cache npm | Native `cache: 'npm'` eliminates need for separate cache action |
| `actions/cache` | v4 | Cache `.next/cache` and Playwright browsers | Complements setup-node for non-npm caches |
| Vitest | ^3.2.0 | Unit test runner | Native ESM, fastest with Next.js App Router, no babel config |
| `@vitejs/plugin-react` | ^4.5.0 | JSX transform for Vitest | Required for React component tests |
| Playwright | ^1.58.2 (already installed) | E2E tests | Already configured with 22 tests |

### Recommended Additions (Free, Low Effort)

| Tool | Type | Purpose | Setup Effort |
|------|------|---------|-------------|
| Dependabot | GitHub native | Automated dependency security alerts + version update PRs | Trivial -- single YAML file |
| Codecov | GitHub Action | Coverage visibility on PRs (comment with diff) | Trivial -- 3 lines in CI workflow |

### Evaluated but NOT Recommended for This Phase

| Tool | Category | Verdict | Reason |
|------|----------|---------|--------|
| hashicorp/nextjs-bundle-analysis | Bundle size | Skip | Moderate setup, first run fails by design, marginal value for 1-2 devs who know the codebase |
| size-limit | Bundle size | Skip | Better for libraries than apps; Next.js output structure makes config fiddly |
| Lighthouse CI | Performance | Skip | Vercel Speed Insights provides real user data for free; synthetic Lighthouse in CI is redundant |
| Percy | Visual regression | Skip | 5K screenshots/mo free tier is generous, but setup + maintenance overhead not justified pre-launch |
| Playwright visual comparisons | Visual regression | Defer | Built-in `toHaveScreenshot()` is free, but flaky across OS/rendering differences in CI vs local |
| SonarCloud | Code quality | Skip | Biome already covers linting; SonarCloud adds duplication/complexity metrics that are noise for a small codebase |
| CodeClimate | Code quality | Skip | Similar to SonarCloud -- overhead exceeds value at this scale |
| actions/labeler | PR automation | Skip | With 1-2 devs, manual labeling is faster than configuring label rules |
| actions/stale | PR automation | Skip | PRs don't go stale with 1-2 active devs |
| Socket.dev | Supply chain security | Defer | More relevant when adding unfamiliar dependencies; Dependabot covers known CVEs |

## Architecture Patterns

### CI Pipeline Architecture

The pipeline follows D-03 with dependency ordering. Jobs that can run in parallel should, with `needs:` for sequential dependencies.

```
Biome lint ----\
                +---> Vitest unit tests ---> next build ---> Playwright E2E
tsc --noEmit --/
```

Lint and typecheck run in parallel (no dependency between them). Vitest depends on both passing. Build depends on Vitest. Playwright depends on build (needs the `.next` output).

### Caching Strategy

Three cache layers to minimize CI time:

1. **npm dependencies** -- Use `actions/setup-node` with `cache: 'npm'` (simplest, no separate cache action needed)
2. **Next.js build cache** -- Use `actions/cache` on `.next/cache` with a hash of `package-lock.json` as the key
3. **Playwright browsers** -- Use `actions/cache` on `~/.cache/ms-playwright` to avoid re-downloading Chromium on every run (~180MB)

### Recommended: `setup-node` cache vs `actions/cache`

Use `setup-node` with `cache: 'npm'` for node_modules. This is simpler than a standalone `actions/cache` step and handles cache invalidation automatically based on `package-lock.json`. Reserve `actions/cache` for non-npm caches (.next/cache, Playwright).

### Anti-Patterns to Avoid
- **Running `npm install` without cache** -- Adds 30-60 seconds per job; always cache
- **E2E without build artifacts** -- Don't rebuild for Playwright; reuse `.next` output from the build job via `actions/upload-artifact` and `actions/download-artifact`
- **Storing secrets in workflow files** -- Use GitHub repository secrets for `SANITY_PROJECT_ID`, `SANITY_DATASET`, etc.
- **Running all jobs sequentially** -- Lint and typecheck are independent; parallelize them

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Dependency vulnerability alerts | Manual npm audit in CI | Dependabot (native GitHub) | Zero maintenance, automatic PRs, advisory database |
| Coverage reporting on PRs | Custom coverage comment script | Codecov action or `vitest --coverage` with GitHub Actions summary | Codecov is free for open source and private repos with generous limits |
| Next.js build caching in CI | Manual `.next/cache` management | `actions/cache` with hash key | Automatic invalidation, shared across jobs |
| Playwright browser installation | `npx playwright install` every run | Cache `~/.cache/ms-playwright` | Saves 30-45 seconds per E2E run |

## Tool-by-Tool Analysis

### 1. Bundle Size Monitoring

**hashicorp/nextjs-bundle-analysis** (GitHub Action)
- **What:** Compares Next.js page-level bundle sizes between base branch and PR, comments a table on the PR
- **Free tier:** Completely free (open source GitHub Action)
- **Setup:** Moderate -- requires `next.config.js` change to enable `experimental.outputFileTracing`, initial run fails (needs baseline on main first), config stored in `package.json`
- **Worth it for 1-2 devs?** No. You already know what you're importing. Bundle regressions are rare in a content site. When they happen, you'll notice in Vercel's build output.
- **Next.js benefit:** Purpose-built for Next.js page bundles

**size-limit** (npm package + GitHub Action)
- **What:** Measures the real cost (size + parse time) of running your JS and blocks PRs that exceed thresholds
- **Free tier:** Completely free (open source)
- **Setup:** Moderate -- config in `.size-limit.js`, GitHub Action via `andresz1/size-limit-action@v2`
- **Worth it for 1-2 devs?** No. Designed for library authors more than app developers. Next.js output file structure makes specifying targets awkward.

**bundlewatch** (npm package + service)
- **What:** Watches file sizes in your build output and blocks PRs when they exceed configured maximums
- **Free tier:** Free for open source; private repos need a BUNDLEWATCH_GITHUB_TOKEN from their service
- **Setup:** Moderate -- requires service token, config in package.json
- **Worth it for 1-2 devs?** No. Same reasoning as above.

**Recommendation:** Skip all bundle monitoring. Vercel shows bundle size in its build output. If bundle size becomes a concern post-launch, add hashicorp/nextjs-bundle-analysis -- it's the most Next.js-native option.

### 2. Lighthouse / Performance CI

**Lighthouse CI (LHCI)** via `treosh/lighthouse-ci-action`
- **What:** Runs Lighthouse audits against your deployed preview URL or local dev server, comments scores on PRs
- **Free tier:** Completely free (open source). Optional: paid Lighthouse CI Server for historical tracking.
- **Setup:** Moderate to complex -- needs either a running server in CI (add `next start` step) or Vercel preview URL. Requires `lighthouserc.js` config. LHCI GitHub App for PR comments.
- **Worth it for 1-2 devs?** No. Vercel already provides Speed Insights with real user Core Web Vitals data (free on Hobby plan). Synthetic Lighthouse scores in CI are less accurate than real user data and add 60-90 seconds to CI runs.
- **Next.js benefit:** Can test SSR pages, but requires a running server -- not just static files

**Vercel Speed Insights** (already available)
- **What:** Real user monitoring for Core Web Vitals (LCP, FID, CLS, TTFB, FCP) on every deployment
- **Free tier:** Included in Vercel Hobby plan
- **Setup:** Trivial -- add `<SpeedInsights />` component from `@vercel/speed-insights`
- **Worth it?** Yes, but this is a Vercel feature, not a CI feature. Add the component in a later phase when optimizing performance.

**Recommendation:** Skip Lighthouse CI. Use Vercel Speed Insights for real user performance data. It is more accurate and requires zero CI configuration.

### 3. Visual Regression Testing

**Playwright built-in visual comparisons**
- **What:** `expect(page).toHaveScreenshot()` compares screenshots pixel-by-pixel against committed baseline images
- **Free tier:** Completely free (built into Playwright)
- **Setup:** Trivial to start, but maintenance is the cost -- baseline images must be generated on the same OS/renderer as CI (Linux Chromium). Local macOS screenshots will differ. Requires committing ~100KB+ PNG files per test.
- **Worth it for 1-2 devs?** Not yet. High false-positive rate from font rendering differences, anti-aliasing, and subpixel variations across environments. Best added when the design is stable and you want to catch regressions in a mature UI.
- **Next.js benefit:** Tests the actual rendered page, including SSR output

**Percy** (by BrowserStack)
- **What:** Cloud-based visual testing service that renders snapshots in consistent browsers and shows visual diffs in a dashboard
- **Free tier:** 5,000 screenshots/month (enough for ~80 builds with 60 screenshots each)
- **Setup:** Moderate -- `@percy/playwright` package, `PERCY_TOKEN` env var, Percy GitHub App
- **Worth it for 1-2 devs?** Not at this stage. The setup and dashboard management overhead is not justified until the design is stable and you're protecting it against regressions.

**Chromatic** (by Storybook team)
- **What:** Visual regression testing tied to Storybook
- **Free tier:** 5,000 snapshots/month
- **Worth it?** No. Requires Storybook, which is not in the stack and is explicitly listed as "not needed at launch" in the stack research.

**Recommendation:** Skip visual regression testing entirely for now. The design is actively evolving through Phases 2-7. Visual regression testing becomes valuable only when the UI is stable and you need to prevent accidental regressions. Revisit after Phase 7 (final polish).

### 4. Dependency Security

**GitHub Dependabot** (native)
- **What:** Scans dependencies for known vulnerabilities, opens PRs to update vulnerable packages, optionally keeps all dependencies up to date
- **Free tier:** Completely free for all GitHub repos (public and private)
- **Setup:** Trivial -- create `.github/dependabot.yml` with ~10 lines of config
- **Worth it for 1-2 devs?** Absolutely yes. Zero ongoing maintenance. Alerts are passive until you act on them. Version update PRs are optional but helpful.
- **Next.js benefit:** Catches outdated Next.js versions with security patches

**Socket.dev** (GitHub App)
- **What:** Behavioral analysis of npm packages -- detects malicious code, typosquatting, and supply chain attacks by inspecting what packages actually do (network calls, filesystem access, shell execution)
- **Free tier:** Free for open source projects. Private repos: limited free tier, paid plans for teams.
- **Setup:** Trivial -- install the GitHub App, it automatically comments on PRs with dependency changes
- **Worth it for 1-2 devs?** Not yet. Dependabot covers known CVEs. Socket adds value when you're evaluating unfamiliar packages or concerned about supply chain attacks. The project's dependencies are well-known, established packages.

**Snyk** (GitHub integration)
- **What:** SCA (Software Composition Analysis) with deeper vulnerability database and fix recommendations
- **Free tier:** Free for individual developers (limited scans/month)
- **Setup:** Moderate -- GitHub App or CLI integration
- **Worth it for 1-2 devs?** No. Dependabot is sufficient. Snyk adds noise with its own dashboard and duplicate alerts.

**Recommendation:** Enable Dependabot immediately. It's the highest-value, lowest-effort security tool. Skip Socket.dev and Snyk.

### 5. PR Automation

**actions/labeler** (official GitHub Action)
- **What:** Auto-labels PRs based on which files changed (e.g., `src/sanity/**` -> `cms` label, `e2e/**` -> `testing` label)
- **Free tier:** Completely free
- **Setup:** Trivial -- `.github/labeler.yml` config file
- **Worth it for 1-2 devs?** No. With 1-2 devs, you know what every PR touches. Labels help larger teams triage; here they'd be decoration.

**actions/stale** (official GitHub Action)
- **What:** Automatically marks issues and PRs as stale after N days of inactivity, closes them after another N days
- **Free tier:** Completely free
- **Setup:** Trivial
- **Worth it for 1-2 devs?** No. PRs don't go stale when the same person opens and reviews them. This is for teams with a PR backlog.

**Recommendation:** Skip all PR automation. These tools solve problems that don't exist at this team size.

### 6. Code Quality Beyond Linting

**SonarCloud** (SonarQube Cloud)
- **What:** Static analysis for bugs, code smells, security vulnerabilities, and code duplication. Provides a quality gate that can block PRs.
- **Free tier:** Free for open source. Private repos: 5 users, 50K lines of code.
- **Setup:** Moderate -- GitHub App, `sonar-project.properties` config, CI step to run scanner
- **Worth it for 1-2 devs?** No. Biome already handles linting and formatting. SonarCloud's additional value (duplication detection, complexity metrics, security rules) overlaps with TypeScript strict mode + Biome. The dashboard is another thing to check.

**Codecov** (coverage reporting)
- **What:** Collects test coverage reports, comments coverage diff on PRs, tracks coverage trends over time
- **Free tier:** Free for open source. Private repos: free for up to 5 users.
- **Setup:** Trivial -- `codecov/codecov-action@v5` in CI, Vitest generates coverage report
- **Worth it for 1-2 devs?** Yes, marginally. D-08 says "track coverage for visibility only" -- Codecov does exactly this with near-zero effort. The PR comment showing which lines are untested is useful during code review.
- **Alternative:** Skip Codecov and just use `vitest --coverage` output in CI logs. Simpler, no external service.

**Recommendation:** Consider Codecov for coverage visibility (aligns with D-08). Skip SonarCloud, CodeClimate, and Codacy -- Biome + TypeScript strict mode cover this ground.

### 7. Other Commonly Used Actions

**`actions/upload-artifact` / `actions/download-artifact`** (v4)
- **What:** Share files between CI jobs (e.g., `.next` build output from build job to Playwright job)
- **Free tier:** Free (included in GitHub Actions)
- **Setup:** Trivial
- **Worth it?** Yes -- essential for the pipeline architecture. Without it, the Playwright job would need to rebuild Next.js.

**`dorny/paths-filter`**
- **What:** Conditionally skip CI jobs based on which files changed (e.g., skip E2E if only markdown files changed)
- **Free tier:** Free
- **Setup:** Trivial
- **Worth it?** Maybe later. Saves CI minutes when PRs only touch docs or config. Not critical for initial setup.

## Common Pitfalls

### Pitfall 1: Playwright CI Flakiness
**What goes wrong:** E2E tests pass locally but fail intermittently in CI due to timing issues, slower CI runners, or different rendering
**Why it happens:** GitHub Actions runners are shared VMs with variable performance; Next.js dev server startup time varies
**How to avoid:** Use `webServer` config in `playwright.config.ts` with `reuseExistingServer: false` in CI. Use `next start` (production server) not `next dev` in CI. Add reasonable timeouts. Run only Chromium (not webkit/firefox).
**Warning signs:** Tests that pass on retry but fail on first run

### Pitfall 2: Secrets Not Available in PR from Forks
**What goes wrong:** CI fails on external contributor PRs because secrets (SANITY_PROJECT_ID, etc.) are not available
**Why it happens:** GitHub doesn't expose secrets to workflows triggered by PRs from forks (security measure)
**How to avoid:** For this project (private repo, 1-2 devs), this is unlikely. If it becomes relevant, use `pull_request_target` trigger (carefully -- security implications) or mock external dependencies in CI.
**Warning signs:** CI passing for maintainer PRs but failing for contributor PRs

### Pitfall 3: Next.js Build Requiring Sanity Credentials
**What goes wrong:** `next build` fails in CI because it can't fetch data from Sanity during static generation
**Why it happens:** `generateStaticParams()` and page components fetch from Sanity at build time; without credentials, these fail
**How to avoid:** Add `SANITY_PROJECT_ID`, `SANITY_DATASET`, and optionally `SANITY_API_TOKEN` as GitHub repository secrets. The Sanity client in the codebase already handles missing config gracefully (`isSanityConfigured` check), but build-time data fetching still needs the project ID and dataset.
**Warning signs:** Build job failing with "Sanity client not configured" errors

### Pitfall 4: CI Cache Bloat
**What goes wrong:** CI gets slower over time as caches grow stale or accumulate old versions
**Why it happens:** Default cache keys that don't change when dependencies update
**How to avoid:** Use `hashFiles('**/package-lock.json')` in cache keys. GitHub automatically evicts caches older than 7 days or when the 10GB repo limit is reached.
**Warning signs:** Cache restore taking longer than fresh install

### Pitfall 5: Vitest Path Alias Resolution
**What goes wrong:** Vitest can't resolve `@/` imports that work fine in Next.js
**Why it happens:** Vitest uses its own module resolution, not Next.js's. The `@/*` path alias in `tsconfig.json` needs to be mirrored in `vitest.config.ts`
**How to avoid:** Add `resolve.alias` in vitest config: `{ '@': path.resolve(__dirname, './src') }`
**Warning signs:** "Cannot find module '@/lib/utils'" errors in test runs

### Pitfall 6: Dependabot PR Noise
**What goes wrong:** Dependabot opens 10+ PRs per week for minor version bumps, creating alert fatigue
**Why it happens:** Default config updates all dependencies weekly
**How to avoid:** Configure `dependabot.yml` with `open-pull-requests-limit: 5`, group related updates (e.g., all `@radix-ui/*` in one PR), set schedule to monthly for non-security updates. Keep security updates on immediate.
**Warning signs:** Dozens of open Dependabot PRs that nobody reviews

## Code Examples

### Dependabot Configuration
```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 5
    groups:
      radix-ui:
        patterns:
          - "radix-ui*"
          - "@radix-ui/*"
      sanity:
        patterns:
          - "sanity*"
          - "@sanity/*"
          - "next-sanity"
      testing:
        patterns:
          - "vitest*"
          - "@vitejs/*"
          - "@testing-library/*"
          - "@playwright/*"
```

### Codecov Integration (if added)
```yaml
# In CI workflow, after Vitest job:
- name: Upload coverage to Codecov
  uses: codecov/codecov-action@v5
  with:
    files: ./coverage/lcov.info
    fail_ci_if_error: false  # D-08: visibility only, don't block
```

### Artifact Sharing Between Jobs
```yaml
# In build job:
- name: Upload build artifacts
  uses: actions/upload-artifact@v4
  with:
    name: nextjs-build
    path: .next
    retention-days: 1

# In Playwright job:
- name: Download build artifacts
  uses: actions/download-artifact@v4
  with:
    name: nextjs-build
    path: .next
```

### Playwright Browser Caching
```yaml
- name: Cache Playwright browsers
  uses: actions/cache@v4
  with:
    path: ~/.cache/ms-playwright
    key: playwright-${{ runner.os }}-${{ hashFiles('**/package-lock.json') }}

- name: Install Playwright browsers
  run: npx playwright install --with-deps chromium
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `actions/cache` for npm | `setup-node` with `cache: 'npm'` | 2023 (setup-node v4) | Eliminates separate cache step for node_modules |
| Upload/download artifact v3 | Upload/download artifact v4 | 2024 | Faster, better compression, artifact isolation between workflows |
| Codecov v3 | Codecov v5 | 2025 | Tokenless uploads for public repos, improved PR comments |
| Dependabot v1 | Dependabot v2 with groups | 2023+ | Grouped updates reduce PR noise significantly |
| Jest for Next.js | Vitest | 2024+ | No babel config, native ESM, 5-10x faster cold starts |

## Open Questions

1. **Codecov: add now or later?**
   - What we know: D-08 says track coverage for visibility only. Codecov does this well with near-zero setup.
   - What's unclear: Whether the team wants yet another external service (GitHub App) at this stage.
   - Recommendation: Add it -- the setup is 3 lines and it surfaces useful info during code review. Can always remove later.

2. **Vercel Speed Insights: add in this phase?**
   - What we know: It's a React component `<SpeedInsights />` from `@vercel/speed-insights`, gives real user Core Web Vitals.
   - What's unclear: Whether this belongs in the CI/infrastructure phase or a later performance phase.
   - Recommendation: Defer to Phase 2 or later. It's not a CI tool -- it's a runtime monitoring component.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest ^3.2.0 (being set up in this phase) |
| Config file | `vitest.config.ts` (Wave 0 -- needs creation) |
| Quick run command | `npx vitest run` |
| Full suite command | `npx vitest run && npx playwright test` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| INFR-02 | Vitest runs and passes | unit | `npx vitest run` | Wave 0 |
| INFR-02 | cn() utility works correctly | unit | `npx vitest run src/lib/__tests__/utils.test.ts` | Wave 0 |
| INFR-02 | sanityFetch mocked correctly | unit | `npx vitest run src/sanity/lib/__tests__/fetch.test.ts` | Wave 0 |
| INFR-03 | CI pipeline passes all 5 gates | integration | Manual -- push PR and verify GitHub checks | manual-only (CI meta-test) |
| INFR-03 | Branch protection blocks failing PRs | integration | Manual -- verify in GitHub settings | manual-only |
| INFR-04 | 404 page renders in correct locale | e2e | `npx playwright test e2e/not-found.spec.ts` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run`
- **Per wave merge:** `npx vitest run && npx playwright test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `vitest.config.ts` -- framework configuration with path aliases
- [ ] `src/lib/__tests__/utils.test.ts` -- covers INFR-02 (cn utility)
- [ ] `src/sanity/lib/__tests__/fetch.test.ts` -- covers INFR-02 (sanityFetch)
- [ ] `e2e/not-found.spec.ts` -- covers INFR-04 (locale-aware 404)
- [ ] Framework install: `npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/user-event @testing-library/jest-dom msw`

## Project Constraints (from CLAUDE.md)

- Use Biome (not ESLint) for linting/formatting
- `npm run lint` runs `biome check src/`
- TypeScript strict mode enabled
- `@/*` path alias maps to `./src/*`
- All pages must call `setRequestLocale(locale)` before rendering
- Use `Link`, `useRouter`, `usePathname` from `@/i18n/navigation`
- Translation files in `messages/{locale}.json`
- No dark mode styles
- Playwright already installed with Chromium; config at `playwright.config.ts`
- Vercel handles deployment (no deploy step in CI)
- No Claude co-authoring or attribution in git commit messages

## Sources

### Primary (HIGH confidence)
- CONTEXT.md (01-CONTEXT.md) -- locked decisions D-01 through D-09
- ROADMAP.md -- Phase 1 plans 1.1, 1.2, 1.3 with success criteria
- REQUIREMENTS.md -- INFR-02, INFR-03, INFR-04 definitions
- package.json -- current dependency versions verified
- GitHub Actions official docs -- action versions (checkout@v4, setup-node@v4, cache@v4, upload-artifact@v4)

### Secondary (MEDIUM confidence)
- hashicorp/nextjs-bundle-analysis GitHub repo -- setup process, limitations
- Vercel Speed Insights docs -- feature set, free tier inclusion
- Dependabot docs -- configuration options, grouping syntax
- Codecov docs -- v5 action, free tier for private repos (5 users)
- Percy pricing page -- 5K screenshots/month free tier
- SonarCloud signup -- free tier: 5 users, 50K private LOC
- Socket.dev -- free for open source, behavioral analysis features

### Tertiary (LOW confidence)
- Bundle monitoring tool comparison -- based on community adoption patterns, not direct testing

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- GitHub Actions, Vitest, Playwright are well-documented and verified against project config
- Architecture: HIGH -- CI pipeline pattern is standard; caching strategies verified against official docs
- Pitfalls: HIGH -- common issues documented from official troubleshooting guides and community reports
- Tool evaluations: MEDIUM -- pricing/free tiers verified via web search but may change; recommendations based on team size assessment

**Research date:** 2026-03-23
**Valid until:** 2026-04-23 (stable domain -- GitHub Actions, CI tools change slowly)
