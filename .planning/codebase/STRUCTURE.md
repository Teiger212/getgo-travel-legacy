# Codebase Structure

**Analysis Date:** 2026-04-11

## Directory Layout

```
getgo-travel/
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout (global CSS, no UI)
│   │   ├── global-error.tsx              # Global error boundary
│   │   ├── not-found.tsx                 # Root 404 page
│   │   ├── robots.ts                     # SEO robots.txt
│   │   ├── sitemap.ts                    # XML sitemap
│   │   ├── manifest.ts                   # PWA manifest
│   │   ├── apple-icon.tsx                # Apple touch icon
│   │   ├── icon-192.png/route.tsx        # PWA icons
│   │   ├── icon-512.png/route.tsx
│   │   ├── [locale]/
│   │   │   ├── layout.tsx                # Locale layout (fonts, i18n provider)
│   │   │   ├── not-found.tsx             # Locale-aware 404
│   │   │   ├── error.tsx                 # Locale-aware error boundary
│   │   │   └── (site)/
│   │   │       ├── layout.tsx            # Site layout (header, footer, pt-16 offset)
│   │   │       ├── loading.tsx           # Root loading skeleton
│   │   │       ├── page.tsx              # Home page (/)
│   │   │       ├── [...slug]/page.tsx    # Catch-all 404
│   │   │       ├── about/page.tsx
│   │   │       ├── contact/
│   │   │       │   ├── page.tsx
│   │   │       │   └── contact-form.tsx
│   │   │       ├── privacy/page.tsx
│   │   │       ├── terms/page.tsx
│   │   │       ├── explore/page.tsx
│   │   │       ├── cruises/
│   │   │       │   ├── page.tsx          # Cruise listing
│   │   │       │   ├── [slug]/page.tsx   # Cruise detail
│   │   │       │   └── [slug]/loading.tsx
│   │   │       ├── tours/
│   │   │       │   ├── page.tsx          # Tour listing (paginated)
│   │   │       │   ├── actions.ts        # Server actions (fetchTours)
│   │   │       │   ├── [slug]/page.tsx   # Tour detail
│   │   │       │   └── [slug]/loading.tsx
│   │   │       ├── blog/
│   │   │       │   ├── page.tsx          # Blog listing
│   │   │       │   ├── [slug]/page.tsx   # Blog post detail
│   │   │       │   └── [slug]/loading.tsx
│   │   │       └── experiments/
│   │   │           └── hero-qa/page.tsx  # Design exploration
│   │   ├── api/
│   │   │   ├── draft/route.ts            # Enable preview mode
│   │   │   ├── disable-draft/route.ts    # Disable preview mode
│   │   │   └── revalidate/route.ts       # Sanity webhook receiver (HMAC)
│   │   ├── studio/
│   │   │   ├── layout.tsx                # Sanity Studio container
│   │   │   └── [[...tool]]/page.tsx      # Studio tool router
│   │   └── actions/
│   │       ├── contact.ts                # submitContactForm() server action
│   │       └── contact.test.ts
│   ├── components/
│   │   ├── ui/                           # shadcn/ui primitives (button, card, form, etc.)
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── form.tsx
│   │   │   ├── input.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── accordion.tsx
│   │   │   ├── pagination.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── sonner.tsx
│   │   │   └── ... (20+ components)
│   │   ├── shared/                       # Cross-feature UI components
│   │   │   ├── product-card.tsx          # Generic cruise/tour card
│   │   │   ├── product-grid-skeleton.tsx
│   │   │   ├── listing-page-layout.tsx   # Grid + sidebar container
│   │   │   ├── content-page-layout.tsx   # Static page container
│   │   │   ├── cta-section.tsx
│   │   │   ├── filter-bar.tsx            # Mobile filter trigger
│   │   │   ├── filter-sidebar.tsx        # Desktop filter panel
│   │   │   ├── image-gallery.tsx
│   │   │   ├── image-lightbox.tsx
│   │   │   ├── inclusions-exclusions.tsx
│   │   │   ├── inquiry-sidebar.tsx       # Sticky contact form (detail)
│   │   │   ├── empty-state.tsx
│   │   │   ├── portable-text.tsx         # Sanity rich text renderer
│   │   │   ├── price-display.tsx
│   │   │   ├── product-card-badge-label.tsx
│   │   │   ├── product-card-cruise-area-label.tsx
│   │   │   ├── product-card-duration.tsx
│   │   │   ├── product-card-location-label.tsx
│   │   │   ├── best-for-badge.tsx
│   │   │   ├── platform-badge.tsx
│   │   │   ├── related-products.tsx
│   │   │   ├── stagger-grid.tsx
│   │   │   ├── sticky-mobile-cta.tsx
│   │   │   ├── section-header.tsx
│   │   │   └── breadcrumbs.tsx
│   │   ├── layout/                       # Global layout components
│   │   │   ├── header.tsx                # Fixed nav with mobile menu
│   │   │   ├── footer.tsx
│   │   │   ├── mobile-nav.tsx            # Drawer-based mobile navigation
│   │   │   ├── language-switcher.tsx     # Locale selector dropdown
│   │   │   ├── flag-icons.tsx            # Flag emoji map
│   │   │   ├── breadcrumbs.tsx           # Page breadcrumb trail
│   │   │   ├── analytics.tsx             # Google Analytics (no UI)
│   │   │   ├── analytics-provider.tsx    # Analytics context wrapper
│   │   │   └── index.ts                  # Barrel export
│   │   ├── animations/                   # Framer Motion & custom animations
│   │   │   ├── fade-in.tsx               # Scroll-triggered fade-in
│   │   │   ├── stagger-children.tsx      # Staggered list animation
│   │   │   ├── counter.tsx               # Number counter animation
│   │   │   ├── animated-stars.tsx        # Star rating animation
│   │   │   ├── lazy.tsx                  # Lazy loading wrapper
│   │   │   └── index.ts
│   │   ├── cruise/                       # Cruise page features
│   │   │   ├── cruise-grid.tsx           # Cruise listing + client filters
│   │   │   ├── cruise-filters.tsx        # Filter panel (desktop + mobile)
│   │   │   └── booking-stub.tsx          # Placeholder CTA
│   │   ├── tour/                         # Tour page features
│   │   │   ├── tour-grid.tsx             # Tour listing with "Load More"
│   │   │   └── tour-card.tsx             # Tour card variant
│   │   ├── blog/                         # Blog features
│   │   │   ├── blog-grid.tsx             # Blog listing
│   │   │   └── reading-progress.tsx      # Scroll progress bar
│   │   ├── explore/                      # Map & region features
│   │   │   ├── vietnam-map.tsx           # Interactive SVG map
│   │   │   ├── map-section-picker.tsx    # Region selector dropdown
│   │   │   ├── map-detail-view.tsx       # Region detail panel
│   │   │   ├── region-carousel.tsx       # Region card carousel
│   │   │   ├── region-carousel-lazy.tsx  # Lazy-loaded carousel
│   │   │   └── map-data.ts               # Region definitions
│   │   ├── hero/                         # Hero section
│   │   │   ├── hero-section.tsx          # Hero (server component, image)
│   │   │   └── hero-route-animation.tsx  # Route animation (GSAP, client)
│   │   ├── home/                         # Home page sections
│   │   │   ├── testimonials-section.tsx
│   │   │   ├── why-choose-section.tsx
│   │   │   └── home-cta.tsx
│   │   ├── about/                        # About page
│   │   │   └── team-section.tsx
│   │   ├── analytics/                    # Analytics tracking
│   │   │   ├── contact-cta-button.tsx    # Button with event tracking
│   │   │   └── index.ts
│   │   └── json-ld.tsx                   # JSON-LD script renderer
│   ├── hooks/
│   │   ├── use-filter-state.ts           # URL-based filter state manager
│   │   ├── use-filtered-cruises.ts       # Apply filters to cruise list
│   │   └── __tests__/
│   │       └── cruise-filters.test.ts
│   ├── i18n/
│   │   ├── config.ts                     # Locales list, default locale
│   │   ├── routing.ts                    # Locale routing config
│   │   ├── navigation.ts                 # Re-exports (Link, useRouter, usePathname)
│   │   ├── request.ts                    # Server-side i18n setup
│   │   └── __tests__/
│   │       └── config.test.ts
│   ├── lib/
│   │   ├── sanity-mappers.ts             # mapCruiseToCard, mapTourToCard
│   │   ├── cruise-filter-helpers.ts      # Filter predicates (duration, area, price, rating)
│   │   ├── tour-filter-helpers.ts        # Tour-specific filter logic
│   │   ├── structured-data.ts            # JSON-LD builders (TouristTrip, Organization, etc.)
│   │   ├── i18n-metadata.ts              # buildPageMetadata, getAlternateLanguages
│   │   ├── brand.ts                      # getBrandName (server)
│   │   ├── brand-client.ts               # useBrandName (client hook)
│   │   ├── contact-inquiry.ts            # Email building, spam detection, recipients
│   │   ├── icon-map.ts                   # String → lucide-react icon resolver
│   │   ├── best-for-labels.ts            # bestFor segment labels
│   │   ├── format-duration.ts            # "X Days / Y Nights" formatter
│   │   ├── reading-time.ts               # Blog post reading time calculator
│   │   ├── utils.ts                      # cn(), getLqip()
│   │   ├── constants.ts                  # BASE_URL, TOURS_PAGE_SIZE, LOCALE_TO_BCP47, etc.
│   │   ├── analytics/
│   │   │   ├── events.ts                 # Event tracking constants
│   │   │   └── attribution.ts            # UTM + referrer parsing
│   │   ├── schemas/
│   │   │   ├── contact.ts                # Zod schema for contact form
│   │   │   └── index.ts
│   │   └── __tests__/
│   │       ├── sanity-mappers.test.ts
│   │       ├── structured-data.test.ts
│   │       ├── i18n-metadata.test.ts
│   │       ├── cruise-filter-helpers.test.ts
│   │       ├── tour-filter-helpers.test.ts
│   │       ├── contact-inquiry.test.ts
│   │       ├── contact-schema.test.ts
│   │       ├── icon-map.test.ts
│   │       ├── reading-time.test.ts
│   │       ├── attribution.test.ts
│   │       ├── utils-getLqip.test.ts
│   │       ├── product-mappers.test.ts
│   │       └── utils.test.ts
│   ├── data/
│   │   ├── regions.ts                    # 11 tourism regions (halong, hanoi, sapa, etc.)
│   │   ├── navigation.ts                 # Site nav links array
│   │   └── map-manifest.ts               # SVG map asset metadata
│   ├── sanity/
│   │   ├── env.ts                        # Load SANITY_PROJECT_ID, DATASET, API_VERSION
│   │   ├── types.ts                      # Hand-written types + query-derived type aliases
│   │   ├── types.generated.ts            # Auto-generated types from GROQ queries (via pnpm typegen)
│   │   ├── lib/
│   │   │   ├── client.ts                 # createClient(), isSanityConfigured flag
│   │   │   ├── fetch.ts                  # sanityFetch, sanityFetchStatic, cached variants
│   │   │   ├── image.ts                  # urlFor() builder
│   │   │   ├── queries.ts                # 20+ named GROQ queries with translation fallback
│   │   │   └── __tests__/
│   │   │       └── fetch.test.ts
│   │   └── schemas/
│   │       ├── index.ts                  # Barrel export
│   │       ├── cruise.ts                 # Parent doc type
│   │       ├── cruise-translation.ts     # Locale-specific fields
│   │       ├── tour.ts
│   │       ├── tour-translation.ts
│   │       ├── blog-post.ts
│   │       ├── blog-post-translation.ts
│   │       ├── blog-author.ts
│   │       ├── team-member.ts
│   │       ├── team-member-translation.ts
│   │       ├── testimonial.ts
│   │       ├── testimonial-translation.ts
│   │       ├── external-review.ts        # Third-party review citations
│   │       ├── site-settings.ts
│   │       ├── block-content.ts          # Portable text block schema
│   │       ├── fields/
│   │       │   ├── badge.ts              # Badge enum (bestSeller, bestseller, new)
│   │       │   ├── best-for.ts           # Audience segment tags
│   │       │   ├── inclusions.ts         # Inclusions/exclusions array schema
│   │       │   ├── language.ts           # Language enum (en, vi, zh, ko, ja)
│   │       │   ├── media.ts              # Image + optional video fields
│   │       │   ├── product.ts            # Reference to cruise or tour
│   │       │   ├── regions.ts            # Region multi-select
│   │       │   ├── slug.ts               # Slug field config
│   │       │   └── seo.ts                # Title, description, OG image
│   │       └── fields/
│   ├── proxy.ts                          # i18n middleware (next-intl createMiddleware)
│   └── globals.css                       # Tailwind directives + CSS custom properties
├── messages/
│   ├── en.json                           # English translations
│   ├── vi.json                           # Vietnamese
│   ├── zh.json                           # Simplified Chinese
│   ├── ko.json                           # Korean
│   └── ja.json                           # Japanese
├── public/
│   ├── images/
│   │   ├── logo-placeholder.png
│   │   ├── og-home.jpg                   # Open Graph image (home)
│   │   ├── og-cruises.jpg
│   │   ├── og-tours.jpg
│   │   ├── og-blog.jpg
│   │   ├── cruise-placeholder.jpg        # Fallback if Sanity image missing
│   │   ├── tour-placeholder.jpg
│   │   ├── hero/
│   │   │   └── vietnam-map-labeled.webp
│   │   └── regions/                      # Region card images
│   │       ├── halong.jpg
│   │       ├── hanoi.jpg
│   │       ├── sapa.jpg
│   │       └── ... (11 regions)
│   ├── fonts/
│   └── icons/
├── .planning/
│   ├── codebase/                         # This document lives here
│   │   ├── ARCHITECTURE.md
│   │   └── STRUCTURE.md
│   └── phases/                           # Per-phase planning documents
├── .env.example                          # Template for .env.local
├── biome.json                            # Biome linter + formatter config
├── tsconfig.json                         # TypeScript config
├── next.config.ts                        # Next.js app router + image config
├── sanity.config.ts                      # Sanity Studio config
├── package.json                          # pnpm workspaces, scripts, dependencies
├── pnpm-lock.yaml                        # Dependency lock file
└── README.md                             # Project overview
```

## Directory Purposes

**`src/app/`**
- Purpose: Next.js 16 App Router — pages, layouts, API routes
- Contains: All route handlers and page components
- Key files: Root layout, error boundaries, locale/site layouts, page hierarchy

**`src/components/`**
- Purpose: React UI component library
- Contains: Pages components, layout shells, feature-specific modules, UI primitives
- Organized by: Feature (cruise/, tour/, blog/) → Shared (shared/) → UI (ui/)

**`src/sanity/`**
- Purpose: Headless CMS integration
- Contains: Client setup, GROQ queries, schema definitions, type generation
- Key distinction: `schemas/` = Sanity Studio document types; `lib/` = data layer

**`src/i18n/`**
- Purpose: Internationalization setup
- Contains: Locale routing, navigation re-exports, request context
- Used by: Every page, layout, and component that needs locale awareness

**`src/lib/`**
- Purpose: Business logic, utilities, transformers
- Contains: Data mappers (Sanity → UI), filter predicates, helper functions
- Pattern: Pure functions, no side effects, heavily tested

**`src/hooks/`**
- Purpose: Custom React hooks for client-side state management
- Contains: Filter state (URL-based), filtered list derivation
- Usage: Only in client components marked with `"use client"`

**`src/data/`**
- Purpose: Static, non-Sanity content
- Contains: Region definitions, navigation structure, map metadata
- Pattern: Imported directly, not dynamically fetched

**`messages/`**
- Purpose: Translation files (one per locale)
- Contains: Namespaced JSON keys (nav, common, cruises, tours, blog, metadata, error)
- Pattern: Keys are language-agnostic IDs; values are locale-specific strings
- Example: `messages/en.json` → `{ "nav.home": "Home" }`, `messages/vi.json` → `{ "nav.home": "Trang chủ" }`

**`public/images/`**
- Purpose: Static image assets served by Next.js
- Contains: Logo, OG images, regional cards, placeholders
- Pattern: All production images live here; no repo-root images

**`.planning/`**
- Purpose: GSD planning and documentation
- Contains: Phase plans, codebase analysis (this document)
- Pattern: Committed; persists across sessions

## Key File Locations

**Entry Points:**
- `src/app/layout.tsx` — Root layout (wraps all content)
- `src/app/[locale]/layout.tsx` — Locale context provider
- `src/app/[locale]/(site)/layout.tsx` — Site chrome (header, footer)
- `src/app/[locale]/(site)/page.tsx` — Home page

**Configuration:**
- `src/proxy.ts` — i18n middleware (request routing)
- `src/i18n/routing.ts` — Locale + prefix config
- `src/sanity/env.ts` — Sanity credentials
- `sanity.config.ts` — Studio setup

**Core Data Access:**
- `src/sanity/lib/client.ts` — Sanity client initialization
- `src/sanity/lib/fetch.ts` — Fetch wrapper with ISR + draft mode
- `src/sanity/lib/queries.ts` — 20+ GROQ queries

**Feature Pages:**
- `src/app/[locale]/(site)/cruises/page.tsx` — Cruise listing
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — Cruise detail
- `src/app/[locale]/(site)/tours/page.tsx` — Tour listing
- `src/app/[locale]/(site)/tours/[slug]/page.tsx` — Tour detail
- `src/app/[locale]/(site)/blog/page.tsx` — Blog listing
- `src/app/[locale]/(site)/blog/[slug]/page.tsx` — Blog post

**API Routes:**
- `src/app/api/draft/route.ts` — Enable draft mode (preview)
- `src/app/api/disable-draft/route.ts` — Disable draft mode
- `src/app/api/revalidate/route.ts` — Sanity webhook for cache invalidation

**Server Actions:**
- `src/app/actions/contact.ts` — Contact form submission
- `src/app/[locale]/(site)/tours/actions.ts` — Paginated tour fetching

**Testing:**
- `src/lib/__tests__/` — Utility function tests (vitest)
- `src/hooks/__tests__/` — Hook tests
- `src/sanity/lib/__tests__/` — Sanity integration tests
- `src/i18n/__tests__/` — i18n config tests
- `tests/e2e/` — End-to-end tests (Playwright)

## Naming Conventions

**Files:**
- Component files: `kebab-case.tsx` (e.g., `product-card.tsx`, `cruise-grid.tsx`)
- Utility files: `kebab-case.ts` (e.g., `cruise-filter-helpers.ts`, `sanity-mappers.ts`)
- Page files: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx` (Next.js convention)
- Test files: `{name}.test.ts` or `{name}.test.tsx` (co-located or in `__tests__/`)

**Directories:**
- Feature directories: `kebab-case/` (e.g., `cruise/`, `explore/`, `animations/`)
- Nested features: Feature dir → separate file per component (e.g., `cruise/cruise-grid.tsx`, `cruise/cruise-filters.tsx`)

**Components:**
- Export names: `PascalCase` (e.g., `export function ProductCard()`)
- Props interfaces: `{ComponentName}Props` (e.g., `interface ProductCardProps`)
- Type exports: Use `type` keyword for type-only (Biome enforces via `useImportType`)

**Functions:**
- Regular functions: `camelCase` (e.g., `mapCruiseToCard()`, `matchDuration()`)
- Predicates (boolean-returning): Prefix with `is`, `has`, `match`, `should` (e.g., `matchDuration()`)
- Hooks: Prefix with `use` (e.g., `useFilteredCruises()`)

**Constants:**
- GROQ queries: `UPPER_SNAKE_CASE` (e.g., `CRUISES_QUERY`, `FEATURED_CRUISES_QUERY`)
- Config values: `UPPER_SNAKE_CASE` (e.g., `TOURS_PAGE_SIZE = 24`)
- Type-only exports: Use `type` keyword (e.g., `export type ProductCardData`)

## Where to Add New Code

**New Feature Component:**
1. Create feature directory: `src/components/{feature}/`
2. Create component: `src/components/{feature}/{feature-name}.tsx` (PascalCase export)
3. If multiple files: Split into `{component-name}.tsx` per component, barrel export if needed
4. Import shared primitives: `src/components/ui/` or `src/components/shared/`
5. Use i18n: `useTranslations("namespace")` for client, `getTranslations("namespace")` for server

**New Page:**
1. Create directory: `src/app/[locale]/(site)/{route}/`
2. Create page: `page.tsx` (async server component by default)
3. Add metadata: Export `async function generateMetadata()` — call `setRequestLocale(locale)` first
4. Add static params: Export `function generateStaticParams()` — cross-product locales × slugs if dynamic
5. Fetch data: Use `sanityFetch()` or cached variants from `src/sanity/lib/fetch.ts`
6. Map to UI: Use mappers from `src/lib/sanity-mappers.ts` or hand-map as needed
7. Render: Import shared components (`ProductCard`, `ListingPageLayout`, etc.)

**New Server Action:**
1. Create file: `src/app/actions/{action-name}.ts` or co-locate with page
2. Add `"use server"` directive at top
3. Validate input: Use Zod schema from `src/lib/schemas/`
4. Execute: Call `sanityFetch()`, external APIs, etc.
5. Return: Structured result type (success | error)
6. Call from client: Wrap in `useTransition()`, handle result

**New Utility/Helper:**
1. Create file: `src/lib/{utility-name}.ts`
2. Write pure function(s): No side effects, deterministic
3. Add test file: `src/lib/__tests__/{utility-name}.test.ts` (vitest)
4. Export: Named exports (no default export)
5. Import: Use path aliases `@/lib/{utility-name}`

**New Hook:**
1. Create file: `src/hooks/use-{hook-name}.ts`
2. Add `"use client"` if using client APIs (useState, useRouter, etc.)
3. Export: Named export `export function useHookName()`
4. Test: `src/hooks/__tests__/use-{hook-name}.test.ts`
5. Import: Use path aliases `@/hooks/use-{hook-name}`

**New Sanity Query:**
1. Add to `src/sanity/lib/queries.ts` — use `defineQuery()` helper
2. Follow translation fallback pattern: `coalesce(...locale, ...en, ...parent)`
3. Export as `const QUERY_NAME_QUERY = defineQuery(...)`
4. Regenerate types: `pnpm typegen`
5. Use in pages: Import query, call `sanityFetch({ query: QUERY_NAME_QUERY, ... })`

**New Translation Key:**
1. Add to all 5 locale files: `messages/{en,vi,zh,ko,ja}.json`
2. Use namespace path: `common.error`, `cruises.durationLabel`, `metadata.homeTitle`
3. Server access: `getTranslations("namespace")` in server components/actions
4. Client access: `useTranslations("namespace")` in client components
5. Type safety: Keys are strings; values are strings (no i18n type generation at launch)

**New Test:**
1. Co-locate or place in `__tests__/` directory alongside source file
2. Use vitest: `import { describe, it, expect } from "vitest"`
3. Name: `{function-name}.test.ts`
4. Pattern: Arrange-Act-Assert (AAA)
5. Run: `pnpm test` or `pnpm test --watch`

## Special Directories

**`src/sanity/schemas/fields/`**
- Purpose: Reusable schema field definitions (badge, language, regions, slug, etc.)
- Pattern: Export functions that return Sanity field objects (e.g., `export function badgeField()`)
- Usage: Imported into parent schema files to reduce duplication

**`src/components/ui/`**
- Purpose: shadcn/ui components (generated from Radix UI + Tailwind)
- Generated: Yes (via `npx shadcn-ui@latest add {component}`)
- Do NOT edit: Base components; extend via composition in `shared/` or feature directories
- Committed: Yes

**`messages/`**
- Purpose: i18n translation files (one per locale)
- Generated: No (hand-written)
- Committed: Yes
- Pattern: Flat namespace keys (`nav.home`, not `nav: { home: ... }`) for i18n library compatibility

**`.planning/`**
- Purpose: GSD planning artifacts
- Generated: No (written by agents)
- Committed: Yes (persists across sessions)
- Pattern: Phase directories with per-phase plans, shared codebase analysis docs

**`node_modules/`**
- Generated: Yes (via `pnpm install`)
- Committed: No (in `.gitignore`)

**`.next/`**
- Generated: Yes (build output)
- Committed: No
- Contains: Static exports, compiled Next.js internals

---

*Structure analysis: 2026-04-11*
