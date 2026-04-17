# External Integrations

> Last updated: 2026-04-16

## Sanity CMS (Primary Data Source)
- **Package**: next-sanity v12.2.2 + sanity v5.20.0
- **Client**: `src/sanity/lib/client.ts` — CDN-enabled, conditional instantiation
- **Fetch wrapper**: `src/sanity/lib/fetch.ts` — `sanityFetch<T>()` with draft mode detection, revalidation tags
- **Image helper**: `src/sanity/lib/image.ts` — `urlFor()` via @sanity/image-url
- **Studio**: `/studio` route with structure tool + vision plugin + Vietnamese locale
- **Schemas**: 24 files in `src/sanity/schemas/` including field schemas subdirectory
  - Content types: cruise, tour, blog-post, team-member, testimonial, external-review, nurtureJob
  - Each content type has parent + translation child documents (language fallback pattern)
- **Webhook**: `/api/revalidate` — tag-based revalidation triggered by Sanity webhook
- **Draft mode**: `/api/draft` (enable) + `/api/disable-draft` (disable) with secret validation
- **Cache tags**: cruise, tour, blogPost, siteSettings, teamMember, testimonial

## Resend (Transactional Email)
- **Package**: resend v6.10.0
- **Email templates**: React Email components in `src/emails/`
- **Contact form**: `src/lib/contact-inquiry.ts` — sends inquiry emails with MX validation
- **Shortlist emails**: `src/lib/shortlist-email.ts` — sends saved shortlist links with idempotency keys
- **Validation**: @emailcheck/email-validator-js for MX record verification (fail-open pattern)
- **Domain**: hello@lanternroute.com (production), configured via brand config
- **Dev preview**: `pnpm email:dev` serves email template preview UI

## Shortlist System (API Routes)
- **Click tracking**: `/api/shortlist/click` — records shortlist email link clicks
- **Resolve**: `/api/shortlist/resolve` — resolves shortlist data from email links
- **Unsubscribe**: `/api/shortlist/unsubscribe` — handles email unsubscribe requests
- **Client storage**: localStorage + cookie persistence, cross-tab sync via `useSyncExternalStore`
- **Hook**: `src/hooks/use-shortlist.ts`

## Google Analytics 4
- **Component**: `src/components/layout/analytics.tsx`
- **Provider**: `src/components/layout/analytics-provider.tsx`
- **Tracking**: `src/lib/analytics/events.ts` — custom event tracking
- **Attribution**: `src/lib/analytics/attribution.ts` — UTM parameter capture
- **Config**: `NEXT_PUBLIC_GA_ID` environment variable

## Vercel Analytics
- **Packages**: @vercel/analytics v2.0.1 + @vercel/speed-insights v2.0.0
- **Purpose**: Web Vitals monitoring, page view tracking

## AI SDKs (Scripts Only — Not Runtime)
- **Google GenAI**: @google/genai v1.47.0 — content auditing, map asset generation, translation rewriting
- **Anthropic**: @anthropic-ai/sdk v0.80.0 — tour audit synthesis
- **OpenAI**: openai v6.34.0 — content generation
- **Firecrawl**: @mendable/firecrawl-js v4.18.0 — web scraping for content sourcing
- All used in `scripts/*.ts` only, never imported from `src/`

## Multi-Brand Architecture
- **Config**: `src/lib/constants.ts` — `BrandConfig` interface with name, email, hero overrides
- **Server helper**: `src/lib/brand.ts` — `getBrandName()`, `getBrandEmail()` (reads hostname from headers)
- **Client helper**: `src/lib/brand-client.ts` — `useBrandName()` hook
- **Production**: lanternroute.com → "Lantern Route"
- **Previews**: *.vercel.app → "GetGo Travel" (neutral copy for partner demos)
- **Resolution**: `getBrandConfigFromHostname()` — exact match then suffix fallback
