# Technology Stack

**Analysis Date:** 2026-04-11

## Languages

**Primary:**
- TypeScript 5.x - Full application, strict mode enabled (`src/` directory, configuration in `tsconfig.json`)

**Secondary:**
- JavaScript - PostCSS configuration (`postcss.config.mjs`)

## Runtime

**Environment:**
- Node.js - Specified via package manager, development and production execution
- Package Manager: pnpm 10.32.1 with lockfile (`pnpm-lock.yaml`)

**Runtime Execution:**
- Next.js 16.2.1 App Router with React 19.2.4 (JSX transform via `react-jsx`)
- dotenvx 1.59.1 for environment variable management (scripts: `dev`, `build`, `start` use `dotenvx run --`)

## Frameworks

**Core Web:**
- Next.js 16.2.1 - Full-stack React framework with App Router
- React 19.2.4 - UI rendering engine with React 19 JSX transform
- next-intl 4.8.3 - Internationalization for 5 locales (en, vi, zh, ko, ja) via `src/i18n/request.ts`

**Component Library & Styling:**
- Tailwind CSS 4 - Utility-first CSS via `@tailwindcss/postcss` plugin (`postcss.config.mjs`)
- shadcn/ui - Accessible component primitives built on Radix UI
- Radix UI 1.4.3 - Headless UI components (`components/ui/` directory)
- class-variance-authority 0.7.1 - Component variant management
- clsx 2.1.1, tailwind-merge 3.5.0 - Class composition utilities via `cn()` helper

**Typography:**
- Plus Jakarta Sans via `next/font/google` (400, 500, 600, 700, 800 weights)
- Lora serif for hero headlines via `next/font/google`

**Forms & Validation:**
- react-hook-form 7.72.1 - Form state management
- @hookform/resolvers 5.2.2 - Schema integration
- zod 4.3.6 - TypeScript-first schema validation
- react-day-picker 9.14.0 - Date input component

**Animation & Motion:**
- Framer Motion 12.36.0 - Declarative animations, scroll reveals
- gsap 3.14.2, @gsap/react 2.1.2 - GSAP for advanced motion (hero animations)
- Embla Carousel React 8.6.0 - Carousel component

**Testing:**
- Vitest 4.1.0 - Unit/integration test runner (`vitest.config.ts`)
- @playwright/test 1.58.2 - E2E browser automation tests
- @testing-library/react 16.3.2, @testing-library/jest-dom 6.9.1 - Component testing utilities
- @testing-library/user-event 14.6.1 - User interaction simulation
- jsdom 29.0.1 - DOM environment for tests
- msw 2.12.14 - Mock Service Worker for API mocking
- @vitest/coverage-v8 4.1.0 - Code coverage reporting

**Build & Dev Tools:**
- Biome 2.4.8 - Unified formatter + linter (replaces ESLint, configuration: `biome.json`)
- tsx 4.21.0 - TypeScript script executor for `scripts/` directory
- size-limit 12.0.1 - JavaScript bundle size tracking

**Code Organization:**
- husky 9.1.7 - Git hooks manager
- lint-staged 16.4.0 - Pre-commit linting and formatting

## Key Dependencies

**Critical:**
- next-sanity 12.2.1 - Sanity.io client integration (`src/sanity/lib/client.ts`)
- @sanity/image-url 2.1.0 - Image asset URL builder with LQIP support
- sanity 5.18.0 - Headless CMS with Studio (`sanity.config.ts`, Studio at `/studio`)

**Content & Data:**
- @portabletext/react 6.0.3 - Sanity rich text (block content) renderer
- date-fns 4.1.0 - Date manipulation utilities
- @svg-maps/vietnam 2.0.0 - Vietnam regional boundary SVG maps

**Images & Media:**
- sharp 0.34.5 - Image optimization, LQIP generation for Sanity assets
- next/image - Built-in Next.js image optimization with AVIF + WebP formats

**SEO & Metadata:**
- next-seo 7.2.0 - JSON-LD structured data (TouristTrip, Article, BreadcrumbList)
- lucide-react 1.7.0 - SVG icon library
- @icons-pack/react-simple-icons 13.13.0 - Social media icons

**UI Utilities:**
- next-themes 0.4.6 - Theme provider (light mode only at launch)
- sonner 2.0.7 - Toast notification library

**Email & Contact:**
- @emailcheck/email-validator-js 3.4.3 - Email validation with MX lookup and disposable check

**Analytics & Monitoring:**
- @vercel/analytics 2.0.1 - Vercel Web Analytics
- @vercel/speed-insights 2.0.0 - Vercel Speed Insights (Core Web Vitals)

**AI & Automation (Script-Only):**
- @google/generative-ai 0.24.1 - Google Gemini API for map generation (`scripts/generate-map-variants.ts`)
- @google/genai 1.47.0 - Alternative Google AI SDK
- @anthropic-ai/sdk 0.80.0 - Anthropic Claude API (reserved for future use)
- @mendable/firecrawl-js 4.18.0 - Web scraping with LLM extraction (`scripts/scrape-*.ts`)
- firecrawl 4.18.0 - Firecrawl SDK (duplicate registration)

## Configuration

**Environment:**
- File: `.env.example` (production) + `.env.local` (git-ignored)
- Variables prefixed with `NEXT_PUBLIC_` exposed to browser
- Server-only variables: `SANITY_API_TOKEN`, `ZOHO_*`, `RESEND_API_KEY`, `GOOGLE_API_KEY`, `SANITY_*_SECRET`
- Public variables: `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_SITE_URL`

**Build Configuration:**
- `next.config.ts` - Image formats (AVIF + WebP), remote patterns (cdn.sanity.io), security headers (CSP, HSTS, X-Frame-Options)
- `tsconfig.json` - Target ES2017, strict mode, bundler resolution, path alias `@/*` → `./src/*`
- `biome.json` - 2-space indentation, 100-char line width, double quotes, trailing commas, `asNeeded` semicolons
- `vitest.config.ts` - jsdom environment, setup files, coverage reporting (v8)
- `postcss.config.mjs` - Tailwind CSS v4 plugin
- `components.json` - shadcn/ui component alias configuration

**Git Configuration:**
- `.gitignore` - Excludes root-level images (`/*.png`, `/*.jpg`, etc.), Sanity Studio, Next.js build artifacts
- `biome.json` - VCS integration with git, uses `.gitignore`, default branch: main
- Git worktrees supported via `.claude/worktrees/agent-*/` pattern

**Code Quality Gates:**
- Biome linter: type-aware imports, exhaustive dependencies, hook placement
- Pre-commit hooks via husky + lint-staged (runs `biome check --write --no-errors-on-unmatched`)
- Bundle size limit: 3.5 MB (gzip) for total JS chunks

## Platform Requirements

**Development:**
- Node.js (via pnpm lockfile compatibility)
- pnpm 10.32.1
- TypeScript 5.x
- Available port 3000 for dev server

**Production:**
- Vercel deployment (optimized for Next.js 16)
- Environment variables: Sanity credentials, analytics ID, email service keys
- CDN: Sanity CDN for image assets (`cdn.sanity.io`)
- Security headers enforced via `next.config.ts`

**Deployment-Specific:**
- Analytics: Google Analytics 4 Measurement ID
- Speed monitoring: Vercel Speed Insights
- Email delivery: Resend API
- CMS: Sanity v3 with CDN and API token

---

*Stack analysis: 2026-04-11*
