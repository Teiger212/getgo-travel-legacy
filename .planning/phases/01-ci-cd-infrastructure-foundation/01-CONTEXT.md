# Phase 1: CI/CD + Infrastructure Foundation - Context

**Gathered:** 2026-03-23
**Status:** Ready for planning

<domain>
## Phase Boundary

Set up GitHub Actions CI pipeline with quality gates (Biome lint, TypeScript type-check, Vitest unit tests, Next.js build, Playwright E2E), establish initial Vitest unit test coverage for utilities and data layer, and create a locale-aware 404 page. This is the safety net that prevents regressions in all subsequent phases.

</domain>

<decisions>
## Implementation Decisions

### CI Pipeline Gates
- **D-01:** CI triggers on `pull_request` to `main` only — no triggers on feature branch pushes (saves Actions minutes)
- **D-02:** E2E tests (Playwright) run on every PR and on pushes to main — not deferred to main-only
- **D-03:** Five jobs in dependency order: Biome lint -> tsc --noEmit -> Vitest unit tests -> next build -> Playwright E2E smoke
- **D-04:** GitHub branch protection enforced on `main` — all CI status checks must pass before merge
- **D-05:** Quality gates only — no deploy step in CI. Vercel's native GitHub integration handles preview deploys on PRs and production deploys on main merge

### Unit Test Scope
- **D-06:** Initial Vitest tests cover utilities + data layer: `cn()`, `getIcon()`, `getAlternateLanguages()`, structured-data helpers, `sanityFetch` (mocked), i18n routing config
- **D-07:** No component rendering tests in this phase — React 19 + next-intl provider mocking adds complexity better deferred until coverage is substantial
- **D-08:** No coverage thresholds enforced in CI — track coverage for visibility only. Thresholds added in a later phase when test count is meaningful

### Deployment
- **D-09:** Site is deployed on Vercel with native GitHub integration active — CI focuses purely on quality gates

### CI Tooling (from research)
- **D-10:** Add Dependabot config (`.github/dependabot.yml`) for automatic dependency vulnerability alerts and update PRs — zero maintenance, free
- **D-11:** Add Codecov integration for coverage visibility on PRs — free for small teams, aligns with D-08 (track but don't enforce)
- **D-12:** Use `actions/upload-artifact` to share `.next` build output from the build job to the Playwright E2E job — avoids rebuilding Next.js twice in CI

### Claude's Discretion
- Vitest config details (jsdom vs happy-dom, setup files, path alias resolution)
- CI caching strategy (node_modules, .next/cache, Playwright browsers)
- Job dependency graph (parallel where possible, sequential where needed)
- 404 page design — minimal translated message with navigation back to home, following existing page patterns
- Whether to use `actions/cache` or native npm caching in setup-node

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase Scope
- `.planning/ROADMAP.md` — Phase 1 plans 1.1, 1.2, 1.3 with full descriptions and success criteria
- `.planning/REQUIREMENTS.md` — INFR-02, INFR-03, INFR-04 requirement definitions

### Existing Test Infrastructure
- `playwright.config.ts` — Already configured: Chromium only, `e2e/` test dir, webServer auto-start on port 3000
- `e2e/smoke.spec.ts`, `e2e/navigation.spec.ts`, `e2e/seo.spec.ts` — 22 existing E2E tests (from quick task 260322-whq)

### Codebase Context
- `.planning/codebase/TESTING.md` — Current testing state analysis with Vitest setup recommendations
- `.planning/codebase/CONVENTIONS.md` — Biome config, TypeScript settings, code style rules

### Research
- `.planning/phases/01-ci-cd-infrastructure-foundation/01-RESEARCH.md` — CI/CD tool evaluation (Dependabot, Codecov, artifact sharing, and tools evaluated but skipped)

### Prior Phase Context
- `.planning/phases/00-code-quality-sweep/00-CONTEXT.md` — Phase 0 decisions (Biome as linter, i18n navigation patterns, ISR strategy)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `playwright.config.ts` — Fully configured, no changes needed for E2E
- 3 E2E spec files (22 tests) — Already passing, CI just needs to run them
- `npm run lint` script — Biome check on `src/`, ready for CI
- `biome.json` — Linter/formatter config already established

### Established Patterns
- `setRequestLocale(locale)` required in every page component — 404 page must follow
- `getTranslations("namespace")` for server component i18n — 404 page uses this
- Page files in `src/app/[locale]/(site)/` — 404 goes here as `not-found.tsx`
- `src/app/not-found.tsx` exists at root level — locale-aware version supplements it

### Integration Points
- `.github/workflows/ci.yml` — New file, no existing CI config
- `.github/dependabot.yml` — New file for dependency update automation
- `package.json` scripts — Need `test`, `test:coverage`, `test:e2e` scripts added
- `vitest.config.ts` — New file, needs `@/*` path alias to match `tsconfig.json`
- `messages/{locale}.json` — Need `notFound` namespace translations for all 5 locales
- GitHub repo settings — Branch protection rules on `main`

</code_context>

<specifics>
## Specific Ideas

No specific requirements — standard CI/CD and testing setup. User wants the safety net in place before feature work begins.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-ci-cd-infrastructure-foundation*
*Context gathered: 2026-03-23*
