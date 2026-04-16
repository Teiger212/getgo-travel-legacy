# Technology Stack

> Last updated: 2026-04-16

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
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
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
  - Setup: `vitest.setup.ts` with @testing-library/jest-dom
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
