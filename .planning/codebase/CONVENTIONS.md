# Conventions

> Last updated: 2026-04-16

## Code Style (Biome v2.4.10)
- **Indentation**: 2 spaces
- **Line width**: 100 characters
- **Line ending**: LF
- **Semicolons**: `asNeeded`
- **Trailing commas**: `all`
- **Quotes**: Double quotes (JSX and JavaScript)
- **Arrow parentheses**: Always (even single params)
- **Bracket same line**: False (break closing brackets)

### Linter Rules
- **Recommended**: All enabled by default
- **Correctness**: `noUnusedImports` (warn), `noUnusedVariables` (warn), `useExhaustiveDependencies` (warn), `useHookAtTopLevel` (error)
- **Suspicious**: `noExplicitAny` (warn), `noArrayIndexKey` (warn)
- **Accessibility**: `useAltText` (error), `useAnchorContent` (error), `useValidAnchor` (error), `noAriaHiddenOnFocusable` (error), `noSvgWithoutTitle` (warn), `useButtonType` (warn), `useKeyWithClickEvents` (warn), `noLabelWithoutControl` (warn), `noStaticElementInteractions` (warn), `useFocusableInteractive` (warn), `useSemanticElements` (warn)
- **Style**: `noNonNullAssertion` (warn), `useImportType` (warn), `useConst` (error), `noParameterAssign` (warn)
- **Complexity**: `noForEach` (off)

### Overrides
- `/src/sanity/**`: `noNonNullAssertion` disabled
- `/src/components/json-ld.tsx`: `noDangerouslySetInnerHtml` disabled
- `/src/app/**/error.tsx`: `noShadowRestrictedNames` disabled
- `/src/components/ui/**`: `useKeyWithClickEvents` disabled, `noUnusedVariables` disabled
- `scripts/` directory: excluded from linting entirely

## TypeScript Configuration
- **Target**: ES2017
- **Module**: ESNext with bundler resolution
- **Strict mode**: Enabled
- **JSX**: `react-jsx` (Next.js 16)
- **Path alias**: `@/*` → `./src/*`
- All Sanity types prefixed with `Sanity` (e.g., `SanityCruise`, `SanityTestimonial`)
- Use `import type` for type-only imports (Biome enforces)
- Destructure and type params in function signatures

## Naming Conventions

### Components
- **PascalCase** exports: `export function CruiseGrid()`
- **kebab-case** files: `cruise-grid.tsx`, `product-card.tsx`
- Feature-based directories: `components/{feature}/`
- Named exports (not default), except pages

### Functions & Variables
- **camelCase**: `sanityFetch()`, `getBrandName()`, `useFilteredCruises()`
- **Boolean prefixes**: `is`, `has`, `should` (e.g., `isSanityConfigured`)
- **Filter/matcher prefixes**: `match*`, `filter*` (e.g., `matchCruiseArea`)
- **Track/log prefixes**: `track*` (e.g., `trackContactClick`)

### Constants & Queries
- **UPPER_SNAKE_CASE**: `CRUISES_QUERY`, `TOURS_PAGE_SIZE`, `BASE_URL`
- Query names end with `_QUERY` or `_SLUGS_QUERY`

## Component Patterns

### Server Components (Default)
- All `page.tsx` files are async server components
- Fetch data via `sanityFetch()` at server layer
- Call `getTranslations("namespace")` from `next-intl/server`
- Call `setRequestLocale(locale)` before rendering
- Pass data down to client components as props

### Client Components
- Marked with `"use client"` directive
- Use `useTranslations("namespace")` from `next-intl`
- Handle interactivity: filters, forms, animations, maps, shortlist
- Import navigation from `@/i18n/navigation` (NOT `next/link`)

## i18n Patterns
- Import `Link`, `useRouter`, `usePathname` from `@/i18n/navigation`
- Never import from `next/link` or `next/navigation`
- Every page calls `setRequestLocale(locale)` first
- `generateMetadata()` must be async function (not `export const metadata`)
- Dynamic routes: `generateStaticParams()` cross-products locales x slugs
- Translation files: `messages/{en,vi,zh,ko,ja}.json`
- Namespaces: `nav`, `metadata`, `homepage`, `common`, `cruises`, `tours`, `blog`, `contact`, `explore`, `about`, `shortlist`

## Sanity Integration Patterns
- **Queries**: `coalesce()` translation fallback — no N+1 subqueries
- **Images**: `urlFor(asset).width(N).auto("format").quality(80).url()`
- **LQIP**: Cast as `string` (type inference returns `{}`)
- **Types**: Prefixed `Sanity*`, defined in `src/sanity/types.ts`
- **TypeGen**: Run `pnpm typegen` after schema changes

## Error Handling
- **Server actions**: Discriminated union returns `{ success: true, data } | { success: false, error }`
- **Email delivery**: Retry with exponential backoff, fail-open on MX validation
- **Error boundaries**: `error.tsx` per locale with reset functionality
- **Fallback data**: Cruise/tour detail pages include hardcoded fallback for demo/offline
- **Form validation**: Zod schemas in `src/lib/schemas/`, validated both client and server

## Styling (Tailwind CSS 4 + shadcn/ui)

### Color Tokens
- `emerald-bay`: Primary (buttons, links)
- `golden-hour`: Accent (CTAs, stars)
- `midnight-karst`: Dark backgrounds
- `jade-mist`: Highlights
- `warm-sand`: Testimonial sections
- `neutral-*`: Grays (50-900)
- `amber-*`: Ratings

### Layout
- Breakpoints: `sm:`, `md:`, `lg:`, `xl:`
- Container: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`
- Grid: `grid`, `gap-*`, `flex`
- Images: `aspect-*`, `object-cover`, `fill`

### Utility
- `cn()` from `src/lib/utils.ts` — clsx + tailwind-merge for class composition
- shadcn/ui primitives in `src/components/ui/` (24 components)

## Content Rules
- Always "Ha Long" (two words, capitalized) — never "Halong" or "Ha long"
- Always "travelers/guests" — never "tourists/customers"
- No dark mode classes or `dark:` variants (light mode only)
