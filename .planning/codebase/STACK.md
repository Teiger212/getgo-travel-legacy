# Technology Stack

**Analysis Date:** 2026-04-30

> Authoritative source: `package.json`. Versions below are exact (caret ranges noted where used). Run `pnpm ls --depth 0` to confirm resolved versions.

## Languages

**Primary:**
- TypeScript `^5` — `tsconfig.json` runs in `strict` mode (`strict: true`, `isolatedModules: true`, `noEmit: true`)
- TSX/React 19 JSX (`jsx: "react-jsx"`)

**Secondary:**
- JavaScript (ESM) — `allowJs: true` for legacy/config files
- GROQ — Sanity query language, files under `src/sanity/lib/`

## Runtime

**Environment:**
- Node.js 22 (CI pin in `.github/workflows/ci.yml` env `NODE_VERSION: "22"`; Vercel uses Node 22 default)
- Next.js `16.2.4` (App Router, Turbopack-by-default)

**Package Manager:**
- pnpm `10.32.1` (declared in `package.json#packageManager`)
- Lockfile: `pnpm-lock.yaml` (committed)
- `pnpm.onlyBuiltDependencies`: `@parcel/watcher`, `@swc/core`, `esbuild`, `sharp`

## Frameworks

**Core:**
- `next@16.2.4` — App Router, server components, server actions
- `react@19.2.5` / `react-dom@19.2.5`
- `next-intl@^4.9.1` — i18n (5 locales: en, vi, zh, ko, ja); plugin wired via `createNextIntlPlugin("./src/i18n/request.ts")` in `next.config.ts`
- `next-sanity@^12.3.0` + `sanity@^5.22.0` (devDep — Studio bundled at `/studio`)
- `next-auth@5.0.0-beta.31` (Auth.js v5) — staff portal auth at `src/auth.ts`
- `next-seo@^7.2.0` — JSON-LD via `<JsonLdScript>`

**UI / Styling:**
- `tailwindcss@^4` + `@tailwindcss/postcss@^4`
- `tw-animate-css@^1.4.0`
- shadcn/ui — components at `src/components/ui/` (built on `radix-ui@^1.4.3` umbrella)
- `class-variance-authority@^0.7.1`, `clsx@^2.1.1`, `tailwind-merge@^3.5.0` — `cn()` helper in `src/lib/utils.ts`
- `framer-motion@^12.36.0` — scroll reveals, page transitions
- `embla-carousel-react@^8.6.0`
- `lucide-react@^1.11.0` + `@icons-pack/react-simple-icons@^13.13.0`
- `cmdk@^1.1.1` — command palette
- `react-day-picker@^9.14.0` — date pickers

**Forms / Validation:**
- `react-hook-form@^7.74.0`
- `@hookform/resolvers@^5.2.2`
- `zod@^4.3.6` — runtime schemas (also exported as JSON Schema for n8n; see `src/lib/n8n-contracts.ts`)
- `@emailcheck/email-validator-js@^3.4.3` — MX + disposable check (fail-open on DNS errors)

**Email:**
- `resend@^6.12.2` — transactional sender
- `@react-email/components@^1.0.12` + `@react-email/render@^2.0.7`
- `react-email@^6.0.0` (devDep) — `pnpm email:dev` preview UI
- `@fontsource/lora@^5.2.8`, `@fontsource/plus-jakarta-sans@^5.2.8`

**Content:**
- `@portabletext/react@^6.0.3` + `@portabletext/types@^4.0.2`
- `@sanity/image-url@^2.1.1`
- `@sanity/locale-vi-vn@^1.1.33` — Studio Vietnamese locale
- `@sanity/icons@^3.7.4`, `@sanity/vision@^5.22.0`
- `@svg-maps/vietnam@^2.0.0` — regional map data

**Observability:**
- `@sentry/nextjs@^10.50.0` — initialized in `instrumentation.ts`, `instrumentation-client.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`; wrapped via `withSentryConfig` in `next.config.ts` (tunnelRoute `/monitoring`, source-map upload when `SENTRY_AUTH_TOKEN` is set)
- `@vercel/analytics@^2.0.1`
- `@vercel/speed-insights@^2.0.0`

**Rate Limiting:**
- `@upstash/ratelimit@^2.0.8`
- `@upstash/redis@^1.37.0`
- Implementation: `src/lib/rate-limit.ts` (sliding window, falls back to in-memory `Map` when Upstash env absent; fails closed on Redis error)

**CRM Integration:**
- Twenty CRM via raw GraphQL fetch in `src/lib/twenty/client.ts` (no SDK)
- Chatwoot via REST in `src/lib/chatwoot.ts` (no SDK)
- n8n webhook via `fetch` in `src/app/actions/walk-in.ts` (no SDK)

**Date / Utils:**
- `date-fns@^4.1.0`

## Build / Dev Pipeline

**Env loading:**
- `@dotenvx/dotenvx@^1.63.0` (devDep) wraps `next dev` and `next build`
- `pnpm dev` --> `dotenvx run -f .env.development -- next dev`
- `pnpm build` --> `dotenvx run -f .env.production -- next build` (preceded by `prebuild`)
- `pnpm start` --> `dotenvx run -f .env.production -- next start`
- On Vercel, `DOTENV_PRIVATE_KEY_PRODUCTION` decrypts `.env.production`. Vercel-dashboard env vars pre-populate `process.env`, so dotenvx skips them (resolved 2026-04-30 — see memory `project_dotenvx_vercel_broken`). Build emits `injected env (18)`. 11 sensitive vars stay on Vercel dashboard.
- `dotenv@^17.4.2` (devDep) — used by ad-hoc scripts only

**Build hooks:**
- `prebuild`: `pnpm gen:n8n-schemas` — regenerates `n8n-schemas/walk-in.schema.json` from the zod contract via `tsx scripts/print-n8n-schema.ts`. Drift between zod and the n8n workflow is caught at build time.

**Image processing:**
- `sharp@^0.34.5` — used by Next.js Image optimization and content scripts (LQIP generation)

**Bundle budget:**
- `size-limit@^12.1.0` — `pnpm size`. Limit: 4 MB gzip on `.next/static/chunks/*.js`

## Quality Gates

**Linter / Formatter:**
- `@biomejs/biome@2.4.13` (single tool — no ESLint, no Prettier)
- Config: `biome.json` (schema 2.4.8)
  - Formatter: 2-space indent, `lineWidth: 100`, `lineEnding: "lf"`
  - JS: double quotes, semicolons `asNeeded`, trailing commas `all`, arrow parens `always`
  - Linter: `recommended: true` plus elevated rules for correctness (`noUnusedImports: warn`, `useHookAtTopLevel: error`), suspicious (`noExplicitAny: warn`), a11y (`useAltText: error`, `useValidAnchor: error`, `noAriaHiddenOnFocusable: error`), style (`noNonNullAssertion: warn`, `useImportType: warn`, `useConst: error`)
  - Overrides: `src/sanity/**` allows non-null assertions; `src/components/ui/**` (shadcn) relaxes a11y/unused-vars; `src/components/json-ld.tsx` allows raw HTML injection
  - Excludes: `.next`, `out`, `build`, `.sanity`, `node_modules`, `next-env.d.ts`, all of `scripts/` except `scripts/i18n/`
- Commands: `pnpm lint` (check), `pnpm lint:fix` (`biome check --write`), `pnpm format` (`biome format --write`)

**TypeScript:**
- `pnpm exec tsc --noEmit` (no dedicated script — invoked directly in CI and pre-push)
- Path alias: `@/*` --> `./src/*`
- Excludes: `scripts/generate-map-assets.ts`

**Husky hooks (`.husky/`):**
- `pre-commit` --> `pnpm exec lint-staged` — runs `biome check --write --no-errors-on-unmatched` on staged `*.{ts,tsx,js,jsx,json,css}`
- `pre-push` --> `pnpm exec tsc --noEmit && pnpm exec biome check --diagnostic-level=error src/`
- `post-commit` --> warns when `messages/{zh,ko,ja}.json` changes (CJK OG fonts may need regenerating via `scripts/subset-og-fonts.py`)

**Lint-staged config (`package.json`):**
```json
"lint-staged": { "*.{ts,tsx,js,jsx,json,css}": ["biome check --write --no-errors-on-unmatched"] }
```

## Testing

**Unit / Integration:**
- `vitest@^4.1.5` + `@vitejs/plugin-react@~6.0.1`
- Config: `vitest.config.ts` (env: `node`, globals on, setup `./vitest.setup.ts`)
- Includes: `src/**/*.test.{ts,tsx}`, `scripts/**/*.test.ts`, `tests/**/*.test.ts`
- DOM testing: `jsdom@^29.1.0` + `@testing-library/react@^16.3.2` + `@testing-library/jest-dom@^6.9.1` + `@testing-library/user-event@^14.6.1`
- Coverage: `@vitest/coverage-v8@^4.1.5` (v8 provider, `text` + `lcov` reporters --> `./coverage`)
- Commands: `pnpm test`, `pnpm test:watch`, `pnpm test:coverage`

**E2E:**
- `@playwright/test@^1.59.1`
- Config: `playwright.config.ts` (testDir `./e2e`, single project Desktop Chrome, `reducedMotion: reduce`, retries `2` in CI, workers `4` in CI)
- Base URL: `PLAYWRIGHT_BASE_URL` (CI: Vercel preview URL) or local `pnpm dev` / `pnpm start`

## CI / CD

**GitHub Actions (`.github/workflows/`):**
- `ci.yml` — runs on `pull_request` to `main` (paths-ignore: `**/*.md`, `.planning/**`, `.claude/**`, `docs/**`, `.gitignore`, `LICENSE`)
  - Job `checks`: lint + typecheck + test in one runner (collapsed to save ~1.5min/run of cold-start overhead)
  - Job `e2e`: depends on `checks`. Skips when `git diff` shows no deployable files changed (`src/`, `public/`, `messages/`, `next.config.ts`, `postcss.config.mjs`, `package.json`, `pnpm-lock.yaml`, `tsconfig.json`). Waits for Vercel preview via `patrickedqvist/wait-for-vercel-preview@v1.3.3` (300s timeout), caches Playwright browsers keyed on resolved version, runs `pnpm exec playwright test`. Uploads `playwright-report/` on failure.
- `post-deploy-smoke.yml` — runs on `deployment_status: success` for Production environment
  - 15s CDN/ISR settle, then `curl` smoke against `/`, `/tours`, `/cruises`, `/guides`, `/faq`, `/about`, `/contact`, `/explore`, `/blog`, `/privacy`, `/terms`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`. Asserts homepage HTML contains `GetGo Travel` brand string.

**Hosting:**
- **Vercel** (Next.js app at `lanternroute.com` / `getgotravel.com.vn` / `*.vercel.app`)
- **Hostinger VPS** `76.13.196.250` running **Dokploy** — hosts Twenty CRM (`crm.getgotravel.com.vn`), Chatwoot (`chat.getgotravel.com.vn`), n8n (`n8n.getgotravel.com.vn`). Subdomains DNS-only (Cloudflare orange-cloud off) so Let's Encrypt can issue certs directly.

**Branch protection:**
- PR check `checks` is required (the `e2e` job is gated on Vercel deploying — it will be skipped on doc-only PRs). The same workflow does not re-run on `push: main` after merge.

## Scripts (top-level `package.json`)

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `dotenvx run -f .env.development -- next dev` | Local dev server (port 3000) |
| `prebuild` | `pnpm gen:n8n-schemas` | Regenerate n8n JSON Schema from zod |
| `build` | `dotenvx run -f .env.production -- next build` | Production build |
| `start` | `dotenvx run -f .env.production -- next start` | Production server |
| `gen:n8n-schemas` | `mkdir -p n8n-schemas && tsx scripts/print-n8n-schema.ts walk-in > n8n-schemas/walk-in.schema.json` | Emit JSON Schema for n8n |
| `lint` / `lint:fix` / `format` | `biome check src/` / `biome check --write src/` / `biome format --write src/` | Code quality |
| `typegen` | `sanity schema extract --enforce-required-fields && sanity typegen generate` | Regenerate Sanity types from schema + GROQ |
| `test` / `test:watch` / `test:coverage` | `vitest run` / `vitest` / `vitest run --coverage` | Vitest |
| `email:dev` | `email dev --dir src/emails` | React Email preview UI |
| `generate:map` | `tsx scripts/generate-map-assets.ts` | Generate map SVG variants |
| `gen:favicons` | `tsx scripts/generate-favicons.ts` | Regenerate favicons |
| `size` | `size-limit` | Bundle size budget check |
| `prepare` | `husky` | Install husky hooks |

## Configuration Files

- `next.config.ts` — `next-intl` plugin, image remote patterns (`cdn.sanity.io`), security headers (CSP allows GA, Vercel Analytics, Sanity CDN, YouTube embeds, Sentry ingest), Sentry build wrapper
- `tsconfig.json` — strict, ES2017 target, `@/*` alias, excludes `scripts/generate-map-assets.ts`
- `biome.json` — formatter + linter
- `vitest.config.ts` — node env, jsdom on demand, v8 coverage
- `playwright.config.ts` — Desktop Chrome, reduced motion
- `sanity.config.ts` — Studio mounted at `/studio`
- `postcss.config.mjs` — Tailwind v4 plugin
- `.env.development` / `.env.production` — encrypted by dotenvx (private keys in CI/Vercel)
- `.env.example` — template (still references abandoned Zoho vars; safe to remove)

## Environment Variables

**Public (`NEXT_PUBLIC_*` — exposed to browser):**
- `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION`
- `NEXT_PUBLIC_GA_MEASUREMENT_ID`
- `NEXT_PUBLIC_SENTRY_DSN`
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_VERCEL_ENV`, `NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA` (Vercel-injected)

**Server-only:**
- Sanity: `SANITY_API_TOKEN`, `SANITY_PREVIEW_SECRET`, `SANITY_REVALIDATE_SECRET`
- Resend: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_FROM_NAME`, `CONTACT_TO_EMAIL`
- Sentry: `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` (build-time, source-map upload)
- Twenty: `TWENTY_API_URL`, `TWENTY_API_TOKEN`
- Chatwoot: `CHATWOOT_BASE_URL`, `CHATWOOT_ACCOUNT_ID`, `CHATWOOT_INBOX_ID`, `CHATWOOT_API_TOKEN`
- n8n: `N8N_WALKIN_WEBHOOK_URL`, `N8N_WALKIN_SECRET`
- Upstash: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- Auth.js: `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` (consumed by NextAuth at runtime)
- Vercel-injected: `VERCEL_ENV`, `VERCEL_GIT_COMMIT_SHA`

**Abandoned (still in `.env.example`, zero runtime references — safe to remove):**
- `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`
- `GOOGLE_API_KEY` (only used by content scripts in `scripts/`, not runtime)

---

*Stack analysis: 2026-04-30*
