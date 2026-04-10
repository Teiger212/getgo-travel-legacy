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
- **Node.js Runtime**: Next.js 16.1.6 (latest App Router)
- **React Version**: 19.2.3 with React 19 JSX transform
- **TypeScript**: 5.x (strict mode enabled)
## Next.js Configuration
- **File**: `next.config.ts`
- **Plugin**: next-intl v4.8.3 via `createNextIntlPlugin("./src/i18n/request.ts")`
- **Image Formats**: AVIF + WebP with remote pattern allowlist:
- **Security Headers**:
## Internationalization
- **Package**: next-intl v4.8.3
- **Locales**: 5 languages (en=default, vi, zh, ko, ja)
- **Setup**: `src/i18n/request.ts` + `src/i18n/routing.ts`
- **Router Proxy**: `src/proxy.ts` (Next.js 16 middleware via `createMiddleware`)
- **Translations**: `messages/{locale}.json`
## UI & Styling
- **CSS Framework**: Tailwind CSS v4 (with `@tailwindcss/postcss` v4)
- **Component Library**: shadcn/ui (via Radix UI primitives)
- **CSS-in-JS**: styled-components v6.3.11 (used alongside Tailwind)
- **Utilities**:
## Form & Data Validation
- **Form**: react-hook-form v7.71.2
- **Resolvers**: @hookform/resolvers v5.2.2
- **Validation**: zod v4.3.6 (TypeScript-first schema validation)
## Animation & Motion
- **Framer Motion**: v12.36.0 (declarative animations)
- **Carousel**: Embla Carousel React v8.6.0
## Headless CMS
- **Sanity.io v5.16.0**
- **Config**: `sanity.config.ts` with structure tool + vision plugin
- **Client**: `src/sanity/lib/client.ts` with CDN enabled
- **API Version**: 2024-01-01
- **Schema Types**: `src/sanity/schemas/*.ts`
- **Data Fetching**: `src/sanity/lib/fetch.ts` (with `sanityFetch` wrapper)
## Metadata & SEO
- **next-seo**: v7.2.0 (JSON-LD, Open Graph, Twitter Card)
## Components & UI
- **Date Picker**: react-day-picker v9.14.0
- **Portable Text**: @portabletext/react v6.0.3 (Sanity block content)
- **Icons**: lucide-react v0.577.0
- **Theme Support**: next-themes v0.4.6 (light mode only at launch)
- **Toast Notifications**: sonner v2.0.7
## Maps & Geography
- **SVG Maps**: @svg-maps/vietnam v2.0.0 (Vietnamese regional boundaries)
- **Map Generation Script**: `scripts/generate-map-assets.ts`
## AI & Content Generation
- **Google AI SDK**: @google/generative-ai v0.24.1
- **Anthropic SDK**: @anthropic-ai/sdk v0.80.0 (reserved for future use)
- **Web Crawling**: @mendable/firecrawl-js v1.21.1 (reserved for future use)
## Image Processing
- **sharp**: v0.34.5 (image optimization, LQIP generation)
## Testing
- **E2E Testing**: @playwright/test v1.58.2 (browser automation, E2E tests)
- **Playwright MCP**: Registered as MCP server for browser automation in Claude Code
- **Playwright Skills**: `playwright-best-practices` + `playwright-cli` installed globally
- **Browsers**: Chromium headless shell installed via `pnpm exec playwright install chromium`
## Code Quality & Tooling
- **Formatter & Linter**: Biome v2.4.8 (replaces ESLint as of recent commit)
- **TypeScript Checker**: `pnpm exec tsc --noEmit` (no emit type checking)
- **Sanity TypeGen**: `pnpm typegen` — auto-generates types from Sanity schemas + GROQ queries
- **Task Runner**: tsx v4.21.0 (TypeScript script executor for `scripts/*.ts`)
## Date & Time
- **date-fns**: v4.1.0 (date manipulation utilities)
## API Routes
- **File**: `src/app/api/` directory
- **Routes**:
## Environment Variables
- **Config File**: `.env.example` + `.env.local` (git-ignored)
- **Public Variables** (exposed to browser):
- **Server-Only Variables**:
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

## Code Style (Biome, not ESLint)
- **Indentation**: 2 spaces
- **Line width**: 100 characters
- **Line ending**: LF
- **Semicolons**: `asNeeded`
- **Trailing commas**: `all`
- **Quotes**: Double quotes (JSX and JavaScript)
- **Arrow parentheses**: Always (even single params)
- **Bracket same line**: False (break closing brackets)
- **Recommended**: All enabled by default
- **Correctness**: `noUnusedImports` (warn), `noUnusedVariables` (warn), `useExhaustiveDependencies` (warn), `useHookAtTopLevel` (error)
- **Suspicious**: `noExplicitAny` (warn), `noArrayIndexKey` (warn)
- **Accessibility**: `useAltText` (error), `useAnchorContent` (error), `useValidAnchor` (error), `noAriaHiddenOnFocusable` (error)
- **Style**: `noNonNullAssertion` (warn), `useImportType` (warn), `useConst` (error)
- `/src/sanity/**`: `noNonNullAssertion` disabled
- `/src/components/json-ld.tsx`: `noDangerouslySetInnerHtml` disabled
- `/src/app/**/error.tsx`: `noShadowRestrictedNames` disabled
- `/src/components/ui/**`: `useKeyWithClickEvents` disabled, `noUnusedVariables` disabled
## TypeScript Configuration
- **Target**: ES2017
- **Module**: ESNext with bundler resolution
- **Strict mode**: Enabled
- **JSX**: `react-jsx` (Next.js 16)
- **Imports**: Type-aware with path alias `@/*` → `./src/*`
- All Sanity types prefixed with `Sanity` (e.g., `SanityCruise`, `SanityTestimonial`)
- Interfaces for data structures (not types)
- Use `import type` for type-only imports (Biome enforces)
- Destructure and type params in function signatures
## Naming Conventions
### Components
- **PascalCase**: All component filenames and exports (`ProductCard.tsx`, `CruiseGrid.tsx`)
- **Suffixes**: `-grid`, `-card`, `-filters` for feature-specific components
- **Directories**: Organized by feature in `/src/components/{feature}/` (e.g., `/cruise/`, `/layout/`, `/animations/`)
- **Export pattern**: Named exports for components, default export only for pages
- `/src/components/cruise/cruise-grid.tsx` → `export function CruiseGrid()`
- `/src/components/shared/product-card.tsx` → `export function ProductCard()`
- `/src/components/animations/fade-in.tsx` → `export function FadeIn()`
### Pages
- **Directories**: `src/app/[locale]/(site)/{route}/page.tsx`
- **Async components**: All pages are async server components by default
- **Export pattern**: `export default async function HomePage()`, `export async function generateMetadata()`, `export function generateStaticParams()`
### Functions & Variables
- **camelCase**: All functions, variables, constants
- **Descriptive names**: `useFilteredCruises()`, `sanityFetch()`, `fetchTours()`
- **Boolean prefixes**: `is`, `has`, `should` (e.g., `isSanityConfigured`, `isTransparent`)
### Constants
- **UPPER_SNAKE_CASE**: For constants and queries (`CRUISES_QUERY`, `FEATURED_CRUISES_QUERY`)
- **Paths**: `const TRANSPARENT_PATHS = ["/", "/en", "/vi", "/zh", "/ko", "/ja"]`
### Files & Directories
- **kebab-case**: All file/folder names (`cruise-grid.tsx`, `product-card.tsx`, `fade-in.tsx`)
- **No spaces**: Filenames are compact
- **Type suffixes**: None in names; types inferred or explicitly exported
## Component Patterns
### Server Components (Default)
### Client Components
### Suspense & Fallbacks
## i18n Patterns (next-intl)
### Locales
### Server Components
### Client Components
### Navigation (DO NOT DO)
### Metadata
### Translation Files
## Sanity Integration
### Client Initialization
### Data Fetching
### Queries (GROQ)
### Images
### Types
## Error Handling
### Error Boundaries
### Fallback Data
## Styling (Tailwind CSS 4 + shadcn/ui)
### Colors
- `emerald-bay`: Primary (buttons, links)
- `golden-hour`: Accent (CTAs, stars)
- `midnight-karst`: Dark backgrounds
- `jade-mist`: Highlights
- `warm-sand`: Testimonial sections
- `neutral-*`: Grays (50–900)
- `amber-*`: Ratings
### shadcn/ui Components
### Utility Function
### Layout Helpers
- `sm:`, `md:`, `lg:`, `xl:` breakpoints
- `flex`, `grid`, `gap-*` for layout
- `mx-auto`, `max-w-7xl`, `px-4 sm:px-6 lg:px-8` for container
- `aspect-*`, `object-cover`, `fill` for images
## Animation Library (Framer Motion)
### FadeIn Component
### StaggerChildren Component
## Utilities & Helpers
### `cn()` — Class Merger
### Icon Map
### Structured Data (JSON-LD)
## Key Do's & Don'ts
### DO
### DO NOT
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

## Overview
- Next.js 16 with React 19 & TypeScript 5
- Sanity v3 CMS (Schema-driven)
- next-intl for i18n (en, vi, zh, ko, ja)
- Tailwind CSS 4 with OKLch color system
- shadcn/ui component library
- Framer Motion for animations
## Data Architecture
### Request Flow
```
```
### Sanity CMS Integration
- File: `/Users/eyal/Dev/getgo-travel/src/sanity/lib/client.ts`
- Creates client via `createClient()` from next-sanity
- Reads env vars: `projectId`, `dataset`, `apiVersion`
- Conditional: only instantiated if Sanity is configured
- File: `/Users/eyal/Dev/getgo-travel/src/sanity/lib/fetch.ts`
- Function: `sanityFetch<T>()`
- Handles draft mode detection via `draftMode()`
- On draft: uses preview token + `perspective: "previewDrafts"`
- On production: uses CDN + `revalidate` tags
- Query params: `{ query, params, revalidate, tags }`
- File: `/Users/eyal/Dev/getgo-travel/src/sanity/lib/image.ts`
- Exports `urlFor()` helper using `@sanity/image-url`
- Usage: `urlFor(asset).width(800).auto("format").quality(80).url()`
- LQIP (Low Quality Image Placeholder) fetched from `asset->metadata.lqip`
- File: `/Users/eyal/Dev/getgo-travel/src/sanity/lib/queries.ts` (157 lines)
- 20+ named queries for cruises, tours, blog, team, testimonials, site settings
- Pattern: `parent` doc + `*Translation` children (language fallback pattern)
- Example: CRUISES_QUERY fetches cruise + coalesce cruiseTranslation by language
### Content Schema
- File: `/Users/eyal/Dev/getgo-travel/src/sanity/types.ts`
- Defines TypeScript interfaces for all Sanity docs
- E.g. `SanityCruise`, `SanityTour`, `SanityBlogPost`
- Includes `SanityImage` type with LQIP support
## Routing & Localization
### i18n Setup
- File: `/Users/eyal/Dev/getgo-travel/src/i18n/config.ts`
- Locales: `["en", "vi", "zh", "ko", "ja"]`
- Default: `"en"` (no URL prefix)
- Prefix strategy: `"as-needed"` (en not prefixed, others get `/vi/`, `/zh/`, etc.)
- File: `/Users/eyal/Dev/getgo-travel/src/i18n/routing.ts`
- Exports `routing` object from `next-intl/routing`
- File: `/Users/eyal/Dev/getgo-travel/src/i18n/navigation.ts`
- Re-exports `Link`, `useRouter`, `usePathname` from `next-intl`
- **MUST use these, not `next/link` or `next/navigation`**
- File: `/Users/eyal/Dev/getgo-travel/src/proxy.ts` (8 lines)
- Uses `next-intl/middleware` (NOT middleware.ts)
- Matcher: `/((?!api|_next|studio|.*\\..*)(.*))` — excludes API, studio, static assets
### Dynamic Routes
- Locale-aware: each slug cross-produces with all locales
- Example: `/en/cruises/slug1`, `/vi/cruises/slug1`, etc.
- Query: Fetch all slugs via `*_SLUGS_QUERY`, then map to locales
```
```
### Translations
- Location: `/Users/eyal/Dev/getgo-travel/messages/{locale}.json`
- 5 files: `en.json`, `vi.json`, `zh.json`, `ko.json`, `ja.json`
- Namespaces: `nav`, `metadata`, `homepage`, `common`, etc.
- Function: `getTranslations("namespace")` from `next-intl/server`
- Used in: pages, server components, `generateMetadata()`
- Hook: `useTranslations("namespace")` from `next-intl`
- Used in: client components (marked with `"use client"`)
- Every page component must call `setRequestLocale(locale)` before rendering
- Ensures i18n context propagation
## Component Architecture
### Layout Hierarchy
```
```
- Imports globals.css
- Renders children only
- Plus Jakarta Sans font setup
- NextIntlClientProvider wrapping
- Google Analytics component
- generateStaticParams() for all locales
- Header component
- Main content area (`pt-16` for nav offset)
- Footer component
### Page Routes
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/page.tsx` — Home
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/cruises/page.tsx` — Cruises grid
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/tours/page.tsx` — Tours paginated grid
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/blog/page.tsx` — Blog list
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/explore/page.tsx` — Interactive map
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/about/page.tsx` — About
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/contact/page.tsx` — Contact form
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/cruises/[slug]/page.tsx` — Cruise detail
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/tours/[slug]/page.tsx` — Tour detail
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/blog/[slug]/page.tsx` — Blog post
- `/Users/eyal/Dev/getgo-travel/src/app/api/draft/route.ts` — Draft mode enable
- `/Users/eyal/Dev/getgo-travel/src/app/api/disable-draft/route.ts` — Draft mode disable
- `/Users/eyal/Dev/getgo-travel/src/app/api/revalidate/route.ts` — Revalidate cache
- `/Users/eyal/Dev/getgo-travel/src/app/studio/layout.tsx`
- `/Users/eyal/Dev/getgo-travel/src/app/studio/[[...tool]]/page.tsx`
- Sanity Studio at `/studio` path
### Component Structure
- `header.tsx` — Nav with transparent → solid transition, mobile menu
- `footer.tsx` — Footer with links, contact info
- `language-switcher.tsx` — Locale selector
- `mobile-nav.tsx` — Mobile menu drawer
- `breadcrumbs.tsx` — Breadcrumb navigation
- `cruise/` — `cruise-filters.tsx`, `cruise-grid.tsx`, `image-gallery.tsx`
- `tour/` — `tour-grid.tsx`, `tour-card.tsx`
- `explore/` — `vietnam-map.tsx`, `region-cards.tsx`
- `shared/` — `product-card.tsx`, `stagger-grid.tsx`
- `portable-text.tsx` — Sanity rich text renderer
- shadcn/ui primitives (button, card, dialog, tabs, accordion, etc.)
- 20+ components from Radix UI + Tailwind styling
- `counter.tsx` — Counting animation
- `fade-in.tsx` — Fade-in on scroll
- `stagger-children.tsx` — Staggered list animations
- Uses Framer Motion
### Server vs. Client Components
- All page.tsx files are server components by default
- Fetch Sanity data at server layer
- Call `getTranslations()` server-side
- Pass rendered JSX to client
- `header.tsx`, `mobile-nav.tsx`, `language-switcher.tsx` — Navigation interactivity
- `cruise-filters.tsx`, `tour-grid.tsx` — Client-side filtering/pagination
- `vietnam-map.tsx` — Interactive map with region drill-down
- `animations/*` — Framer Motion components
- Only 1 file: `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/tours/actions.ts` (59 lines)
- Function: `fetchTours(start, end, locale, region?)` — Fetches paginated tours with fallback
- Called from client components to load more tours
## Static Generation & Caching
- Default `revalidate = 60` (1 minute ISR)
- Set at page level: `export const revalidate = 60`
- Dynamic routes use `generateStaticParams()` for pre-rendering
- `sanityFetch()` accepts `tags: ["tour"]`, `tags: ["cruise"]`
- API route `/api/revalidate?tag=tour` triggers selective revalidation
- Supports draft mode: `/api/draft?secret=...` enables preview
## Metadata & SEO
- Every page exports async function (required for locale support)
- Sets: title, description, canonical, alternates (hreflang), OG tags
- Calls `setRequestLocale(locale)` before generating metadata
- Example: `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/page.tsx` (73 lines metadata block)
- File: `/Users/eyal/Dev/getgo-travel/src/lib/structured-data.ts`
- Functions:
- Rendered via `<JsonLdScript>` from `next-seo`
- Provides `<JsonLdScript>` component for custom JSON-LD
- No generic SEO wrapper; site uses manual metadata + JSON-LD
## Utilities & Helpers
- File: `/Users/eyal/Dev/getgo-travel/src/lib/i18n-metadata.ts`
- Function: `getAlternateLanguages(pathname)` — Generates hreflang links for all locales
- File: `/Users/eyal/Dev/getgo-travel/src/lib/utils.ts`
- Function: `cn()` (clsx + tailwind-merge for class composition)
- File: `/Users/eyal/Dev/getgo-travel/src/lib/icon-map.ts`
- Function: `getIcon(iconName)` — Maps string names to lucide-react icons
- `/Users/eyal/Dev/getgo-travel/src/data/regions.ts` — Region definitions
- `/Users/eyal/Dev/getgo-travel/src/data/map-manifest.ts` — Interactive map SVG data
- `/Users/eyal/Dev/getgo-travel/src/lib/constants.ts`
- `TOURS_PAGE_SIZE = 24`
## Error Handling & Loading
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/error.tsx` — Locale error page
- `/Users/eyal/Dev/getgo-travel/src/app/not-found.tsx` — 404 page
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/loading.tsx` — Root loading skeleton
- `/Users/eyal/Dev/getgo-travel/src/app/[locale]/(site)/[slug]/loading.tsx` — Dynamic route loaders
- Uses `<Skeleton>` component from shadcn/ui
- Pages like cruise detail include JS fallback data for demo/offline
- Example: hardcoded `fallbackCruises` in `/cruises/[slug]/page.tsx`
## Build & Deployment
- `pnpm build` — Next.js build (type checking + static generation)
- Type checking: `pnpm exec tsc --noEmit`
- Linting: Biome (migrated from ESLint)
- Requires: `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_TOKEN`
- CDN: Images from `cdn.sanity.io`, external sources via `next/image` optimization
- CSP: Allows Google Analytics, Sanity, image sources
- HSTS, nosniff, frame-ancestors=none
- Studio exempt from CSP restrictions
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
