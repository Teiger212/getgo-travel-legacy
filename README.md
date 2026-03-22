# GetGo Travel

Vietnam travel agency website -- helping international travelers discover, compare, and confidently book cruises, tours, and travel experiences across Vietnam.

## Quick Start

### Prerequisites

- **Node.js** 20 or later
- **pnpm** 10 or later (`npm install -g pnpm` or use [Corepack](https://pnpm.io/installation#using-corepack))

### Setup

```bash
git clone https://github.com/your-org/getgo-travel.git
cd getgo-travel
pnpm install
cp .env.example .env.local
# Fill in Sanity env vars (required for CMS content)
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see the site.

## Tech Stack

| Category | Technology | Purpose |
|---|---|---|
| Framework | [Next.js](https://nextjs.org/) 16 (App Router) | SSR, static generation, file-based routing |
| UI | [React](https://react.dev/) 19, [TypeScript](https://www.typescriptlang.org/) 5 | Component library and type safety |
| Styling | [Tailwind CSS](https://tailwindcss.com/) 4 (OKLch color system) | Utility-first CSS |
| Components | [shadcn/ui](https://ui.shadcn.com/) (Radix UI primitives) | Accessible, composable UI components |
| CMS | [Sanity](https://www.sanity.io/) v3 | Structured content, Studio at `/studio`, GROQ queries, draft preview |
| i18n | [next-intl](https://next-intl-docs.vercel.app/) | 5 locales (en, vi, zh, ko, ja) with URL prefix strategy |
| Animation | [Framer Motion](https://www.framer.com/motion/) | Declarative animations and scroll effects |
| Forms | [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) | Form handling and schema validation |
| Carousel | [Embla Carousel](https://www.embla-carousel.com/) | Image galleries and sliders |
| SEO | [next-seo](https://github.com/garmeeh/next-seo) | JSON-LD, Open Graph, Twitter Cards |
| Unit Testing | [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) | Unit tests with jsdom environment |
| E2E Testing | [Playwright](https://playwright.dev/) | End-to-end browser testing (Chromium) |
| CI/CD | [GitHub Actions](https://github.com/features/actions) | 5-gate pipeline: lint → typecheck → test → build → E2E |
| Code Quality | [Biome](https://biomejs.dev/) | Unified linter and formatter (replaced ESLint) |
| Dependencies | [Dependabot](https://github.com/dependabot) | Automated security updates and version bumps |
| Image Processing | [sharp](https://sharp.pixelplumbing.com/) | Image optimization, LQIP generation |
| Icons | [Lucide React](https://lucide.dev/) | Icon library |
| Typography | [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) | Primary typeface via `next/font/google` |

## Project Structure

```
src/
  app/
    [locale]/(site)/             # Locale-aware pages
      cruises/                   # Cruise listings + [slug] detail
      tours/                     # Tour listings + [slug] detail
      blog/                      # Blog posts + [slug] detail
      explore/                   # Interactive Vietnam map
      about/                     # About page
      contact/                   # Contact form
    api/                         # API routes (draft mode, revalidation)
    studio/                      # Sanity Studio
  components/
    animations/                  # Framer Motion (FadeIn, StaggerChildren)
    cruise/                      # Cruise-specific (filters, grid, gallery)
    tour/                        # Tour-specific (grid, card)
    explore/                     # Map components
    layout/                      # Header, footer, nav, breadcrumbs
    shared/                      # Reusable (ProductCard, StaggerGrid)
    ui/                          # shadcn/ui primitives
  sanity/
    schemas/                     # Content type definitions
    lib/                         # Client, queries, fetch, image helpers
  i18n/                          # Routing, navigation, request config
  lib/                           # Utilities (cn, icon-map, structured-data)
  data/                          # Static data (regions, map manifest)
messages/                        # Translation files (en, vi, zh, ko, ja)
scripts/                         # Build scripts (map generation, etc.)
docs/                            # Design documentation
.planning/                       # GSD workflow artifacts
```

## Commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Start dev server (port 3000) |
| `pnpm build` | Production build (type-checks + generates static pages) |
| `pnpm start` | Serve production build |
| `pnpm test` | Run Vitest unit tests |
| `pnpm test:coverage` | Unit tests with v8 coverage report |
| `pnpm lint` | Run Biome linter (`biome check src/`) |
| `pnpm lint:fix` | Auto-fix lint issues |
| `pnpm format` | Format code with Biome |
| `pnpm typegen` | Regenerate Sanity types from schema + GROQ queries |
| `pnpm exec tsc --noEmit` | Type-check without emitting |
| `pnpm exec playwright test` | Run E2E tests |
| `pnpm exec playwright test --ui` | Run E2E tests with interactive UI |

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your values.

| Variable | Required | Purpose |
|---|---|---|
| **Sanity CMS** | | |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Yes | Sanity project ID (from sanity.io/manage) |
| `NEXT_PUBLIC_SANITY_DATASET` | Yes | Dataset name (default: `production`) |
| `SANITY_API_TOKEN` | Yes | API token for server-side queries |
| `NEXT_PUBLIC_SANITY_API_VERSION` | Yes | API version (default: `2024-01-01`) |
| `SANITY_PREVIEW_SECRET` | No | Secret for draft mode preview |
| `SANITY_REVALIDATE_SECRET` | No | Secret for webhook-triggered revalidation |
| **Analytics** | | |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | No | Google Analytics 4 measurement ID |
| **AI** | | |
| `GOOGLE_API_KEY` | No | Google AI Studio API key |
| **Site Config** | | |
| `NEXT_PUBLIC_SITE_URL` | No | Public URL (default: `http://localhost:3000`) |

Note: Zoho CRM variables exist in `.env.example` but the integration is deferred pending business decisions.

## Development Workflow

This project uses [Claude Code](https://claude.ai/claude-code) with the **GSD (Get Shit Done)** workflow for structured task execution. See `CLAUDE.md` for available commands.

Key tooling:

- **Biome** for linting and formatting (not ESLint)
- **Vitest** for unit tests, **Playwright** for E2E tests
- **GitHub Actions** CI runs on every PR to main (5 gates, all must pass)
- **Dependabot** for automated dependency updates
- **Sanity MCP server** for content management integration

### CI Pipeline

Every PR to `main` runs 5 sequential gates via GitHub Actions:

1. **Biome Lint** + **TypeScript Check** (parallel)
2. **Vitest Unit Tests** (with Codecov coverage upload)
3. **Next.js Build**
4. **Playwright E2E** (uses build artifact from step 3)

All gates must pass before merging. Vercel handles deploys automatically (preview on PR, production on main merge).

For detailed coding conventions, do-not rules, and architectural patterns, see **[CLAUDE.md](./CLAUDE.md)**.

For brand guidelines, design principles, and color palette, see **[docs/DESIGN.md](./docs/DESIGN.md)**.

For project roadmap and current state, see **[.planning/](./.planning/)**.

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
