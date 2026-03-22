# GetGo Travel

Ha Long Bay cruise travel agency website.

@docs/DESIGN.md

## Tech Stack
- Next.js 16 (App Router, React 19, TypeScript 5)
- Tailwind CSS 4 (OKLch color system)
- shadcn/ui component library
- Sanity v3 CMS (Studio at `/studio`)
- next-intl for i18n (5 locales: en, vi, zh, ko, ja)
- Plus Jakarta Sans via `next/font/google`

## Commands
- `npm run dev` — start dev server (port 3000)
- `npm run build` — production build (verifies types + generates static pages)
- `npx tsc --noEmit` — type check only

## Workflow
Use GSD (Get Shit Done) for structured task execution. Default to `/gsd:quick` — only skip it for truly trivial work.

- `/gsd:fast` — Trivial: typo fixes, config tweaks, ≤3 files, <1 min
- `/gsd:quick` — Default for everything else: features, refactors, bug fixes, multi-file changes
- `/gsd:quick --discuss` — When requirements have gray areas worth resolving first
- `/gsd:quick --research` — When unsure about approach, libraries, or patterns
- `/gsd:quick --full` — When quality matters: adds plan-checking + post-execution verification
- `/gsd:new-project` — Large greenfield features needing multi-phase roadmaps

Flags are composable: `--discuss --research --full` gives the full treatment.

GSD guarantees: atomic commits per task, STATE.md continuity across sessions, `.planning/` paper trail.

## Conventions

### i18n
- Use `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` — NOT from `next/link` or `next/navigation`
- Every page component must call `setRequestLocale(locale)` before rendering
- Server components use `getTranslations("namespace")`; client components use `useTranslations("namespace")`
- `export async function generateMetadata()` — never `export const metadata` (needs locale)
- English is default locale with no URL prefix; others get `/vi/`, `/zh/`, `/ko/`, `/ja/`
- Translation files: `messages/{locale}.json`

### Routing
- Pages live under `src/app/[locale]/(site)/`
- Locale proxy: `src/proxy.ts` (NOT `middleware.ts` — Next.js 16 renamed it)
- Dynamic routes must cross-product locales x slugs in `generateStaticParams`

### Sanity
- Queries: `src/sanity/lib/queries.ts`
- Client: `src/sanity/lib/client.ts` with `sanityFetch` wrapper
- Image LQIP: cast `cruise.lqip as string` (type inference returns `{}`)

### Content
- Always "Ha Long" (two words, capitalized) — never "Halong" or "Ha long"
- Always "travelers/guests" — never "tourists/customers"

## Do NOT
- Import `Link` from `next/link` (use `@/i18n/navigation`)
- Create `middleware.ts` (use `proxy.ts`)
- Use `export const metadata` in pages (must be async function for locale)
- Add dark mode styles (light mode only)
