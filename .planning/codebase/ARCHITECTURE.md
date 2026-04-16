# Architecture

> Last updated: 2026-04-16

## Overview
- Next.js 16 with React 19 & TypeScript 5 (App Router, server-component-first)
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
- **Client**: `src/sanity/lib/client.ts` — `createClient()` from next-sanity, CDN enabled
- **Fetch**: `src/sanity/lib/fetch.ts` — `sanityFetch<T>()` with draft mode, revalidation tags, CDN caching
- **Images**: `src/sanity/lib/image.ts` — `urlFor()` with LQIP from `asset->metadata.lqip`
- **Queries**: `src/sanity/lib/queries.ts` — 20+ named GROQ queries with `coalesce()` translation fallback
- **Pattern**: Parent doc (cruise/tour) + *Translation children per locale, joined via `coalesce()`

### Content Schema (24 files)
- **Types**: `src/sanity/types.ts` (manual interfaces) + `src/sanity/types.generated.ts` (typegen output)
- **Prefixed**: `SanityCruise`, `SanityTour`, `SanityBlogPost`, `SanityTeamMember`, `SanityTestimonial`
- **Special schemas**: `external-review` (third-party reviews), `nurtureJob` (email scheduling)
- **Field schemas**: `src/sanity/schemas/fields/` — reusable field definitions (badge, best-for, inclusions, language, media, product, regions, seo, slug)

## Routing & Localization

### i18n Setup
- **Config**: `src/i18n/config.ts` — locales `["en", "vi", "zh", "ko", "ja"]`, default `"en"`
- **Routing**: `src/i18n/routing.ts` — prefix strategy `"as-needed"` (en not prefixed)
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
- `src/app/[locale]/(site)/[...slug]/page.tsx` — Catch-all (CMS-driven pages)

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

### Sanity Studio
- `src/app/studio/[[...tool]]/page.tsx` — Sanity Studio at `/studio`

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
- `animations/` (6) — fade-in, stagger-children, counter, animated-stars, lazy loader, barrel export
- `blog/` (3) — blog-grid, blog-editorial-cta, reading-progress
- `cruise/` (5) — cruise-filters, cruise-grid, booking-stub, cabin-types-tabs, cruise-itinerary
- `explore/` (6) — vietnam-map, map-detail-view, map-section-picker, region-carousel (+ lazy), map-data
- `hero/` (2) — hero-section, hero-guided-selector
- `home/` (3) — home-cta, testimonials-section, why-choose-section
- `layout/` (8) — header, footer, mobile-nav, language-switcher, breadcrumbs, analytics, analytics-provider, flag-icons
- `shared/` (28) — product-card, filter-bar, filter-sidebar, image-gallery, lightbox, listing-page-layout, content-page-layout, CTAs, badges, price display, etc.
- `shortlist/` (7) — save-button, shortlist-drawer, shortlist-badge, shortlist-email-form, detail-save-cta, landing-tracker (+ tests)
- `tour/` (3) — tour-filters, tour-grid, tour-itinerary
- `ui/` (24) — shadcn/ui primitives (accordion, dialog, form, carousel, tabs, sheet, etc.)

### Server vs. Client Components
- **Server (default)**: All page.tsx files — fetch Sanity data, call `getTranslations()`, render HTML
- **Client** (`"use client"`):
  - Navigation: header, mobile-nav, language-switcher
  - Filters: cruise-filters, tour-filters, filter-bar, filter-sidebar
  - Interactive: vietnam-map, shortlist-drawer, save-button, booking-stub
  - Animations: all framer-motion components
  - Forms: contact form, shortlist-email-form

## Static Generation & Caching
- Default `revalidate = 60` (1 minute ISR)
- Dynamic routes use `generateStaticParams()` cross-product locales x slugs
- `sanityFetch()` accepts tags: `["cruise"]`, `["tour"]`, `["blogPost"]`, etc.
- Webhook at `/api/revalidate` triggers tag-based revalidation
- Draft mode: `/api/draft?secret=...` enables preview perspective

## Metadata & SEO
- Every page exports `async function generateMetadata()` (required for locale)
- Sets: title, description, canonical, alternates (hreflang), OG image
- `setRequestLocale(locale)` called before rendering in every page
- JSON-LD via `src/lib/structured-data.ts`:
  - `buildJsonLdGraph()` — wraps entities in @graph
  - `generateOrganizationJsonLd()` — TravelAgency with optional ratings
  - `generateWebSiteJsonLd()` — Website with publisher
  - `generateTouristTripJsonLd()` — unified for cruises and tours
  - `generateCollectionPageJsonLd()` — listing pages
  - `generateArticleJsonLd()` — BlogPosting
  - `generatePersonJsonLd()` — team members

## Utilities & Helpers
- `src/lib/utils.ts` — `cn()` (clsx + tailwind-merge)
- `src/lib/constants.ts` — BASE_URL, TOURS_PAGE_SIZE, brand config, locale mapping
- `src/lib/brand.ts` / `src/lib/brand-client.ts` — multi-brand resolution
- `src/lib/i18n-metadata.ts` — `getAlternateLanguages()` for hreflang
- `src/lib/icon-map.ts` — `getIcon()` maps string names to lucide-react icons
- `src/lib/product-mappers.ts` / `src/lib/sanity-mappers.ts` — Sanity → component data transforms
- `src/lib/cruise-areas.ts` / `src/lib/cruise-filter-helpers.ts` / `src/lib/tour-filter-helpers.ts` — filter logic
- `src/lib/contact-inquiry.ts` — contact form email delivery
- `src/lib/shortlist-email.ts` — shortlist email with idempotency
- `src/lib/reading-time.ts` — blog reading time estimation
- `src/lib/format-duration.ts` — duration formatting
- `src/lib/best-for-labels.ts` — "best for" badge label resolution
- `src/lib/schemas/contact.ts` / `src/lib/schemas/shortlist.ts` — Zod validation schemas
- `src/lib/analytics/attribution.ts` — UTM parameter capture
- `src/lib/analytics/events.ts` — GA4 custom events
- `src/lib/shortlist/storage.ts` — shortlist localStorage persistence
- `src/lib/shortlist/email-skip-check.ts` — dedup logic for shortlist emails
- `src/data/regions.ts` — 11 Vietnam regions with metadata
- `src/data/navigation.ts` — site navigation config
- `src/data/map-manifest.ts` — interactive map SVG data

## Hooks
- `src/hooks/use-shortlist.ts` — shortlist state management (localStorage + cross-tab sync)
- `src/hooks/use-filter-state.ts` — URL-synced filter state for listing pages

## Error Handling & Loading
- `src/app/[locale]/error.tsx` — locale-aware error boundary
- `src/app/not-found.tsx` — 404 page
- `src/app/[locale]/(site)/loading.tsx` — root loading skeleton
- Skeleton components from shadcn/ui for loading states
- Fallback data in cruise/tour detail pages for demo/offline

## Build & Deployment
- `pnpm build` — Next.js build (type checking + static generation)
- `pnpm exec tsc --noEmit` — type check only
- Linting: Biome v2.4.10
- Pre-commit: husky + lint-staged
- Bundle limit: 4 MB gzip (size-limit)
- Env: dotenvx for encrypted variable management
- Platform: Vercel (with analytics + speed insights)
