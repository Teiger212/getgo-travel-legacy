# Testing Patterns

**Analysis Date:** 2026-04-30

## Test Stack Overview

Two test runners. Two layers.

| Layer | Tool | Config | Scope |
|-------|------|--------|-------|
| Unit / component | Vitest 4.1.5 | `vitest.config.ts` | `src/**/*.test.{ts,tsx}`, `scripts/**`, `tests/**` |
| E2E | Playwright 1.59 | `playwright.config.ts` | `e2e/*.spec.ts` |

## Vitest Setup

**Config:** `vitest.config.ts`
```ts
{
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  test: {
    environment: "node",            // jsdom is opt-in per file
    globals: true,                  // describe/it/expect available without import (still imported in practice)
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts", "tests/**/*.test.ts"],
    coverage: {
      provider: "v8",               // @vitest/coverage-v8
      reporter: ["text", "lcov"],
      reportsDirectory: "./coverage",
    },
  },
}
```

**Setup file:** `vitest.setup.ts`
```ts
import "@testing-library/jest-dom/vitest"
```
Adds matchers like `toBeInTheDocument()` and `toHaveAttribute()`.

**Default environment is `node`.** Component tests opt into jsdom with a per-file directive at the top:
```ts
// @vitest-environment jsdom
```
See `src/components/shortlist/save-button.test.tsx:1`.

**Note:** `package.json` lists `jsdom: ^29.1.0` as a devDep, even though the global default is `"node"`. jsdom is loaded per-file via the directive above.

## Run Commands

```bash
pnpm test               # vitest run — single pass (used in CI)
pnpm test:watch         # vitest — watch mode
pnpm test:coverage      # vitest run --coverage → ./coverage/lcov.info
pnpm exec playwright test                        # E2E (needs dev or prod server up)
pnpm exec playwright test e2e/smoke.spec.ts      # single E2E spec
```

## Test File Layout

**Two colocation conventions, both accepted:**

1. **Adjacent file** — `foo.ts` + `foo.test.ts` in the same folder (preferred for new code):
   - `src/lib/phone.ts` ↔ `src/lib/phone.test.ts`
   - `src/lib/chatwoot.ts` ↔ `src/lib/chatwoot.test.ts`
   - `src/components/shortlist/save-button.tsx` ↔ `src/components/shortlist/save-button.test.tsx`
   - `src/app/actions/contact.ts` ↔ `src/app/actions/contact.test.ts`

2. **`__tests__/` subfolder** (legacy in some areas):
   - `src/lib/__tests__/utils.test.ts`
   - `src/lib/__tests__/structured-data.test.ts`
   - `src/sanity/lib/__tests__/fetch.test.ts`
   - `src/i18n/__tests__/config.test.ts`
   - `src/hooks/__tests__/cruise-filters.test.ts`

3. **Top-level cross-cutting tests** in `tests/`:
   - `tests/i18n-parity.test.ts` — message-file shape parity (currently asserts `shortlist.*` namespace only)

## Test Inventory (2026-04-30)

**Vitest test files: 38 total**

By area:
- `src/lib/__tests__/` (12): `utils`, `utils-getLqip`, `reading-time`, `i18n-metadata`, `sanity-mappers`, `structured-data`, `tour-filter-helpers`, `cruise-filter-helpers`, `contact-inquiry`, `contact-schema`, `attribution`, `icon-map`
- `src/lib/` (5 colocated): `chatwoot.test.ts`, `phone.test.ts`, `n8n-contracts.test.ts`, `staff-auth.test.ts`, `shortlist-email.test.ts`
- `src/lib/shortlist/` (2): `email-skip-check.test.ts`, `storage.test.ts`
- `src/lib/analytics/` (1): `events.test.ts`
- `src/i18n/__tests__/config.test.ts`
- `src/sanity/lib/__tests__/fetch.test.ts`
- `src/app/actions/` (3): `shortlist.test.ts`, `walk-in.test.ts`, `contact.test.ts`
- `src/app/api/shortlist/` (2): `click/route.test.ts`, `unsubscribe/route.test.ts`
- `src/components/shortlist/` (3): `save-button.test.tsx`, `shortlist-email-form.test.tsx`, `shortlist-drawer.test.tsx`
- `src/components/shared/related-guides-section.test.tsx`
- `src/components/guides/guide-grid.test.tsx`
- `src/emails/` (2): `shortlist-comparison.test.tsx`, `shortlist-nurture.test.tsx`
- `src/hooks/use-shortlist.test.tsx`
- `src/hooks/__tests__/cruise-filters.test.ts`
- `scripts/cleanup-markdown-artifacts.test.ts`
- `tests/i18n-parity.test.ts`

## Coverage Gaps

Bands of the codebase with thin or zero unit coverage:

| Area | Test Coverage |
|------|---------------|
| `src/components/ui/` (shadcn primitives) | 0 — intentional, vendored |
| `src/components/home/` (HeroSection, WhyChoose, Testimonials, HomeCta) | 0 |
| `src/components/cruise/` (5 components) | 0 |
| `src/components/tour/` | 0 |
| `src/components/blog/`, `src/components/about/`, `src/components/explore/`, `src/components/hero/` | 0 |
| `src/app/[locale]/**/page.tsx` (19 routes) | 0 — covered by E2E only |
| `src/app/[locale]/**/opengraph-image.tsx` | 0 |
| `src/sanity/schemas/**` (Studio schemas) | 0 |

**The shortlist subsystem is the most-tested vertical** (drawer, save button, email form, hooks, server actions, API routes, email templates).

## Component Test Pattern

**Canonical example:** `src/components/shortlist/save-button.test.tsx`
```ts
// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string, vars?: Record<string, string>) => { /* ... */ },
}))

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/cruises",
}))

beforeEach(() => {
  localStorage.clear()
  trackShortlistSave.mockReset()
})

afterEach(() => {
  localStorage.clear()
})
```

**Conventions:**
- Always `import` `describe/it/expect/vi` explicitly (despite `globals: true`) — keeps editor jump-to-def working.
- Mock `next-intl`, `@/i18n/navigation`, and analytics modules at the top of the file.
- `localStorage.clear()` in `beforeEach`/`afterEach` for any test that touches the shortlist store.
- Prefer `userEvent` over `fireEvent` for clicks, typing, focus.
- Use `screen.getByRole` / `getByText` over `container.querySelector` where possible.

## Server Action / API Test Pattern

**Canonical example:** `src/app/actions/shortlist.test.ts`
```ts
vi.mock("@emailcheck/email-validator-js", () => ({ /* ... */ }))
vi.mock("@/lib/contact-inquiry", () => ({ /* ... */ }))
vi.mock("resend", () => ({ /* ... */ }))
vi.mock("@/sanity/lib/client", () => ({ /* ... */ }))
vi.mock("@/lib/shortlist-email", () => ({ /* ... */ }))
vi.mock("next/headers", () => ({ /* ... */ }))
```

Mock everything that touches the network or Next.js request scope. `next/headers`, `resend`, Sanity client, Twenty CRM, Anthropic SDK, etc.

## Mocking

**Tool:** `vi.mock`, `vi.fn`, `vi.spyOn` from Vitest.

**Rules of thumb:**
- **Mock:** Resend, Sanity client, Twenty CRM, Chatwoot, Anthropic SDK, `next/headers`, analytics events, `@/i18n/navigation`, `next-intl`
- **Don't mock:** pure utilities (`cn`, `formatDuration`, `readMultiParam`), Zod schemas, helpers under test
- **Reset between tests:** `beforeEach(() => { mockFn.mockReset() })` — see save-button test for the pattern

## Playwright (E2E)

**Config:** `playwright.config.ts`
```ts
{
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 4 : undefined,
  reporter: "list",
  timeout: 30_000,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "Desktop Chrome", use: { ...devices["Desktop Chrome"] } },
  ],
}
```

**Single browser project:** Desktop Chrome only. No mobile-emulation project — mobile-specific behavior is tested via viewport-aware specs (`e2e/mobile.spec.ts`) inside the same project.

**Local dev:** if `PLAYWRIGHT_BASE_URL` is unset, Playwright spawns a `webServer` on port 3000 (`pnpm dev` locally, `pnpm start` in CI) with a 120s timeout.

**CI mode:** points `PLAYWRIGHT_BASE_URL` at the Vercel preview URL — no local server.

**Reduced motion** is forced in every browser context — animations resolve instantly, makes reveals deterministic.

## E2E Spec Inventory (`e2e/`)

19 specs:
- `smoke.spec.ts` — homepage / cruises / tours / blog / explore HTTP 200 + visible main + page errors
- `navigation.spec.ts` — header/footer links across locales
- `i18n.spec.ts` — locale switching, hreflang
- `seo.spec.ts` — canonical, og, json-ld
- `cruise-filters.spec.ts`, `tour-grid.spec.ts`, `blog-filters.spec.ts` — listing-page filtering
- `contact-form.spec.ts`, `contact-prefill.spec.ts` — contact inquiry happy path + URL prefill
- `faq.spec.ts`, `guides.spec.ts`, `homepage-reviews.spec.ts`
- `hero-guided-selector.spec.ts` — homepage hero CTA flow
- `image-gallery.spec.ts` — cruise/tour gallery interactions
- `mobile.spec.ts` — sticky CTA, mobile sheet behaviors
- `not-found.spec.ts`
- `shortlist-flow.spec.ts`, `shortlist-persistence.spec.ts`, `shortlist-save.spec.ts` — shortlist save / drawer / email flow

**Pattern (`e2e/smoke.spec.ts`):**
```ts
test.beforeEach(async ({ page }) => {
  pageErrors = []
  page.on("pageerror", (error) => pageErrors.push(error))
})
test.afterEach(async () => {
  expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
})
```
JS errors fail the test even if the assertion passes — guards against silent regressions.

## Pre-Commit Hooks (Husky)

`package.json` `prepare: husky` wires Husky on install. Hooks live in `.husky/`.

**`.husky/pre-commit`:**
```sh
pnpm exec lint-staged
```

**`lint-staged` config (`package.json`):**
```json
"lint-staged": {
  "*.{ts,tsx,js,jsx,json,css}": [
    "biome check --write --no-errors-on-unmatched"
  ]
}
```
**Note:** the documented "Biome (errors) + tsc --noEmit on staged files" is **not** the current state. lint-staged runs Biome with `--write` (autofix everything biome can) but does NOT run `tsc`. Type-checking happens at pre-push instead.

**`.husky/pre-push`:**
```sh
pnpm exec tsc --noEmit
pnpm exec biome check --diagnostic-level=error src/
```
Catches errors before they leave the laptop. Failures block push.

**`.husky/post-commit`:**
```sh
# Warn when CJK translation files change — OG subset fonts need regeneration
changed=$(git diff --name-only HEAD~1 HEAD 2>/dev/null | grep -E "^messages/(zh|ko|ja)\.json$")
if [ -n "$changed" ]; then
  echo "  CJK translations changed. OG fonts may be stale."
  echo "  Regenerate and commit:"
  echo "    python3 scripts/subset-og-fonts.py"
  echo "    git add public/fonts/og/noto-sans-*.woff2"
fi
```
Advisory only — does not block.

## CI (`.github/workflows/ci.yml`)

**Trigger:** `pull_request` into `main`, with `paths-ignore: ["**/*.md", ".planning/**", ".claude/**", "docs/**", ".gitignore", "LICENSE"]` — docs-only PRs skip CI.

**Concurrency:** `${{ github.workflow }}-${{ github.ref }}` cancels in-progress runs on the same PR.

**Job 1: `checks` (Lint, Typecheck, Test)** — single ubuntu-latest runner:
1. `pnpm install --frozen-lockfile`
2. `pnpm run lint` (`biome check src/`)
3. `pnpm exec tsc --noEmit`
4. `pnpm run test` (vitest)

Three steps collapsed into one job to save ~1.5 min/run of fixed VM-startup overhead. ~13s slower wall time, ~40% lower billed minutes.

**Job 2: `e2e`** — depends on `checks`:
1. **Vercel-deploy gate:** `git diff --quiet $BASE_SHA HEAD -- src/ public/ messages/ next.config.ts postcss.config.mjs package.json pnpm-lock.yaml tsconfig.json` — if no deployable files changed, the entire job short-circuits.
2. Wait for Vercel preview (`patrickedqvist/wait-for-vercel-preview@v1.3.3`, 300s max).
3. Cache Playwright browsers keyed by **resolved Playwright version** (not `pnpm-lock.yaml` hash) — so dep bumps don't bust the browser cache.
4. Run `pnpm exec playwright test` against the preview URL.
5. On failure: upload `playwright-report/` artifact, 7-day retention.

`NODE_VERSION: "22"`. Secrets: `DOTENV_PRIVATE_KEY_PRODUCTION`, `VERCEL_DEPLOY_PAT`. `NEXT_PUBLIC_SITE_URL` is hard-coded to `https://www.getgotravel.com.vn`.

## Post-Deploy Smoke (`.github/workflows/post-deploy-smoke.yml`)

**Trigger:** GitHub `deployment_status` event where `state == 'success'` and `environment == 'Production'`. Only runs on prod deploys.

**Why separate from `e2e`:** preview deploys are covered by `ci.yml`; this guards prod-only surfaces (env vars only in prod, CDN/DNS glue, ISR settle time).

**Steps:**
1. `sleep 15` — let CDN / ISR settle
2. `curl -sL -o /dev/null -w "%{http_code}"` (max-time 20s) against:
   - **Landing pages:** `/`, `/tours`, `/cruises`, `/guides`, `/faq`, `/about`, `/contact`, `/explore`, `/blog`
   - **Legal + infra:** `/privacy`, `/terms`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`
3. **Brand-string check:** fetch `/`, assert HTML contains `"GetGo Travel"`. Uses here-string (`<<< "$html"`) instead of pipe to avoid `set -o pipefail` + `grep -q` SIGPIPE false-failures.

**OG image / cruise-detail checks** were removed from this workflow after pipefail fights — Sentry + manual Facebook/LinkedIn debugger passes are the current backstop. Note in workflow says to rewrite in Node (`scripts/smoke.mjs`-style) if reinstating.

**Timeout:** 5 minutes.
**Concurrency:** `post-deploy-smoke-${{ github.event.deployment.environment }}` with cancel-in-progress.

## Coverage Reports

`pnpm test:coverage` writes:
- `./coverage/lcov.info` (machine-readable)
- Console text summary

No coverage threshold enforced in CI. No coverage upload to a service. The `coverage/` dir is gitignored.

## Known Gaps / Open Items

- `tests/i18n-parity.test.ts` only covers `shortlist.*` — should expand to all namespaces (zh/ko/ja currently each have 1 orphan key)
- No page-level component tests (every `app/[locale]/**/page.tsx` is E2E-only)
- No visual regression coverage — design changes ride on manual review + `reports/ui-daily-*.md` from `scripts/daily-ui/run.sh` (launchd-scheduled 8am)
- No mobile-emulation Playwright project — viewport coverage is partial via `e2e/mobile.spec.ts`
- No coverage threshold gate — easy to ship code with no tests

---

*Testing analysis: 2026-04-30*
