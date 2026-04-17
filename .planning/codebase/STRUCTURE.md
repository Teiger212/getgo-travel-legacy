# Directory Structure

> Last updated: 2026-04-16

## Top-Level Layout
```
getgo-travel/
├── .planning/           # GSD workflow artifacts, codebase docs
├── docs/                # DESIGN.md (design context)
├── e2e/                 # Playwright E2E test specs (18 files)
├── messages/            # i18n translation files (en, vi, zh, ko, ja)
├── public/              # Static assets (images/, fonts/)
├── scripts/             # Data pipeline, migration, content scripts (~48 files)
├── src/
│   ├── app/             # Next.js App Router pages + API routes
│   ├── components/      # React components (15 dirs, ~95 files)
│   ├── data/            # Static data (regions, navigation, map manifest)
│   ├── emails/          # React Email templates
│   ├── hooks/           # Custom React hooks
│   ├── i18n/            # next-intl config, routing, navigation exports
│   ├── lib/             # Utilities, helpers, schemas, analytics (~30 files)
│   └── sanity/          # Sanity CMS client, queries, schemas, types
├── biome.json           # Linter/formatter config
├── next.config.ts       # Next.js config with next-intl plugin
├── vitest.config.ts     # Vitest test runner config
├── playwright.config.ts # E2E test config
├── sanity.config.ts     # Sanity Studio config
├── tsconfig.json        # TypeScript config (strict, @/* alias)
└── package.json         # pnpm, dependencies, scripts
```

## Key Locations

### Entry Points
- `src/app/[locale]/layout.tsx` — Root layout (fonts, providers, analytics)
- `src/app/[locale]/(site)/layout.tsx` — Site layout (header, main, footer)
- `src/proxy.ts` — Next.js 16 middleware (locale detection)

### Configuration
- `next.config.ts` — Image formats, security headers, CSP, next-intl plugin
- `biome.json` — Linting rules, formatter settings, overrides
- `vitest.config.ts` — Test runner (node env, v8 coverage, path aliases)
- `playwright.config.ts` — E2E (chromium, base URL, webServer)
- `sanity.config.ts` — Studio plugins, schema registration
- `tsconfig.json` — Strict mode, react-jsx, @/* path alias

### Data Access
- `src/sanity/lib/client.ts` — Sanity client (CDN)
- `src/sanity/lib/fetch.ts` — `sanityFetch<T>()` wrapper (tags, draft mode)
- `src/sanity/lib/image.ts` — `urlFor()` image URL builder
- `src/sanity/lib/queries.ts` — All GROQ queries (20+ named constants)
- `src/sanity/types.ts` — Manual Sanity type interfaces
- `src/sanity/types.generated.ts` — Auto-generated types from `pnpm typegen`

### Feature Pages
- `src/app/[locale]/(site)/page.tsx` — Homepage
- `src/app/[locale]/(site)/cruises/` — Cruises (list, detail, area filter)
- `src/app/[locale]/(site)/tours/` — Tours (list, detail, region filter, server action)
- `src/app/[locale]/(site)/blog/` — Blog (list, detail)
- `src/app/[locale]/(site)/explore/` — Interactive Vietnam map
- `src/app/[locale]/(site)/contact/` — Contact form
- `src/app/[locale]/(site)/about/` — About / team
- `src/app/[locale]/(site)/privacy/` — Privacy policy
- `src/app/[locale]/(site)/terms/` — Terms of service
- `src/app/[locale]/(site)/shortlist/unsubscribe/` — Email unsubscribe
- `src/app/[locale]/(site)/[...slug]/` — CMS catch-all

### API Routes
- `src/app/api/draft/` — Draft mode toggle
- `src/app/api/disable-draft/` — Draft mode disable
- `src/app/api/revalidate/` — Sanity webhook revalidation
- `src/app/api/shortlist/click/` — Shortlist email click tracking
- `src/app/api/shortlist/resolve/` — Shortlist data resolution
- `src/app/api/shortlist/unsubscribe/` — Email unsubscribe

### Server Actions
- `src/app/[locale]/(site)/tours/actions.ts` — Paginated tour loading
- `src/app/actions/contact.ts` — Contact form submission + email

### Tests
- `src/lib/__tests__/` — Unit tests for utilities (13 files)
- `src/lib/analytics/events.test.ts` — Analytics event tests
- `src/lib/shortlist-email.test.ts` — Shortlist email tests
- `src/lib/shortlist/*.test.ts` — Shortlist storage/dedup tests
- `src/hooks/__tests__/` — Hook tests (cruise-filters)
- `src/hooks/use-shortlist.test.tsx` — Shortlist hook tests
- `src/sanity/lib/__tests__/` — Sanity fetch tests
- `src/components/shortlist/*.test.tsx` — Component tests (save-button, drawer, email-form)
- `src/app/api/shortlist/click/route.test.ts` — API route tests
- `src/app/api/shortlist/unsubscribe/route.test.ts` — Unsubscribe tests
- `src/app/actions/contact.test.ts` — Contact action tests
- `e2e/*.spec.ts` — 18 Playwright E2E specs

## Naming Conventions

### Files & Directories
- **kebab-case** for all files and folders: `cruise-grid.tsx`, `product-card.tsx`
- **PascalCase** exports: `export function CruiseGrid()`
- Component dirs organized by feature: `components/{feature}/`

### Constants & Queries
- **UPPER_SNAKE_CASE**: `CRUISES_QUERY`, `TOURS_PAGE_SIZE`, `BASE_URL`
- **camelCase** for functions and variables: `sanityFetch()`, `getBrandName()`

### Sanity Types
- Prefixed with `Sanity`: `SanityCruise`, `SanityTour`, `SanityBlogPost`
- Use `import type` for type-only imports

## Adding New Code

### New Component
1. Create in `src/components/{feature}/{component-name}.tsx`
2. Named export (not default): `export function ComponentName()`
3. Client components: add `"use client"` directive at top

### New Page
1. Create `src/app/[locale]/(site)/{route}/page.tsx`
2. Call `setRequestLocale(locale)` before rendering
3. Export `generateMetadata()` (async, with locale)
4. For dynamic routes: export `generateStaticParams()` cross-product locales x slugs
5. Add translations to all 5 `messages/{locale}.json` files

### New API Route
1. Create `src/app/api/{name}/route.ts`
2. Export named handler: `export async function POST(request: Request)`

### New Utility
1. Add to `src/lib/{name}.ts`
2. Test in `src/lib/__tests__/{name}.test.ts`

### New Sanity Query
1. Add GROQ constant to `src/sanity/lib/queries.ts`
2. Use `coalesce()` pattern for translated fields
3. Run `pnpm typegen` to regenerate types
