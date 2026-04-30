# Architecture

Reference doc. Loaded only when needed — not injected into every Claude turn.

## Overview

- Next.js 16 + React 19 + TypeScript 5 (server-component-first)
- Sanity v5 CMS (schema-driven, parent/child translation pattern)
- next-intl for i18n (en, vi, zh, ko, ja)
- Tailwind CSS 4 with OKLch color system
- shadcn/ui component library (Radix UI primitives)
- Framer Motion for animations

## Request flow

```
Browser → Next.js (proxy.ts locale detection) → [locale] layout → page.tsx
  → sanityFetch() → Sanity CDN (or preview API in draft mode)
  → Server Component renders → Streams HTML to client
  → Client Components hydrate (filters, maps, animations, shortlist)
```

## Sanity CMS integration

- **Client**: `src/sanity/lib/client.ts` — CDN enabled, conditional instantiation
- **Fetch**: `src/sanity/lib/fetch.ts` — `sanityFetch<T>()` with draft mode, revalidation tags
- **Images**: `src/sanity/lib/image.ts` — `urlFor()` with LQIP from `asset->metadata.lqip`
- **Queries**: `src/sanity/lib/queries.ts` — 20+ named GROQ queries with `coalesce()` translation fallback
- **Pattern**: Parent doc + `*Translation` children per locale, joined via `coalesce()`

## Content schema

- Types: `src/sanity/types.ts` (manual) + `src/sanity/types.generated.ts` (typegen)
- Prefixed: `SanityCruise`, `SanityTour`, `SanityBlogPost`, `SanityTeamMember`, `SanityTestimonial`
- Special: `external-review`, `nurtureJob` (email scheduling)
- Field schemas: `src/sanity/schemas/fields/` — reusable (badge, best-for, inclusions, language, media, product, regions, seo, slug)

## Routes

Page routes live under `src/app/[locale]/(site)/`:
- `/` — home
- `/cruises`, `/cruises/[slug]`, `/cruises/area/[area]`
- `/tours`, `/tours/[slug]`, `/tours/region/[region]`
- `/guides`, `/guides/[slug]`
- `/blog`, `/blog/[slug]`
- `/explore` — interactive map
- `/about`, `/contact`, `/faq`, `/privacy`, `/terms`
- `/shortlist`, `/shortlist/unsubscribe`
- `/[...slug]` — locale-aware 404 catch-all

Outside the locale tree:
- `/studio/[[...tool]]` — Sanity Studio
- `/staff/*` — staff sign-in + walk-in form, gated by Auth.js (production only; 404 in preview, open locally)

API routes:
- `/api/auth/[...nextauth]` — Auth.js session routes
- `/api/draft`, `/api/disable-draft` — preview toggle
- `/api/revalidate` — webhook-triggered cache revalidation
- `/api/shortlist/{click,resolve,unsubscribe}`

Server actions:
- `src/app/[locale]/(site)/tours/actions.ts` — `fetchTours()` paginated loader
- `src/app/actions/contact.ts` — contact form with email delivery + retry
- `src/app/actions/shortlist.ts`, `walk-in.ts` — shortlist nurture + staff walk-in capture

## Component hierarchy

```
src/app/[locale]/layout.tsx
  ├── Plus Jakarta Sans + Lora fonts
  ├── NextIntlClientProvider
  ├── Analytics (GA4 + Vercel)
  └── src/app/[locale]/(site)/layout.tsx
        ├── Header (transparent → solid transition)
        ├── Main (pt-16 for nav offset)
        └── Footer
```

Component directories (15 dirs, ~95 files):
- `about/`, `analytics/`, `animations/`, `blog/`, `cruise/`, `explore/`, `hero/`, `home/`, `layout/`, `shared/`, `shortlist/`, `tour/`, `ui/`

Server vs. client:
- Server (default): all `page.tsx` — fetch Sanity, render HTML
- Client: header, mobile-nav, language-switcher, filters, vietnam-map, shortlist, animations, forms

## Caching & static generation

- Default `revalidate = 14400` (4 hour ISR)
- `generateStaticParams()` cross-products locales × slugs for dynamic routes; English builds at deploy time, other locales build on first visit
- Cache tags: `["cruise"]`, `["tour"]`, `["blogPost"]`
- Webhook at `/api/revalidate` triggers tag-based revalidation
- Draft mode: `/api/draft?secret=...` enables preview perspective (CDN off, `previewDrafts` perspective, stega chars on)
- Static fetch helper `sanityFetchStatic<T>()` skips `draftMode()` for build-time use inside `generateStaticParams`

## Metadata & SEO

- `async function generateMetadata()` per page (required for locale)
- Sets: title, description, canonical, hreflang alternates, OG image
- JSON-LD via `src/lib/structured-data.ts`: TravelAgency, TouristTrip, BlogPosting, CollectionPage, Person, WebSite

## Utilities & helpers

- `src/lib/utils.ts` — `cn()` (clsx + tailwind-merge)
- `src/lib/constants.ts` — BASE_URL, TOURS_PAGE_SIZE, brand config, locale mapping
- `src/lib/brand.ts` / `brand-client.ts` — brand config resolution (name, email, hero copy)
- `src/lib/i18n-metadata.ts` — `getAlternateLanguages()` for hreflang
- `src/lib/icon-map.ts` — string → lucide-react icon map
- `src/lib/product-mappers.ts`, `sanity-mappers.ts` — Sanity → component data transforms
- `src/lib/contact-inquiry.ts`, `shortlist-email.ts` — email flows
- `src/lib/schemas/` — Zod validation
- `src/lib/analytics/{attribution,events}.ts` — UTM + GA4 events
- `src/data/{regions,navigation,map-manifest}.ts` — static data

## Hooks

- `src/hooks/use-shortlist.ts` — localStorage + cross-tab sync
- `src/hooks/use-filter-state.ts` — URL-synced filter state

## Error boundaries

- `src/app/[locale]/error.tsx` — locale-aware
- `src/app/not-found.tsx`
- `src/app/[locale]/(site)/loading.tsx`
- Fallback data in cruise/tour detail pages for demo/offline

## Build & deploy

- `pnpm build` — type check + static generation
- Biome v2.4.10 linting; husky + lint-staged pre-commit
- Bundle limit: 4 MB gzip (size-limit)
- Env: dotenvx encrypted files
- Platform: Vercel (analytics + speed insights)

## i18n setup

- Config: `src/i18n/config.ts` — locales, default `"en"`, prefix `"as-needed"`
- Navigation: `src/i18n/navigation.ts` — re-exports `Link`, `useRouter`, `usePathname`
- Proxy: `src/proxy.ts` (NOT `middleware.ts` — Next.js 16 renamed it)
