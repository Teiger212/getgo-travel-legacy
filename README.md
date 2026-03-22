# GetGo Travel

Vietnam travel agency website helping international travelers discover, compare, and book cruises, tours, and travel packages across Vietnam.

## Quick Start

### Prerequisites

- **Node.js** 20 or later
- **npm** 10 or later

### Setup

```bash
git clone https://github.com/your-org/getgo-travel.git
cd getgo-travel
npm install
cp .env.example .env.local    # Fill in Sanity credentials (required for CMS content)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the site.

Sanity Studio is available at [http://localhost:3000/studio](http://localhost:3000/studio).

## Tech Stack

| Category | Technology | Purpose |
|---|---|---|
| Framework | Next.js 16 (App Router) | SSR, file-based routing, React Server Components |
| UI | React 19, TypeScript 5 | Component library, type safety |
| Styling | Tailwind CSS 4 (OKLch color system) | Utility-first CSS |
| Components | shadcn/ui (Radix UI) | Accessible, composable UI primitives |
| CMS | Sanity v3 (Studio at `/studio`) | Structured content, GROQ queries, real-time preview |
| i18n | next-intl | 5 locales (en, vi, zh, ko, ja), URL prefix strategy |
| Animation | Framer Motion | Declarative scroll and transition animations |
| Forms | React Hook Form + Zod | Form handling and schema validation |
| SEO | next-seo | JSON-LD structured data, Open Graph, Twitter Cards |
| Testing | Playwright | End-to-end browser testing |
| Code Quality | Biome | Unified formatter + linter (replaced ESLint) |
| Images | sharp | Image optimization, LQIP placeholder generation |
| Typography | Plus Jakarta Sans | Primary typeface via `next/font/google` |
| Icons | Lucide React | Icon library |
| Carousel | Embla Carousel | Slider/carousel component |
| Maps | @svg-maps/vietnam | SVG regional boundaries for interactive map |
| Dates | date-fns | Date manipulation utilities |

## Project Structure

```
src/
  app/
    [locale]/(site)/           # Locale-aware pages
      cruises/                 # Cruise listings + [slug] detail
      tours/                   # Tour listings + [slug] detail
      blog/                    # Blog posts + [slug] detail
      explore/                 # Interactive Vietnam map
      about/                   # About page
      contact/                 # Contact form
    api/                       # API routes (draft mode, revalidation)
    studio/                    # Sanity Studio
  components/
    animations/                # Framer Motion (FadeIn, StaggerChildren)
    cruise/                    # Cruise-specific (filters, grid, gallery)
    tour/                      # Tour-specific (grid, card)
    explore/                   # Map components
    layout/                    # Header, footer, nav, breadcrumbs
    shared/                    # Reusable (ProductCard, StaggerGrid)
    ui/                        # shadcn/ui primitives
  sanity/
    schemas/                   # Content type definitions
    lib/                       # Client, queries, fetch, image helpers
  i18n/                        # Routing, navigation, request config
  lib/                         # Utilities (cn, icon-map, structured-data)
  data/                        # Static data (regions, map manifest)
messages/                      # Translation files (en, vi, zh, ko, ja)
scripts/                       # Build scripts (map generation, audits)
docs/                          # Design documentation
.planning/                     # GSD workflow artifacts
```

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Start dev server (port 3000) |
| `npm run build` | Production build (type-checks + generates static pages) |
| `npm start` | Serve production build |
| `npm run lint` | Run Biome linter (`biome check src/`) |
| `npm run lint:fix` | Auto-fix lint issues |
| `npm run format` | Format code with Biome |
| `npm run typegen` | Regenerate Sanity types from schema + GROQ queries |
| `npx tsc --noEmit` | Type-check without emitting |
| `npx playwright test` | Run E2E tests |
| `npx playwright test --ui` | Run E2E tests with interactive UI |

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your values.

| Variable | Service | Required | Description |
|---|---|---|---|
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Sanity | Yes | Project ID from sanity.io/manage |
| `NEXT_PUBLIC_SANITY_DATASET` | Sanity | Yes | Dataset name (default: `production`) |
| `SANITY_API_TOKEN` | Sanity | Yes | API token for server-side queries |
| `NEXT_PUBLIC_SANITY_API_VERSION` | Sanity | Yes | API version (default: `2024-01-01`) |
| `SANITY_PREVIEW_SECRET` | Sanity | No | Secret for draft mode preview |
| `SANITY_REVALIDATE_SECRET` | Sanity | No | Webhook secret for cache revalidation |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Analytics | No | Google Analytics 4 Measurement ID |
| `NEXT_PUBLIC_SITE_URL` | Site | No | Public URL (default: `http://localhost:3000`) |
| `ZOHO_CLIENT_ID` | Zoho | No | CRM integration (deferred) |
| `ZOHO_CLIENT_SECRET` | Zoho | No | CRM integration (deferred) |
| `ZOHO_REFRESH_TOKEN` | Zoho | No | CRM integration (deferred) |

## Development Workflow

This project uses **Claude Code** with the **GSD (Get Shit Done) workflow** for structured task execution. See `CLAUDE.md` for available GSD commands.

Key tooling:

- **Biome** for linting and formatting (not ESLint). Run `npm run lint` and `npm run format`.
- **Playwright** for E2E testing. Run `npx playwright test`.
- **Sanity Studio** at `/studio` for content management, with MCP server integration for Claude Code.
- **TypeGen** regenerates TypeScript types from Sanity schemas: `npm run typegen`.

### Where to find things

| What | Where |
|---|---|
| Coding conventions, do-not rules, detailed patterns | [`CLAUDE.md`](CLAUDE.md) |
| Brand guidelines, design principles, color palette | [`docs/DESIGN.md`](docs/DESIGN.md) |
| Project roadmap, execution state | [`.planning/`](.planning/) |
| Translation files | [`messages/`](messages/) |
| Sanity schema definitions | [`src/sanity/schemas/`](src/sanity/schemas/) |

## Architecture Decisions

### Why Next.js 16 (App Router)?

Server-side rendering is critical for SEO -- travel searches drive organic traffic. The App Router provides React Server Components for fast initial loads, built-in image optimization for cruise photography, and file-based routing that scales cleanly as we add pages and content types.

### Why shadcn/ui?

Unlike a component library you install as a dependency, shadcn/ui copies components directly into your codebase. This gives full control over styling and behavior -- important for a brand with an editorial + organic design aesthetic. Components are built on Radix UI primitives, so accessibility is handled correctly from the start.

### Why Sanity.io?

Cruise and tour content changes frequently -- pricing, availability, seasonal itineraries, and partner updates. Sanity provides a structured content model with per-locale translations, GROQ queries for flexible data fetching, and real-time preview via draft mode. The Studio runs at `/studio` within the app, and content is typed via auto-generated TypeScript interfaces (`npm run typegen`).

### Why next-intl?

The site serves 5 locales (en, vi, zh, ko, ja) with URL prefix strategy -- English has no prefix, others get `/vi/`, `/zh/`, etc. next-intl integrates cleanly with the App Router, supports both server and client components, and handles locale-aware routing, metadata generation, and static param generation.

### Why Biome?

Biome replaced ESLint and Prettier as a single, faster tool for both linting and formatting. One config file (`biome.json`), consistent rules, and significantly faster execution.

### Why Mobile-First?

Analytics from competing travel sites show 60-70% of Ha Long Bay cruise searches happen on mobile devices. The design system starts from mobile layouts and progressively enhances for tablet and desktop.

## Key Conventions

These are the most common gotchas for new developers. See [`CLAUDE.md`](CLAUDE.md) for the full list.

- Use `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` -- NOT from `next/link` or `next/navigation`
- Use `proxy.ts` for middleware (NOT `middleware.ts`) -- Next.js 16 convention
- Always "Ha Long" (two words, capitalized) and "travelers/guests" (not "tourists/customers")
- Light mode only -- no dark mode styles
- All pages must call `setRequestLocale(locale)` before rendering
- Metadata must use `export async function generateMetadata()` (never `export const metadata`)

## License

TBD -- License not yet determined.
