# GetGo Travel

Vietnam travel agency website. Ha Long Bay cruises, guided tours, and curated travel experiences across Vietnam.

@docs/DESIGN.md

## Tech Stack
- Next.js 16 (App Router, React 19, TypeScript 5)
- Tailwind CSS 4 (OKLch color system)
- shadcn/ui component library
- Sanity v3 CMS (Studio at `/studio`)
- next-intl for i18n (5 locales: en, vi, zh, ko, ja)
- Plus Jakarta Sans via `next/font/google`

## Commands
- `pnpm dev` — start dev server (port 3000)
- `pnpm build` — production build (verifies types + generates static pages)
- `pnpm exec tsc --noEmit` — type check only
- `pnpm typegen` — regenerate Sanity types from schema + GROQ queries
- `pnpm exec playwright test` — run E2E tests
- `pnpm exec playwright test --ui` — run E2E tests with interactive UI

## Workflow
Use GSD (Get Shit Done) for structured task execution. Default to `/gsd:quick` — only skip it for truly trivial work.

- `/gsd:fast` — Trivial: typo fixes, config tweaks, ≤3 files, <1 min
- `/gsd:quick` — Default for everything else: features, refactors, bug fixes, multi-file changes
- `/gsd:quick --discuss` — When requirements have gray areas worth resolving first
- `/gsd:quick --research` — When unsure about approach, libraries, or patterns
- `/gsd:quick --full` — When quality matters: adds plan-checking + post-execution verification
- `/gsd:new-project` — Large greenfield features needing multi-phase roadmaps

Flags are composable: `--discuss --research --full` gives the full treatment.

GSD guarantees: atomic commits per task, STATE.md continuity across sessions, `.planning/` paper trail.

### Quality Gates (gstack)
- After `/gsd:execute-phase` or `/gsd:quick` completes → run `/review` before `/ship`
- After `/ship` creates PR → run `/qa` against localhost or deployed URL
- For complex phase plans → run `/autoplan` after `/gsd:plan-phase` to stress-test from CEO/Design/Eng angles
- Before launch → run `/cso` for security audit, `/benchmark` for performance baseline

### Git Worktrees
Feature branches may run in git worktrees under `.claude/worktrees/agent-*/`. When working in a worktree:
- Verify CWD before git/file commands — default is the main repo, not the worktree
- Use absolute paths for file operations
- Dev server must be started from the worktree directory to pick up changes
- Restart dev server after changing module-level constants (Turbopack caches them)

## Conventions

### i18n
- Use `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` — NOT from `next/link` or `next/navigation`
- Every page component must call `setRequestLocale(locale)` before rendering
- Server components use `getTranslations("namespace")`; client components use `useTranslations("namespace")`
- `export async function generateMetadata()` — never `export const metadata` (needs locale)
- English is default locale with no URL prefix; others get `/vi/`, `/zh/`, `/ko/`, `/ja/`
- Translation files: `messages/{locale}.json`

### Routing
- Pages live under `src/app/[locale]/(site)/`
- Locale proxy: `src/proxy.ts` (NOT `middleware.ts` — Next.js 16 renamed it)
- Dynamic routes must cross-product locales x slugs in `generateStaticParams`

### Sanity
- Queries: `src/sanity/lib/queries.ts`
- Client: `src/sanity/lib/client.ts` with `sanityFetch` wrapper
- Image LQIP: cast `cruise.lqip as string` (type inference returns `{}`)

### Content
- Always "Ha Long" (two words, capitalized) — never "Halong" or "Ha long"
- Always "travelers/guests" — never "tourists/customers"

## Do NOT
- Import `Link` from `next/link` (use `@/i18n/navigation`)
- Create `middleware.ts` (use `proxy.ts`)
- Use `export const metadata` in pages (must be async function for locale)
- Add dark mode styles (light mode only)
- Run `biome check --write --unsafe` — only use `biome check --write` (safe fixes only)
- **Drop image assets at the repo root.** All production images go under `/public/images/` (served by Next.js). Design iteration screenshots and scratch images don't belong in the repo at all — keep them in a working directory outside the project. The repo's `.gitignore` enforces this as a safety net (`/*.png`, `/*.jpg`, etc.), but the convention comes first.
- Run `git add -A` or `git add .` blindly. Use explicit file paths to avoid accidentally committing untracked working files (screenshots, scratch dirs, lock files).

## Review Checklist (project-specific)
When running `/review` or `/qa`, check for these in addition to the standard checklist:

### i18n
- No `next/link` or `next/navigation` imports (must use `@/i18n/navigation`)
- Every page component calls `setRequestLocale(locale)` before rendering
- No `export const metadata` — must be `export async function generateMetadata()`
- Dynamic routes cross-product locales x slugs in `generateStaticParams`
- Translation keys exist in all 5 locale files (`messages/{en,vi,zh,ko,ja}.json`)

### Sanity
- Queries use `coalesce()` translation fallback pattern — no N+1 subqueries in list views
- Image references use `urlFor()` with `.auto("format").quality(80)`
- LQIP fields cast as `string` (type inference returns `{}`)
- Types prefixed with `Sanity` (e.g., `SanityCruise`, not `Cruise`)
- `import type` for type-only imports (Biome enforces)

### SEO
- Pages have JSON-LD structured data where applicable (TouristTrip, Article, BreadcrumbList)
- Canonical URLs and hreflang alternates set in `generateMetadata()`
- OG image and description present

### Content
- "Ha Long" (two words, capitalized) — never "Halong" or "Ha long"
- "travelers/guests" — never "tourists/customers"
- No dark mode classes or `dark:` variants

### Performance
- No heavy dependencies added (moment.js, lodash full, jquery)
- Images have `loading="lazy"` or explicit width/height
- No synchronous scripts without async/defer

<!-- GSD:project-start source:PROJECT.md -->
## Project

**GetGo Travel**

A Vietnam travel agency website helping international travelers confidently choose and book cruises, tours, and travel packages across Vietnam. The site serves as the digital storefront for a Hanoi-based agency, positioning itself as a knowledgeable local friend — not a faceless booking engine or a Ha Long Bay-only operator.

**Core Value:** Travelers can discover, compare, and confidently choose the right Vietnam travel experience without fear of scams or quality mismatch.

### Constraints

- **Tech stack**: Next.js 16 + Sanity v3 + next-intl — established, no framework changes
- **i18n**: 5 locales must work for all new features (en, vi, zh, ko, ja)
- **Light mode only**: No dark mode at launch
- **Content terminology**: "Ha Long" (never "Halong"), "travelers/guests" (never "tourists/customers")
- **Mobile-first**: 60% mobile traffic, 44px touch targets, sticky CTAs
- **WCAG 2.1 AA**: Accessible by default — contrast, keyboard nav, reduced-motion fallbacks
- **API costs**: Use Anthropic API credits sparingly, prefer local approaches
<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->
## Technology Stack

## Runtime & Framework
- **Node.js Runtime**: Next.js 16.2.1 (App Router)
- **React Version**: 19.2.4 with React 19 JSX transform
- **TypeScript**: 5.9.3 (strict mode enabled)
- **Package Manager**: pnpm 10.32.1
## Next.js Configuration
- **File**: `next.config.ts`
- **Plugin**: next-intl v4.9.1 via `createNextIntlPlugin("./src/i18n/request.ts")`
- **Image Formats**: AVIF + WebP with remote pattern: `cdn.sanity.io`
- **Security Headers** (applied to all non-studio routes):
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
  - CSP: allows Google Analytics, Vercel Analytics, Sanity CDN, YouTube embeds
## Internationalization
- **Package**: next-intl v4.9.1
- **Locales**: 5 languages (en=default, vi, zh, ko, ja)
- **Setup**: `src/i18n/request.ts` + `src/i18n/routing.ts`
- **Router Proxy**: `src/proxy.ts` (Next.js 16 middleware via `createMiddleware`)
- **Translations**: `messages/{locale}.json`
- **Vietnamese locale pack**: `@sanity/locale-vi-vn` for Sanity Studio
## UI & Styling
- **CSS Framework**: Tailwind CSS v4 (with `@tailwindcss/postcss` v4)
- **Component Library**: shadcn/ui (via Radix UI v1.4.3 primitives)
- **Utilities**: clsx + tailwind-merge (via `cn()` helper), class-variance-authority
## Form & Data Validation
- **Form**: react-hook-form v7.72.1
- **Resolvers**: @hookform/resolvers v5.2.2
- **Validation**: zod v4.3.6 (TypeScript-first schema validation)
- **Email validation**: @emailcheck/email-validator-js v3.4.3 (MX record checks)
## Animation & Motion
- **Framer Motion**: v12.36.0+ (declarative animations, scroll reveals)
- **Carousel**: Embla Carousel React v8.6.0
## Headless CMS
- **Sanity.io v5.20.0** (via next-sanity v12.2.2)
- **Config**: `sanity.config.ts` with structure tool + vision plugin
- **Client**: `src/sanity/lib/client.ts` with CDN enabled
- **API Version**: 2024-01-01
- **Schema Types**: `src/sanity/schemas/*.ts` (24 files including field schemas)
- **Data Fetching**: `src/sanity/lib/fetch.ts` (with `sanityFetch` wrapper)
- **Type Generation**: `pnpm typegen` — auto-generates from schemas + GROQ queries
## Metadata & SEO
- **next-seo**: v7.2.0 (JSON-LD via `<JsonLdScript>`)
- **Structured data**: `src/lib/structured-data.ts` — TravelAgency, TouristTrip, BlogPosting, CollectionPage, Person, WebSite schemas
## Components & UI
- **Date Picker**: react-day-picker v9.14.0
- **Portable Text**: @portabletext/react v6.0.3 (Sanity block content)
- **Icons**: lucide-react v1.7.0 + @icons-pack/react-simple-icons v13.13.0
- **Theme Support**: next-themes v0.4.6 (light mode only at launch)
- **Toast Notifications**: sonner v2.0.7
## Email
- **Resend**: v6.10.0 (transactional email delivery)
- **React Email**: v4.0.0 + @react-email/components v0.5.0 + @react-email/render v2.0.0
- **Email templates**: `src/emails/` directory
- **Dev preview**: `pnpm email:dev`
## Maps & Geography
- **SVG Maps**: @svg-maps/vietnam v2.0.0 (Vietnamese regional boundaries)
## AI & Content Generation (dev/scripts only)
- **Google GenAI SDK**: @google/genai v1.47.0 (Gemini Flash for content scripts)
- **Anthropic SDK**: @anthropic-ai/sdk v0.80.0 (content audit scripts)
- **OpenAI SDK**: openai v6.34.0 (content generation)
- **Web Crawling**: @mendable/firecrawl-js v4.18.0 + firecrawl v4.18.0
## Analytics
- **Vercel Analytics**: @vercel/analytics v2.0.1
- **Vercel Speed Insights**: @vercel/speed-insights v2.0.0
- **Google Analytics 4**: via GTM script in `src/components/layout/analytics.tsx`
## Image Processing
- **sharp**: v0.34.5 (image optimization, LQIP generation — used by Next.js and scripts)
## Testing
- **Unit/Integration**: Vitest v4.1.4 + @vitejs/plugin-react v6.0.1
  - Environment: `node` (not jsdom)
  - Coverage: v8 provider via @vitest/coverage-v8
  - DOM testing: jsdom v29.0.1 + @testing-library/react v16.3.2
- **E2E Testing**: @playwright/test v1.59.1
  - 18 spec files in `e2e/` directory
  - Browsers: Chromium headless shell
## Code Quality & Tooling
- **Formatter & Linter**: Biome v2.4.10 (replaces ESLint)
  - Indentation: 2 spaces, line width: 100, LF line endings
  - Double quotes, semicolons as-needed, trailing commas
  - Scripts directory excluded from linting
- **TypeScript Checker**: `pnpm exec tsc --noEmit`
- **Pre-commit**: husky v9.1.7 + lint-staged v16.4.0 (runs `biome check --write`)
- **Task Runner**: tsx v4.21.0 (TypeScript script executor)
- **Bundle Size**: size-limit v12.0.1 (4 MB gzip limit on JS chunks)
- **Env Management**: @dotenvx/dotenvx v1.59.1 (encrypted env files)
## Date & Time
- **date-fns**: v4.1.0 (date manipulation utilities)
## Environment Variables
- **Config**: `.env.development` + `.env.production` (managed by dotenvx)
- **Public Variables**: `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION`, `NEXT_PUBLIC_GA_ID`
- **Server-Only**: `SANITY_API_TOKEN`, `SANITY_REVALIDATE_SECRET`, `RESEND_API_KEY`, `DRAFT_SECRET`
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

## Code Style (Biome v2.4.10)
- **Indentation**: 2 spaces
- **Line width**: 100 characters
- **Line ending**: LF
- **Semicolons**: `asNeeded`
- **Trailing commas**: `all`
- **Quotes**: Double quotes (JSX and JavaScript)
- **Arrow parentheses**: Always (even single params)
- **Bracket same line**: False (break closing brackets)
### Linter Rules
- **Recommended**: All enabled by default
- **Correctness**: `noUnusedImports` (warn), `noUnusedVariables` (warn), `useExhaustiveDependencies` (warn), `useHookAtTopLevel` (error)
- **Suspicious**: `noExplicitAny` (warn), `noArrayIndexKey` (warn)
- **Accessibility**: `useAltText` (error), `useAnchorContent` (error), `useValidAnchor` (error), `noAriaHiddenOnFocusable` (error), `noSvgWithoutTitle` (warn), `useButtonType` (warn)
- **Style**: `noNonNullAssertion` (warn), `useImportType` (warn), `useConst` (error), `noParameterAssign` (warn)
- **Complexity**: `noForEach` (off)
### Overrides
- `/src/sanity/**`: `noNonNullAssertion` disabled
- `/src/components/json-ld.tsx`: `noDangerouslySetInnerHtml` disabled
- `/src/app/**/error.tsx`: `noShadowRestrictedNames` disabled
- `/src/components/ui/**`: `useKeyWithClickEvents` disabled, `noUnusedVariables` disabled
- `scripts/` directory: excluded from linting entirely
## TypeScript Configuration
- **Target**: ES2017
- **Module**: ESNext with bundler resolution
- **Strict mode**: Enabled
- **JSX**: `react-jsx` (Next.js 16)
- **Path alias**: `@/*` → `./src/*`
- All Sanity types prefixed with `Sanity` (e.g., `SanityCruise`, `SanityTestimonial`)
- Use `import type` for type-only imports (Biome enforces)
- Destructure and type params in function signatures
## Naming Conventions
### Components
- **PascalCase** exports: `export function CruiseGrid()`
- **kebab-case** files: `cruise-grid.tsx`, `product-card.tsx`
- Feature-based directories: `components/{feature}/`
- Named exports (not default), except pages
### Functions & Variables
- **camelCase**: `sanityFetch()`, `getBrandName()`, `useFilteredCruises()`
- **Boolean prefixes**: `is`, `has`, `should` (e.g., `isSanityConfigured`)
### Constants & Queries
- **UPPER_SNAKE_CASE**: `CRUISES_QUERY`, `TOURS_PAGE_SIZE`, `BASE_URL`
## Component Patterns
### Server Components (Default)
- All `page.tsx` files are async server components
- Fetch data via `sanityFetch()`, call `getTranslations()`, call `setRequestLocale(locale)`
### Client Components
- Marked with `"use client"` directive
- Use `useTranslations()` from `next-intl`
- Import navigation from `@/i18n/navigation` (NOT `next/link`)
## i18n Patterns
- Import `Link`, `useRouter`, `usePathname` from `@/i18n/navigation`
- Every page calls `setRequestLocale(locale)` first
- `generateMetadata()` must be async function (not `export const metadata`)
- Dynamic routes: `generateStaticParams()` cross-products locales x slugs
- Translation files: `messages/{en,vi,zh,ko,ja}.json`
## Sanity Integration Patterns
- **Queries**: `coalesce()` translation fallback — no N+1 subqueries
- **Images**: `urlFor(asset).width(N).auto("format").quality(80).url()`
- **LQIP**: Cast as `string` (type inference returns `{}`)
- **Types**: Prefixed `Sanity*`, use `import type`
## Error Handling
- **Server actions**: Discriminated union returns `{ success: true, data } | { success: false, error }`
- **Email delivery**: Retry with exponential backoff, fail-open on MX validation
- **Error boundaries**: `error.tsx` per locale with reset
- **Fallback data**: Hardcoded fallback in detail pages for demo/offline
- **Form validation**: Zod schemas in `src/lib/schemas/`, validated client + server
## Styling (Tailwind CSS 4 + shadcn/ui)
### Colors
- `emerald-bay`: Primary (buttons, links)
- `golden-hour`: Accent (CTAs, stars)
- `midnight-karst`: Dark backgrounds
- `jade-mist`: Highlights
- `warm-sand`: Testimonial sections
- `neutral-*`: Grays (50–900)
- `amber-*`: Ratings
### Layout
- Breakpoints: `sm:`, `md:`, `lg:`, `xl:`
- Container: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`
- `cn()` from `src/lib/utils.ts` — clsx + tailwind-merge
## Content Rules
- Always "Ha Long" (two words, capitalized) — never "Halong" or "Ha long"
- Always "travelers/guests" — never "tourists/customers"
- No dark mode classes or `dark:` variants (light mode only)
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

## Overview
- Next.js 16 with React 19 & TypeScript 5 (server-component-first)
- Sanity v3 CMS (schema-driven, parent/child translation pattern)
- next-intl for i18n (en, vi, zh, ko, ja)
- Tailwind CSS 4 with OKLch color system
- shadcn/ui component library (Radix UI primitives)
- Framer Motion for animations
## Data Architecture
### Request Flow
```
Browser → Next.js (proxy.ts locale detection) → [locale] layout → page.tsx
  → sanityFetch() → Sanity CDN (or preview API in draft mode)
  → Server Component renders → Streams HTML to client
  → Client Components hydrate (filters, maps, animations, shortlist)
```
### Sanity CMS Integration
- **Client**: `src/sanity/lib/client.ts` — CDN enabled, conditional instantiation
- **Fetch**: `src/sanity/lib/fetch.ts` — `sanityFetch<T>()` with draft mode, revalidation tags
- **Images**: `src/sanity/lib/image.ts` — `urlFor()` with LQIP from `asset->metadata.lqip`
- **Queries**: `src/sanity/lib/queries.ts` — 20+ named GROQ queries with `coalesce()` translation fallback
- **Pattern**: Parent doc + *Translation children per locale, joined via `coalesce()`
### Content Schema (24 files)
- **Types**: `src/sanity/types.ts` (manual) + `src/sanity/types.generated.ts` (typegen)
- **Prefixed**: `SanityCruise`, `SanityTour`, `SanityBlogPost`, `SanityTeamMember`, `SanityTestimonial`
- **Special**: `external-review`, `nurtureJob` (email scheduling)
- **Field schemas**: `src/sanity/schemas/fields/` — reusable fields (badge, best-for, inclusions, language, media, product, regions, seo, slug)
## Routing & Localization
### i18n Setup
- **Config**: `src/i18n/config.ts` — locales, default `"en"`, prefix `"as-needed"`
- **Navigation**: `src/i18n/navigation.ts` — re-exports `Link`, `useRouter`, `usePathname` (MUST use these)
- **Proxy**: `src/proxy.ts` — next-intl middleware, excludes API/studio/static
### Page Routes
- `src/app/[locale]/(site)/page.tsx` — Home
- `src/app/[locale]/(site)/cruises/page.tsx` — Cruises grid
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — Cruise detail
- `src/app/[locale]/(site)/cruises/area/[area]/page.tsx` — Cruises by area (pSEO)
- `src/app/[locale]/(site)/tours/page.tsx` — Tours paginated grid
- `src/app/[locale]/(site)/tours/[slug]/page.tsx` — Tour detail
- `src/app/[locale]/(site)/tours/region/[region]/page.tsx` — Tours by region (pSEO)
- `src/app/[locale]/(site)/blog/page.tsx` — Blog list
- `src/app/[locale]/(site)/blog/[slug]/page.tsx` — Blog post
- `src/app/[locale]/(site)/explore/page.tsx` — Interactive map
- `src/app/[locale]/(site)/about/page.tsx` — About / team
- `src/app/[locale]/(site)/contact/page.tsx` — Contact form
- `src/app/[locale]/(site)/privacy/page.tsx` — Privacy policy
- `src/app/[locale]/(site)/terms/page.tsx` — Terms of service
- `src/app/[locale]/(site)/shortlist/unsubscribe/page.tsx` — Email unsubscribe
- `src/app/[locale]/(site)/[...slug]/page.tsx` — CMS catch-all
### API Routes
- `src/app/api/draft/route.ts` — Enable draft mode
- `src/app/api/disable-draft/route.ts` — Disable draft mode
- `src/app/api/revalidate/route.ts` — Webhook-triggered cache revalidation
- `src/app/api/shortlist/click/route.ts` — Shortlist email click tracking
- `src/app/api/shortlist/resolve/route.ts` — Resolve shortlist from email link
- `src/app/api/shortlist/unsubscribe/route.ts` — Email unsubscribe handler
### Server Actions
- `src/app/[locale]/(site)/tours/actions.ts` — `fetchTours()` paginated loader
- `src/app/actions/contact.ts` — Contact form submission with email delivery + retry
## Component Architecture
### Layout Hierarchy
```
src/app/[locale]/layout.tsx
  ├── Plus Jakarta Sans + Lora fonts
  ├── NextIntlClientProvider
  ├── Analytics (GA4 + Vercel)
  └── src/app/[locale]/(site)/layout.tsx
        ├── Header (transparent → solid transition)
        ├── Main content (pt-16 for nav offset)
        └── Footer
```
### Component Directories (15 dirs, ~95 files)
- `about/` (1) — team-section
- `analytics/` (1) — contact-cta-button
- `animations/` (6) — fade-in, stagger-children, counter, animated-stars, lazy, barrel
- `blog/` (3) — blog-grid, blog-editorial-cta, reading-progress
- `cruise/` (5) — cruise-filters, cruise-grid, booking-stub, cabin-types-tabs, cruise-itinerary
- `explore/` (6) — vietnam-map, map-detail-view, map-section-picker, region-carousel (+lazy), map-data
- `hero/` (2) — hero-section, hero-guided-selector
- `home/` (3) — home-cta, testimonials-section, why-choose-section
- `layout/` (8) — header, footer, mobile-nav, language-switcher, breadcrumbs, analytics, analytics-provider, flag-icons
- `shared/` (28) — product-card, filter-bar, filter-sidebar, image-gallery, lightbox, listing-page-layout, CTAs, badges, etc.
- `shortlist/` (7) — save-button, shortlist-drawer, shortlist-badge, shortlist-email-form, detail-save-cta, landing-tracker
- `tour/` (3) — tour-filters, tour-grid, tour-itinerary
- `ui/` (24) — shadcn/ui primitives (accordion, dialog, form, carousel, tabs, sheet, etc.)
### Server vs. Client Components
- **Server (default)**: All page.tsx — fetch Sanity data, `getTranslations()`, render HTML
- **Client**: header, mobile-nav, language-switcher, filters, vietnam-map, shortlist, animations, forms
## Static Generation & Caching
- Default `revalidate = 60` (1 minute ISR)
- Dynamic routes: `generateStaticParams()` cross-product locales x slugs
- Cache tags: `["cruise"]`, `["tour"]`, `["blogPost"]`, etc.
- Webhook at `/api/revalidate` triggers tag-based revalidation
- Draft mode: `/api/draft?secret=...` enables preview perspective
## Metadata & SEO
- Every page exports `async function generateMetadata()` (required for locale)
- Sets: title, description, canonical, alternates (hreflang), OG image
- JSON-LD via `src/lib/structured-data.ts`: TravelAgency, TouristTrip, BlogPosting, CollectionPage, Person, WebSite
## Utilities & Helpers
- `src/lib/utils.ts` — `cn()` (clsx + tailwind-merge)
- `src/lib/constants.ts` — BASE_URL, TOURS_PAGE_SIZE, brand config, locale mapping
- `src/lib/brand.ts` / `src/lib/brand-client.ts` — multi-brand resolution (Lantern Route / GetGo Travel)
- `src/lib/i18n-metadata.ts` — `getAlternateLanguages()` for hreflang
- `src/lib/icon-map.ts` — `getIcon()` maps string names to lucide-react icons
- `src/lib/product-mappers.ts` / `src/lib/sanity-mappers.ts` — Sanity → component data transforms
- `src/lib/contact-inquiry.ts` — contact form email delivery
- `src/lib/shortlist-email.ts` — shortlist email with idempotency
- `src/lib/schemas/contact.ts` / `src/lib/schemas/shortlist.ts` — Zod validation schemas
- `src/lib/analytics/attribution.ts` — UTM parameter capture
- `src/lib/analytics/events.ts` — GA4 custom events
- `src/data/regions.ts` — 11 Vietnam regions
- `src/data/navigation.ts` — site navigation config
- `src/data/map-manifest.ts` — interactive map SVG data
## Hooks
- `src/hooks/use-shortlist.ts` — shortlist state (localStorage + cross-tab sync)
- `src/hooks/use-filter-state.ts` — URL-synced filter state for listing pages
## Error Handling & Loading
- `src/app/[locale]/error.tsx` — locale-aware error boundary
- `src/app/not-found.tsx` — 404 page
- `src/app/[locale]/(site)/loading.tsx` — root loading skeleton
- Fallback data in cruise/tour detail pages for demo/offline
## Build & Deployment
- `pnpm build` — Next.js build (type checking + static generation)
- Linting: Biome v2.4.10, Pre-commit: husky + lint-staged
- Bundle limit: 4 MB gzip (size-limit)
- Env: dotenvx for encrypted variable management
- Platform: Vercel (with analytics + speed insights)
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd:quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd:debug` for investigation and bug fixing
- `/gsd:execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd:profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
