# Architecture

**Analysis Date:** 2026-04-11

## Pattern Overview

**Overall:** Multi-layer Next.js 16 (App Router) with Sanity v3 CMS as headless backend, i18n via next-intl, and component-driven UI via shadcn/ui + Framer Motion.

**Key Characteristics:**
- Server components by default; client components for interactivity only
- Content fetched from Sanity CMS with ISR (Incremental Static Regeneration) and draft mode support
- Translation-aware GROQ queries with language fallback (requested locale → English)
- Locale-prefixed routing (en=no prefix, others get `/vi/`, `/zh/`, `/ko/`, `/ja/`)
- Centralized data mappers bridge Sanity schema to UI shape

## Layers

**Sanity CMS (Content):**
- Purpose: Single source of truth for all content (cruises, tours, blog, team, testimonials, site settings)
- Location: `src/sanity/`
- Contains: Schema definitions (`schemas/*.ts`), queries (`lib/queries.ts`), types (`types.ts`, `types.generated.ts`), client initialization (`lib/client.ts`), fetch wrapper (`lib/fetch.ts`), image utilities (`lib/image.ts`)
- Depends on: Environment variables (`env.ts`)
- Used by: All pages and server components that render content

**Data Fetching (Server):**
- Purpose: Sealed API boundary between Sanity and React components. Wraps `sanityFetch()` with caching and draft mode detection
- Location: `src/sanity/lib/fetch.ts`
- Contains:
  - `sanityFetch<T>()` — Primary fetch wrapper with ISR + draft mode detection
  - `sanityFetchStatic<T>()` — Draft-mode-safe variant for SSG pages (no `draftMode()` call)
  - Cached variants: `getCachedCruise()`, `getCachedTour()`, `getCachedBlogPost()`, `getCachedSiteSettings()` — React `cache()` wrapped
  - Stega-free variants: `getCachedCruiseMeta()`, `getCachedTourMeta()`, etc. — metadata-safe (no invisible stega chars)
- Depends on: Sanity client, draft mode API
- Used by: All page components and server actions

**Utilities & Mappers:**
- Purpose: Transform domain models (Sanity docs) to UI shapes; provide shared helpers
- Location: `src/lib/`
- Contains:
  - `sanity-mappers.ts`: `mapCruiseToCard()`, `mapTourToCard()` — Convert Sanity docs to `ProductCardData`
  - `structured-data.ts`: JSON-LD builders for SEO (TouristTrip, Organization, BreadcrumbList, etc.)
  - `i18n-metadata.ts`: `buildPageMetadata()`, `getAlternateLanguages()` — Metadata + hreflang generation
  - `cruise-filter-helpers.ts`, `tour-filter-helpers.ts`: Predicates for client-side filtering
  - `contact-inquiry.ts`: Email building and spam detection for contact forms
  - `icon-map.ts`: String name → lucide-react icon resolver
  - `utils.ts`: `cn()` (clsx + tailwind-merge), `getLqip()` (LQIP extraction)
  - `constants.ts`: Page size, locale mappings, base URL
- Depends on: Sanity types, i18n config
- Used by: Components and page components

**i18n (Localization):**
- Purpose: Multi-locale routing, message management, translation context
- Location: `src/i18n/`
- Contains:
  - `routing.ts`: `routing` object with locales, prefix strategy
  - `config.ts`: Locale list and default locale
  - `navigation.ts`: Re-exports from `next-intl` (Link, useRouter, usePathname)
  - `request.ts`: Request-scoped i18n setup for server components
- Depends on: next-intl v4.8.3
- Used by: Layout, pages, and all components; proxy.ts middleware

**Proxy & Middleware:**
- Purpose: Locale detection and routing via i18n middleware
- Location: `src/proxy.ts` (named as such, not `middleware.ts` — Next.js 16 uses `createMiddleware` from next-intl)
- Contains: Matcher that excludes API, static assets, studio
- Used by: Next.js request pipeline (automatic)

**Pages & Routing:**
- Purpose: Entry points for content discovery and detail views
- Location: `src/app/[locale]/(site)/`
- Patterns:
  - `page.tsx`: Server components calling `setRequestLocale()`, fetching via `sanityFetch()`, generating metadata
  - `generateMetadata()`: Async function (required for locale support) — calls `setRequestLocale()` and `getTranslations("metadata")`
  - `generateStaticParams()`: Cross-products locales × slugs for static generation
  - Loading states via `loading.tsx` and `<Suspense>`
  - Error boundaries via `error.tsx` (client error boundary)
- Routes:
  - `page.tsx` — Home
  - `cruises/page.tsx` — Cruise listing (server-side fetch + client-side filtering)
  - `cruises/[slug]/page.tsx` — Cruise detail with dynamic static generation
  - `tours/page.tsx` — Tour listing with pagination (client component + server actions)
  - `tours/[slug]/page.tsx` — Tour detail
  - `blog/page.tsx` — Blog listing (paginated, server-side)
  - `blog/[slug]/page.tsx` — Blog post detail (with related products sidebar)
  - `explore/page.tsx` — Interactive Vietnam map with region drill-down
  - `about/page.tsx`, `contact/page.tsx`, `privacy/page.tsx`, `terms/page.tsx`
  - `[...slug]/page.tsx` — Catch-all for undefined routes (returns 404)
- Depends on: Sanity fetch, mappers, i18n, translation files

**Components (Feature):**
- Purpose: Reusable, feature-specific UI building blocks
- Location: `src/components/{feature}/`
- Examples:
  - `cruise/`: `cruise-grid.tsx` (client, filters + grid), `cruise-filters.tsx` (client, filter state)
  - `tour/`: `tour-grid.tsx` (client pagination)
  - `blog/`: `blog-grid.tsx`, `reading-progress.tsx`
  - `explore/`: `vietnam-map.tsx` (interactive SVG), `region-carousel.tsx`, `map-detail-view.tsx`
  - `hero/`: `hero-section.tsx` (server), `hero-route-animation.tsx` (client, GSAP animation)
  - `home/`: `testimonials-section.tsx`, `why-choose-section.tsx`, `home-cta.tsx`
  - `about/`: `team-section.tsx`
  - `animations/`: `fade-in.tsx` (Framer Motion), `stagger-children.tsx`, `counter.tsx`
  - `layout/`: `header.tsx`, `footer.tsx`, `mobile-nav.tsx`, `language-switcher.tsx`, `breadcrumbs.tsx`, `analytics.tsx`
- Depends on: shadcn/ui, Framer Motion, lucide-react, i18n navigation, utilities

**Components (Shared):**
- Purpose: Cross-feature UI elements
- Location: `src/components/shared/`
- Contains:
  - `product-card.tsx`: `ProductCard` — Generic cruise/tour card with image, duration, price, rating, badge
  - `product-grid-skeleton.tsx`: Loading placeholder
  - `listing-page-layout.tsx`, `content-page-layout.tsx`: Page container helpers
  - `cta-section.tsx`: Call-to-action section with heading + subheading
  - `filter-bar.tsx`, `filter-sidebar.tsx`: Filter UI containers
  - `image-gallery.tsx`, `image-lightbox.tsx`: Image browsing
  - `inclusions-exclusions.tsx`: Itinerary/inclusions detail cards
  - `inquiry-sidebar.tsx`: Sticky contact form (detail page)
  - `portable-text.tsx`: Sanity rich text renderer via @portabletext/react
  - `price-display.tsx`: Formatted price with currency
  - `empty-state.tsx`: No results placeholder
  - Supporting badges: `best-for-badge.tsx`, `product-card-badge-label.tsx`, `product-card-duration.tsx`, `product-card-location-label.tsx`, `platform-badge.tsx`
  - `related-products.tsx`, `stagger-grid.tsx`, `sticky-mobile-cta.tsx`, `section-header.tsx`
- Depends on: shadcn/ui, Sanity types, utilities

**Components (UI):**
- Purpose: shadcn/ui primitives (Radix + Tailwind)
- Location: `src/components/ui/`
- Contains: button, card, dialog, form, input, label, tabs, accordion, pagination, skeleton, etc.

**Data & Configuration:**
- Purpose: Static data, region definitions, navigation links, icon mappings
- Location: `src/data/`
- Contains:
  - `regions.ts`: 11 tourism regions (halong, hanoi, sapa, northeast, ninhbinh, hue, hoian, dalat, hochiminh, southcoast, mekonг) with province IDs and links
  - `navigation.ts`: Site navigation link array
  - `map-manifest.ts`: SVG map asset paths and region metadata
- Used by: Pages, components, filters

**Server Actions:**
- Purpose: Form submissions and mutations on the server
- Location: `src/app/actions/` and `src/app/[locale]/(site)/tours/actions.ts`
- Contains:
  - `contact.ts`: `submitContactForm()` — Validates, spam-checks, sends via Resend API with retry logic
  - `tours/actions.ts`: `fetchTours()`, `fetchAllTours()` — Paginated tour fetching with region filtering (used by client component)
- Depends on: Sanity fetch, validation schemas, Resend API
- Used by: Client components via `useTransition()`

**Hooks:**
- Purpose: Client-side state management and derived state
- Location: `src/hooks/`
- Contains:
  - `use-filter-state.ts`: URL-based filter state (reads/writes query params)
  - `use-filtered-cruises.ts`: Applies client-side predicates to cruise list (duration, area, price, etc.)
- Depends on: next-intl navigation, i18n config
- Used by: Client components (cruise-grid, filters)

**Styling:**
- Purpose: CSS global setup
- Location: `src/app/globals.css`
- Contains: Tailwind directives, CSS variables for colors (emerald-bay, golden-hour, midnight-karst, jade-mist, warm-sand)

## Data Flow

**Page Load (Server → Client):**

1. Request arrives at locale router (`proxy.ts` detects locale)
2. Next.js renders `layout.tsx` → `[locale]/layout.tsx` → `(site)/layout.tsx`
3. Page component (`page.tsx`) calls `setRequestLocale()` to set i18n context
4. Page fetches Sanity data via `sanityFetch()`:
   - Checks draft mode (enabled via `/api/draft?secret=...`)
   - If draft: uses preview token, disables CDN, caches `no-store`
   - If production: uses CDN, applies ISR revalidate time
5. Mappers transform Sanity docs to UI shapes (e.g., `mapCruiseToCard()`)
6. `generateMetadata()` separately fetches for SEO (using stega-free variant)
7. Components render server-side HTML
8. Client hydrates with `NextIntlClientProvider` (provides translations)
9. Client components attach event listeners, form handlers, filter state

**Client-Side Filtering (Cruises):**

1. User opens `/cruises` page
2. Server fetches all cruises, renders `<CruiseGrid>`
3. `<CruiseGrid>` is client component, calls `useFilteredCruises()` hook
4. Hook reads URL query params via `useRouter()` (from `@/i18n/navigation`)
5. Hook applies filter predicates from `cruise-filter-helpers.ts` (duration, area, price, rating, bestFor)
6. User clicks filter → updates URL via `router.replace()`
7. Hook re-evaluates, component re-renders
8. No server round-trip (URL-based state)

**Pagination (Tours):**

1. User opens `/tours` page
2. Server fetches first 24 tours via `fetchTours(0, 24, locale)`
3. Client renders `<TourGrid>` with results + "Load More" button
4. User clicks "Load More"
5. `useTransition()` state marks loading, server action `fetchTours(24, 48, locale)` fires
6. Results append to state, component re-renders
7. Supports region filtering via URL param → `fetchTours(0, 24, locale, "halong")`

**Draft Mode & Preview:**

1. Editor clicks preview link in Sanity Studio
2. Link calls `/api/draft?secret={SANITY_PREVIEW_SECRET}&slug=/cruises/xyz`
3. API sets `draftMode()` cookie, redirects to slug
4. Page renders with `draftMode().isEnabled == true`
5. `sanityFetch()` detects draft, uses preview token, disables CDN, no caching
6. Page shows draft content; other requests still serve CDN

**Cache Invalidation (Webhook):**

1. Content publishes in Sanity Studio
2. Studio sends webhook to `/api/revalidate` with HMAC signature
3. API verifies signature (timing-safe), extracts `_type`
4. Maps type to tag (`cruise` → `["cruise"]`)
5. Calls `revalidateTag("cruise")`
6. Next.js invalidates all ISR pages tagged with `["cruise"]`
7. Next page request triggers regeneration

**State Management:**

- **URL-based filters:** Cruises page reads `?duration=day&area=halong` from URL, applies locally, no server needed
- **React Query-like caching:** `React.cache()` memoizes `getCachedCruise()` calls within a request
- **Client component state:** `useState()` for UI state (mobile nav open, filter panel open, pagination offset)
- **Transient state:** `useTransition()` for server action pending states

## Key Abstractions

**ProductCardData (UI Shape):**
- Purpose: Normalize cruise and tour data into a single card interface
- Examples: `src/components/shared/product-card.tsx`, `src/lib/sanity-mappers.ts`
- Pattern: Mappers extract from Sanity, strip i18n complexity (name, price, image, slug, rating, etc.), pass to `<ProductCard>`
- Transport: Passed as props from server components to client components (pre-rendered in server HTML)

**Filter Predicates (Pure Functions):**
- Purpose: Encapsulate filter logic; decoupled from UI
- Examples: `src/lib/cruise-filter-helpers.ts` (matchDuration, matchPrice, matchCruiseArea, matchRating, matchBestFor, sortCruises)
- Pattern: `(filterValue: unknown[], itemValue: unknown) => boolean` — no side effects, pure logic
- Used by: `useFilteredCruises()` hook, tested in vitest

**Sanity Query Builder (Template Literals):**
- Purpose: Type-safe GROQ queries with i18n fallback pattern
- Examples: `src/sanity/lib/queries.ts`
- Pattern:
  - Shared consts: `const PRODUCT_LIST_TRANSLATION_FIELDS = "name, description, groupSize, highlights"`
  - Template interpolation: `` `... coalesce( *[_type == "cruiseTranslation" && ... language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} }, ... )` ``
  - Sanity TypeGen walks the AST, resolves const refs for type generation
  - Fallback chain: requested locale → English → parent fields

**Localized Navigation:**
- Purpose: Route links across all 5 locales without duplication
- Examples: `src/i18n/navigation.ts` (re-exports from next-intl)
- Pattern: Use `<Link from="@/i18n/navigation"` instead of `next/link` — automatically prefixes locale
- Never use: `next/link`, `next/navigation` — they don't know about locale context

## Entry Points

**Web Entry Point:**
- Location: `src/app/layout.tsx` → `src/app/[locale]/layout.tsx` → `src/app/[locale]/(site)/layout.tsx`
- Triggers: Browser requests any URL
- Responsibilities:
  - `layout.tsx`: Root wrapper (global CSS, providers)
  - `[locale]/layout.tsx`: Font setup, locale validation, NextIntlClientProvider, analytics
  - `(site)/layout.tsx`: Header + footer, sticky nav offset
- Pattern: Each layout composes child layouts; pages render at the leaf

**API Entry Points:**
- `/api/draft` — Enable preview mode (requires secret)
- `/api/disable-draft` — Disable preview mode
- `/api/revalidate` — Webhook receiver for Sanity publish events (HMAC-verified)

**Server Action Entry Points:**
- `submitContactForm(data)` — Contact form submission; validates, spam-checks, sends email
- `fetchTours(start, end, locale, region?)` — Paginated tour fetch with optional region filter

## Error Handling

**Strategy:** Graceful degradation — fallback content when fetch fails; user-friendly error pages.

**Patterns:**

- **Page-level errors:** `src/app/[locale]/error.tsx` — Client error boundary catching render errors
- **Global error:** `src/app/global-error.tsx` — Handles root layout errors
- **Not found:** `src/app/not-found.tsx` and `src/app/[locale]/not-found.tsx` — 404 pages
- **API errors:** Try-catch in server actions; return structured error type
- **Sanity fetch failures:** `sanityFetch()` returns `null` if Sanity is not configured or request fails; pages check for null and render empty state or fallback data
- **Example:** Cruise detail page includes hardcoded `fallbackCruises` for offline rendering if Sanity fetch fails

**Validation:**
- Contact form: `zod` schema `src/lib/schemas/contact.ts` validates email, name, message
- Tour region: Server action validates against `tourismRegions` IDs
- Locale validation: Pages check `hasLocale(routing.locales, locale)` before rendering; returns `notFound()` if invalid

## Cross-Cutting Concerns

**Logging:** `console.error()` in error boundaries; no centralized logging framework at launch.

**Validation:**
- Server actions: Zod schemas (`contact.ts`)
- Sanity queries: TypeScript types generated from GROQ queries
- Route params: Locale checked in `[locale]/layout.tsx`, slug checked in dynamic routes via `generateStaticParams()`

**Authentication:** None at launch. Future: Implement via Sanity API tokens for preview access (already partially done via `/api/draft`).

**Authorization:** Draft mode gated by `SANITY_PREVIEW_SECRET` env var. Revalidate endpoint gated by `SANITY_REVALIDATE_SECRET` (HMAC).

**Analytics:**
- Client-side: Google Analytics via `src/components/layout/analytics.tsx`
- Events: Custom event tracking in `src/lib/analytics/events.ts` (page views, CTA clicks, filter interactions)
- Attribution: `src/lib/analytics/attribution.ts` — UTM param parsing, referrer tracking

**Performance:**
- Image optimization: `next/image` with `loading="lazy"`, LQIP blur placeholders
- Bundle splitting: Dynamic imports for modals (`next/dynamic`)
- CSS-in-JS: None; Tailwind + Framer Motion for animations
- Code splitting: Components lazy via `React.lazy()` in `explore/region-carousel-lazy.tsx`

**Internationalization:**
- Translations: JSON files in `messages/{locale}.json`, namespaced keys (nav, common, cruises, tours, blog, error, metadata)
- Server components: `getTranslations("namespace")` from `next-intl/server`
- Client components: `useTranslations("namespace")` from `next-intl`
- Every page: Calls `setRequestLocale(locale)` before rendering
- Every metadata: Async function calling `setRequestLocale()` before `getTranslations()`
- SEO: `hreflang` alternates set via `getAlternateLanguages(pathname)` in metadata

---

*Architecture analysis: 2026-04-11*
