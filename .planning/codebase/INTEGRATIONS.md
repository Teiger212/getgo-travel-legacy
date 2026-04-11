# External Integrations

**Analysis Date:** 2026-04-11

## APIs & External Services

**Content & CMS:**
- Sanity v3 (sanity.io)
  - SDK: `next-sanity` 12.2.1
  - Image assets: via `@sanity/image-url` 2.1.0 with LQIP (Low Quality Image Placeholder)
  - Auth: API token via `SANITY_API_TOKEN` (server-only)
  - Client: `src/sanity/lib/client.ts` with CDN enabled for production
  - Preview mode: `SANITY_PREVIEW_SECRET` for draft content access

**Analytics & Performance:**
- Google Analytics 4
  - Measurement ID: `NEXT_PUBLIC_GA_MEASUREMENT_ID`
  - Implementation: `src/components/layout/analytics.tsx` with gtag script injection
  - Scope: Page views, user interactions, session tracking

- Vercel Analytics
  - Package: `@vercel/analytics` 2.0.1
  - Implementation: `src/app/[locale]/layout.tsx` (Analytics component)
  - Tracks: Web vitals, traffic patterns

- Vercel Speed Insights
  - Package: `@vercel/speed-insights` 2.0.0
  - Implementation: `src/app/[locale]/layout.tsx` (SpeedInsights component)
  - Monitors: Core Web Vitals (LCP, FID, CLS)

**Email Delivery:**
- Resend (transactional email)
  - API endpoint: `https://api.resend.com/emails`
  - Auth: Bearer token via `RESEND_API_KEY` (server-only)
  - Implementation: `src/app/actions/contact.ts`
  - Use case: Contact form submissions with retry logic (3 attempts, exponential backoff)
  - Sender: Configurable via `RESEND_FROM_EMAIL`, `RESEND_FROM_NAME` (defaults: hello@hello.lanternroute.com, "Lantern Route")
  - Recipients: Configurable via `CONTACT_TO_EMAIL` (defaults: hello@lanternroute.com)

**Email Validation:**
- Email Validator JS (@emailcheck/email-validator-js)
  - Implementation: `src/app/actions/contact.ts`
  - Features: MX record verification, disposable email detection
  - Mode: Fail-open (allows submission if validation fails, prevents false rejections)

**CRM & Automation (TBD):**
- Zoho CRM (reserved for future implementation)
  - Environment variables: `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`
  - Status: Configuration present, implementation pending

## Data Storage

**Databases:**
- None directly integrated at runtime
- Content stored in Sanity v3 (serverless, no local database needed)

**File Storage:**
- Sanity Asset Store (via cdn.sanity.io)
  - Image optimization: Sharp (0.34.5) for LQIP generation
  - CDN access: `https://cdn.sanity.io` (allowed in CSP headers)
  - Formats: AVIF + WebP with automatic fallback

- Local filesystem (development/scripts only)
  - Map assets: `scripts/generate-map-assets.ts` → `public/images/` directory
  - Scrape output: `scripts/output/` directory (transient)

**Caching:**
- Next.js ISR (Incremental Static Regeneration)
  - Default: `revalidate = 3600` (1 hour)
  - Webhook-triggered: `src/app/api/revalidate/route.ts` via Sanity webhooks
  - Tags: `cruise`, `tour`, `blogPost`, `teamMember`, `testimonial`, `siteSettings`
  - CDN: Sanity CDN for production queries

- React `cache()` wrapper
  - Implementation: `src/sanity/lib/fetch.ts`
  - Functions: `getCachedCruise()`, `getCachedTour()`, `getCachedBlogPost()`, etc.
  - Scope: Per-request memoization (prevents N+1 queries in a single render pass)

## Authentication & Identity

**Auth Provider:**
- Custom (none at launch)
- Future planning: Draft mode access via `SANITY_PREVIEW_SECRET` for internal team

**Draft Mode:**
- Sanity draft content preview
  - Secret: `SANITY_PREVIEW_SECRET`
  - Routes: `/api/draft?secret=...&slug=/path` → `/api/disable-draft`
  - Behavior: Switches to `perspective: "previewDrafts"` + preview token + `no-store` cache
  - Use case: Editorial team review before publishing

**API Security:**
- Webhook signature verification (HMAC-SHA256)
  - Implementation: `src/app/api/revalidate/route.ts`
  - Format: Sanity webhook signature header `sanity-webhook-signature` (format: `t=timestamp,v1=hmac`)
  - Validation: Timing-safe comparison via `timingSafeEqual()`
  - Secret: `SANITY_REVALIDATE_SECRET` (server-only)

## Monitoring & Observability

**Error Tracking:**
- Not configured at launch
- Future: Sentry planned (noted in memory as "Sentry before go-live")

**Logs:**
- Console logging (development)
  - Contact form: `console.error("[contact] resend delivery failed", { reason, status })`
  - Webhook validation: Validation failures logged implicitly via response codes
- No centralized log aggregation configured

**Performance Tracking:**
- Vercel Speed Insights (Core Web Vitals)
- Vercel Analytics (traffic patterns)

## CI/CD & Deployment

**Hosting:**
- Vercel (optimized for Next.js 16)
- Preview deployments: Automatic for pull requests
- Production: main branch deployments

**CI Pipeline:**
- Not explicitly configured (relies on Vercel defaults)
- Local pre-commit hooks via husky + lint-staged
  - Runs: `biome check --write --no-errors-on-unmatched`
  - Scope: `*.{ts,tsx,js,jsx,json,css}` files

**Build Process:**
- `pnpm build` → `dotenvx run -- next build`
  - Verifies TypeScript types
  - Generates static pages via `generateStaticParams()`
  - Outputs `.next/` directory
- Type checking: `pnpm exec tsc --noEmit`
- Linting: `pnpm lint` → `biome check src/`

## Environment Configuration

**Required env vars:**
- `NEXT_PUBLIC_SANITY_PROJECT_ID` - Sanity project ID
- `NEXT_PUBLIC_SANITY_DATASET` - Sanity dataset name (default: production)
- `SANITY_API_TOKEN` - Sanity API token for server-side fetching
- `NEXT_PUBLIC_GA_MEASUREMENT_ID` - Google Analytics 4 measurement ID
- `RESEND_API_KEY` - Resend email API key
- `GOOGLE_API_KEY` - Google Generative AI API key (scripts only)
- `SANITY_PREVIEW_SECRET` - Draft mode access token
- `SANITY_REVALIDATE_SECRET` - Webhook signature verification secret

**Optional env vars:**
- `CONTACT_TO_EMAIL` - Inquiry recipient email (defaults to hello@lanternroute.com)
- `RESEND_FROM_EMAIL` - Email sender address (defaults to hello@hello.lanternroute.com)
- `RESEND_FROM_NAME` - Email sender name (defaults to "Lantern Route")
- `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN` - CRM integration (TBD)
- `NEXT_PUBLIC_SITE_URL` - Canonical site URL for metadata (defaults to http://localhost:3000)

**Secrets location:**
- Development: `.env.local` (git-ignored, loaded by dotenvx)
- Production: Vercel environment variables (Settings > Environment Variables)

## Webhooks & Callbacks

**Incoming:**
- Sanity Webhooks → `/api/revalidate`
  - Trigger: On publish/unpublish of any content type
  - Format: JSON POST with HMAC signature verification
  - Payload: Includes `_type` field mapped to revalidation tags
  - Response: `{ revalidated: true, tags: [...] }` or `{ revalidated: false }`
  - Configuration: Managed in Sanity Studio settings (not in code)

**Outgoing:**
- None at launch
- Future: CRM integration via Zoho (webhook payloads for lead enrichment — TBD)

## Third-Party Image Sources

**Remote Image Patterns (CSP Allowlist):**
- `https://cdn.sanity.io` - Sanity asset CDN
- `https://images.unsplash.com` - Stock photos (fallback)
- `https://images.pexels.com` - Stock photos (fallback)

**Image Optimization:**
- Next.js `<Image>` component with automatic AVIF + WebP conversion
- Sharp for LQIP (Low Quality Image Placeholder) generation in Sanity asset metadata

## Content Extraction & Scraping (Scripts Only)

**Firecrawl (@mendable/firecrawl-js):**
- API key: `FIRECRAWL_API_KEY` (scripts only)
- Use case: URL discovery and web scraping
- Scripts:
  - `scripts/scrape-cruises-jina.ts` - Cruise content discovery via Firecrawl map()
  - `scripts/scrape-tours-full.ts` - Tour content extraction with structured data
  - `scripts/scrape-sources.ts` - Multi-source content aggregation

**Jina Reader:**
- Base URL: `https://r.jina.ai/{url}`
- Use case: HTML-to-markdown conversion for content parsing
- Rate limiting: 3-second request delay, 30-second timeout
- Script: `scripts/scrape-cruises-jina.ts`

**Google Generative AI (Scripts Only):**
- Model: Gemini 3.1 Flash (image-preview variant)
- Use case: Map image generation with AI prompt engineering
- Implementation: `scripts/generate-map-variants.ts`
- Config: Retry logic with exponential backoff (4 retries, 5-second initial backoff)

## Data Flow & Patterns

**Static Generation:**
- Pages pre-rendered at build time via `generateStaticParams()` for all locale × slug combinations
- ISR revalidation via Sanity webhook → `/api/revalidate` → `revalidateTag()`
- Cache tags: `cruise`, `tour`, `blogPost`, `teamMember`, `testimonial`, `siteSettings`

**Server Components:**
- Fetch Sanity data via `sanityFetch<T>()` wrapper (handles draft mode detection)
- Draft mode: Uses preview token + `perspective: "previewDrafts"` + `cache: "no-store"`
- Production: Uses CDN + revalidation tags

**Client Components:**
- Load additional data via server actions (`src/app/[locale]/(site)/tours/actions.ts`)
- Example: `fetchTours(start, end, locale, region?)` for paginated tour loading

---

*Integration audit: 2026-04-11*
