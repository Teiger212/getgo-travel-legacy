# GetGo Travel

Vietnam travel agency website -- helping international travelers discover, compare, and confidently book cruises, tours, and travel experiences across Vietnam.

**Live site:** [lanternroute.com](https://www.getgotravel.com.vn)

## Quick Start

### Prerequisites

- **Node.js** 22 or later
- **pnpm** 10 or later (`npm install -g pnpm` or use [Corepack](https://pnpm.io/installation#using-corepack))

### Setup

```bash
git clone git@github.com:Teiger212/getgo-travel.git
cd getgo-travel
pnpm install
cp .env.example .env.local
# Fill in Sanity + Resend env vars
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see the site.

> **Note:** `pnpm dev` and `pnpm build` use [dotenvx](https://dotenvx.com/) to load encrypted env files (`.env.development`, `.env.production`). For local overrides, edit `.env.local`.

## Tech Stack

| Category | Technology | Purpose |
|---|---|---|
| Framework | [Next.js](https://nextjs.org/) 16 (App Router) | SSR, static generation, file-based routing |
| UI | [React](https://react.dev/) 19, [TypeScript](https://www.typescriptlang.org/) 5 | Component library and type safety |
| Styling | [Tailwind CSS](https://tailwindcss.com/) 4 (OKLch color system) | Utility-first CSS |
| Components | [shadcn/ui](https://ui.shadcn.com/) (Radix UI primitives) | Accessible, composable UI components |
| CMS | [Sanity](https://www.sanity.io/) v5 | Structured content, Studio at `/studio`, GROQ queries, draft preview |
| i18n | [next-intl](https://next-intl-docs.vercel.app/) | 5 locales (en, vi, zh, ko, ja) with URL prefix strategy |
| Animation | [Framer Motion](https://www.framer.com/motion/) + [GSAP](https://gsap.com/) | Scroll reveals (Framer), hero MotionPath animation (GSAP) |
| Email | [Resend](https://resend.com/) + [React Email](https://react.email/) | Transactional emails (shortlist comparison, nurture) |
| Forms | [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) | Form handling and schema validation |
| Carousel | [Embla Carousel](https://www.embla-carousel.com/) | Image galleries and sliders |
| SEO | [next-seo](https://github.com/garmeeh/next-seo) | JSON-LD, Open Graph, Twitter Cards |
| Analytics | [Vercel Analytics](https://vercel.com/analytics) + [Speed Insights](https://vercel.com/docs/speed-insights) | Web analytics and Core Web Vitals |
| Unit Testing | [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) | Unit tests with jsdom environment |
| E2E Testing | [Playwright](https://playwright.dev/) | End-to-end browser testing (Chromium) |
| CI/CD | [GitHub Actions](https://github.com/features/actions) | 4-gate pipeline: lint + typecheck → test → E2E |
| Code Quality | [Biome](https://biomejs.dev/) + [Husky](https://typicode.github.io/husky/) | Linter/formatter + pre-commit hooks (lint-staged) |
| Bundle Analysis | [size-limit](https://github.com/ai/size-limit) | Bundle size tracking |
| Env Management | [dotenvx](https://dotenvx.com/) | Encrypted env files per environment |
| Dependencies | [Dependabot](https://github.com/dependabot) | Automated security updates and version bumps |
| Image Processing | [sharp](https://sharp.pixelplumbing.com/) | Image optimization, LQIP generation |
| Icons | [Lucide React](https://lucide.dev/) | Icon library |
| Typography | [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) + [Lora](https://fonts.google.com/specimen/Lora) | Body/UI font + serif hero headlines |

## Project Structure

```
.
├── src/
│   ├── app/
│   │   ├── [locale]/(site)/     # Locale-aware pages
│   │   │   ├── cruises/         #   Cruise listings + [slug] detail
│   │   │   ├── tours/           #   Tour listings + [slug] detail
│   │   │   ├── blog/            #   Blog posts + [slug] detail
│   │   │   ├── explore/         #   Interactive Vietnam map
│   │   │   ├── about/           #   About page
│   │   │   ├── contact/         #   Contact form
│   │   │   ├── privacy/         #   Privacy policy
│   │   │   ├── terms/           #   Terms of service
│   │   │   ├── shortlist/       #   Shortlist email unsubscribe
│   │   │   └── [...slug]/       #   Catch-all for dynamic CMS pages
│   │   ├── api/                 # API routes (draft, revalidation, shortlist)
│   │   └── studio/              # Sanity Studio (/studio)
│   ├── components/
│   │   ├── about/               # About page components
│   │   ├── analytics/           # Analytics tracking
│   │   ├── animations/          # Framer Motion (FadeIn, StaggerChildren)
│   │   ├── blog/                # Blog components
│   │   ├── conversion/          # CRO (decision shortcuts, guided selector)
│   │   ├── cruise/              # Cruise-specific (filters, grid, gallery)
│   │   ├── explore/             # Map components
│   │   ├── hero/                # Homepage hero (route animation, selector)
│   │   ├── home/                # Homepage sections
│   │   ├── layout/              # Header, footer, nav, breadcrumbs
│   │   ├── shared/              # Reusable (ProductCard, StaggerGrid)
│   │   ├── shortlist/           # Save/compare shortlist (drawer, email, CTAs)
│   │   ├── tour/                # Tour-specific (grid, card)
│   │   └── ui/                  # shadcn/ui primitives
│   ├── emails/                  # React Email templates (shortlist)
│   ├── hooks/                   # Custom React hooks (useShortlist, useFilterState)
│   ├── sanity/
│   │   ├── schemas/             # Content type definitions
│   │   └── lib/                 # Client, queries, fetch, image helpers
│   ├── i18n/                    # Routing, navigation, request config
│   ├── lib/                     # Utilities, helpers, schemas, structured data
│   └── data/                    # Static data (regions, map manifest)
├── messages/                    # Translation files (en, vi, zh, ko, ja)
├── public/images/               # Production image assets
├── scripts/                     # Data pipeline (scraping, migration, auditing)
├── docs/                        # Design and strategy docs (gitignored except DESIGN.md)
└── .planning/                   # GSD workflow artifacts (gitignored)
```

## Documentation

| Document | Purpose |
|---|---|
| **[CLAUDE.md](./CLAUDE.md)** | AI coding conventions, do-not rules, review checklist, architectural patterns |
| **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)** | Request flow, routing map, Sanity layer, component hierarchy |
| **[docs/DESIGN.md](./docs/DESIGN.md)** | Brand personality, color palette, typography, design principles |
| **[CHANGELOG.md](./CHANGELOG.md)** | Version history |
| **[AGENTS.md](./AGENTS.md)** | Multi-agent coordination config |

## Commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Start dev server (port 3000, via dotenvx) |
| `pnpm build` | Production build (type-checks + generates static pages, via dotenvx) |
| `pnpm start` | Serve production build (via dotenvx) |
| `pnpm test` | Run Vitest unit tests |
| `pnpm test:watch` | Run Vitest in watch mode |
| `pnpm test:coverage` | Unit tests with v8 coverage report |
| `pnpm lint` | Run Biome linter (`biome check src/`) |
| `pnpm lint:fix` | Auto-fix lint issues |
| `pnpm format` | Format code with Biome |
| `pnpm typegen` | Regenerate Sanity types from schema + GROQ queries |
| `pnpm size` | Check bundle size with size-limit |
| `pnpm email:dev` | Preview email templates locally (React Email) |
| `pnpm exec tsc --noEmit` | Type-check without emitting |
| `pnpm exec playwright test` | Run E2E tests |
| `pnpm exec playwright test --ui` | Run E2E tests with interactive UI |

## Environment Variables

Copy `.env.example` to `.env.local` and fill in the values. See `.env.example` for the full list.

## Development Workflow

This project uses [Claude Code](https://claude.ai/claude-code) with the **GSD (Get Shit Done)** workflow for structured task execution. See `CLAUDE.md` for available commands.

Key tooling:

- **Biome** for linting and formatting (not ESLint)
- **Husky + lint-staged** for pre-commit hooks (lint + format on staged files)
- **Vitest** for unit tests, **Playwright** for E2E tests
- **GitHub Actions** CI runs on every PR to main (4 gates, all must pass)
- **Dependabot** for automated dependency updates
- **dotenvx** for encrypted env files per environment

### CI Pipeline

Every PR to `main` runs via GitHub Actions (`.github/workflows/ci.yml`):

1. **`checks` job** — Biome lint + TypeScript typecheck + Vitest unit tests (collapsed into one job to reduce GitHub Actions overhead)
2. **`e2e` job** — waits for Vercel preview, then runs Playwright against the preview URL (4 workers, 2 retries on CI)

After production merges, `.github/workflows/post-deploy-smoke.yml` runs curl-based 200-checks across 10+ routes and verifies brand text. Vercel handles deploys automatically (preview on PR, production on main merge).

## Architecture Decisions

### Why Next.js 16 (App Router)?

Server-side rendering is critical for SEO -- travel searches drive organic traffic. The App Router provides React Server Components for fast initial loads, built-in image optimization for cruise photography, and file-based routing that scales cleanly as we add detail pages, booking flows, and blog content.

### Why shadcn/ui?

Unlike a component library you install as a dependency, shadcn/ui copies components directly into your codebase. This gives full control over styling and behavior -- important for a brand with an editorial + organic design aesthetic that doesn't fit a generic component library's look. Components are built on Radix UI primitives, so accessibility is handled correctly from the start.

### Why Sanity.io?

Travel content changes frequently -- pricing, availability, seasonal itineraries, and partner updates. Sanity provides a structured content model with per-locale translations (5 languages), a Studio UI at `/studio` for content editing, GROQ queries for flexible data fetching, and draft mode for real-time content preview before publishing.

### Why next-intl?

Five-locale i18n (en, vi, zh, ko, ja) with a URL prefix strategy (`/vi/`, `/zh/`, etc., English unprefixed). next-intl integrates cleanly with Next.js App Router, supporting both server and client components, with locale-aware routing and metadata generation.

### Why Biome?

Replaced ESLint and Prettier with a single tool that handles both linting and formatting. Biome is significantly faster, requires a single configuration file, and provides consistent behavior without the complexity of managing ESLint plugins and Prettier conflicts.

### Why Mobile-First?

Analytics from competing travel sites show 60-70% of Ha Long Bay cruise searches happen on mobile devices. The design system starts from mobile layouts and progressively enhances for tablet and desktop.

### Ops platform (separate from this repo)

Internal CRM, inbox, and workflow automation run on a self-hosted Hostinger VPS via Dokploy: **Twenty CRM**, **Chatwoot**, and **n8n**. The Next.js site stays on Vercel and talks to them via webhooks (`src/lib/n8n-contracts.ts`, `chatwoot.ts`, `twenty/`).

## Key Conventions

These are the most critical gotchas for new developers. See **[CLAUDE.md](./CLAUDE.md)** for the full list.

- Use `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` -- **not** from `next/link` or `next/navigation`
- Use `proxy.ts` for middleware -- **not** `middleware.ts` (Next.js 16 convention)
- Always "Ha Long" (two words, capitalized) -- never "Halong" or "Ha long"
- Always "travelers/guests" -- never "tourists/customers"
- Light mode only -- no dark mode styles
- All page components must call `setRequestLocale(locale)` before rendering

## License

TBD -- License not yet determined.
