# Coding Conventions

**Analysis Date:** 2026-04-11

## Naming Patterns

**Files:**
- kebab-case for all files and directories: `cruise-grid.tsx`, `contact-schema.test.ts`, `hero-section.tsx`
- Component files: `ComponentName.tsx` (PascalCase exports, kebab-case filenames)
- Utility files: `kebab-case.ts` (e.g., `utils.ts`, `icon-map.ts`, `contact-schema.ts`)
- Test files: append `.test.ts` or `.spec.ts` (colocated or in `__tests__/` subdirectory)
- Query constants: `{ENTITY}_QUERY.ts` or inline as `const QUERY_NAME = defineQuery(...)`

**Functions:**
- camelCase for all functions and methods
- Descriptive verb prefixes: `sanityFetch()`, `generateOrganizationJsonLd()`, `buildJsonLdGraph()`
- Custom hooks: `useFilteredCruises()`, `useBrandName()` (prefix with `use`)
- Server-side data fetchers: `fetchTours()`, `getBrandName()` (prefix with `fetch`/`get`)

**Variables:**
- camelCase for all local variables and constants
- Boolean prefixes: `is`, `has`, `should` (e.g., `isSanityConfigured`, `hasChildren`)
- Config/constant objects: `ORGANIZATION`, `TRIPADVISOR_URL` (UPPER_SNAKE_CASE for top-level)

**Types:**
- Sanity types: prefixed with `Sanity` (e.g., `SanityCruise`, `SanityTour`, `SanityImage`, `SanitySiteSettings`)
- Interfaces preferred over `type` for data structures
- Type-only imports: `import type { SanityCruise } from "@/sanity/types"`

**Components:**
- PascalCase for component names: `Header`, `ProductCard`, `CruiseGrid`
- Feature-based organization: `/src/components/{feature}/` (e.g., `cruise/`, `layout/`, `home/`)
- Suffixes optional: `-grid`, `-card`, `-filters` for clarity (e.g., `cruise-grid.tsx`, `product-card.tsx`)
- Named exports: `export function CruiseGrid()`
- Page components: `export default async function HomePage()`

**Routes/Pages:**
- Pages live under `src/app/[locale]/(site)/` with async server components by default
- Dynamic routes cross-product locales + slugs via `generateStaticParams()`

## Code Style

**Formatting:**
- Tool: Biome v2.4.8 (replaced ESLint)
- Indentation: 2 spaces
- Line width: 100 characters
- Line ending: LF (Unix)
- Semicolons: asNeeded (omit when not required)
- Trailing commas: all (always include in multiline)
- Quotes: double quotes (`"`) for both JSX and JavaScript
- Arrow parentheses: always (even single params: `(x) => x + 1`)
- Bracket placement: break closing brackets to new line (`}` on separate line)

**Linting:**
- Config: `biome.json` at project root
- Run: `pnpm lint` (check), `pnpm lint:fix` (safe fixes only)
- Never use `--unsafe` flag
- Pre-commit hook via `lint-staged`: auto-runs `biome check --write --no-errors-on-unmatched`

**Rule Overrides (project-specific):**
- `/src/sanity/**`: `noNonNullAssertion` disabled (Sanity quirks require non-null assertions)
- `/src/components/json-ld.tsx`: HTML safety rule disabled (JSON-LD rendering requires special handling)
- `/src/app/**/error.tsx`: `noShadowRestrictedNames` disabled (error.tsx requires shadowed names)
- `/src/components/ui/**`: `useKeyWithClickEvents` and `noUnusedVariables` disabled (shadcn/ui patterns)

## Import Organization

**Order:**
1. External packages (React, Next.js, third-party)
2. Sanity imports
3. i18n navigation (from `@/i18n/navigation`, NOT `next/link`)
4. Internal utilities and helpers
5. Component imports (organized by feature)
6. Type imports (always use `import type`)

**Pattern (with actual example from codebase):**
```typescript
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"

import { HeroSection } from "@/components/hero/hero-section"
import { HomeCta } from "@/components/home/home-cta"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { sanityFetch } from "@/sanity/lib/fetch"
import type { SanitySiteSettings } from "@/sanity/types"
```

**Path Aliases:**
- `@/*` → `./src/*` (configured in `tsconfig.json`)
- Use absolute paths via `@/` prefix; never relative `../` paths

**Critical (enforce strictly):**
- Import `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` — NOT from `next/link` or `next/navigation`
- Always use `import type` for type-only imports (Biome enforces via `useImportType` rule)

## Error Handling

**Patterns:**
- Use `try/catch` for async operations and error-prone transforms
- Catch blocks typically log error and return fallback (null, empty array, default object)
- Server-side errors: log to console, return graceful fallback to component
- Client-side errors: caught by Playwright in E2E tests via `page.on("pageerror")`
- Type narrowing: use type guards to safely access optional fields

**Example from codebase (`src/lib/structured-data.ts`):**
```typescript
const isRealUrl = (url: string) => {
  try {
    const parsed = new URL(url)
    // ... validation logic
    return true
  } catch {
    return false
  }
}
```

**Fallback data:**
- Pages like `/cruises/[slug]/` include hardcoded `fallbackCruises` for demo/offline mode
- Sanity `null` checks: `const reviews = externalReviews ?? []`

## Logging

**Framework:** `console` (no dedicated logging library)

**Patterns:**
- `console.log()` for general info
- `console.error()` for errors (caught in E2E tests)
- `console.warn()` for deprecations or unusual states
- No custom logger wrapper — logging is minimal and inline

**When to log:**
- Server-side fetching errors (data missing, network issues)
- Validation failures (schema mismatch, invalid input)
- Uncaught exceptions (error boundaries)

## Comments

**When to Comment:**
- Complex algorithms (e.g., translation fallback pattern in `queries.ts`)
- Business logic quirks (e.g., Sanity LQIP type inference issue)
- Non-obvious type casts or assertions
- Reusable patterns (explain once, reference later)

**JSDoc/TSDoc:**
- Used sparingly for public utility functions
- Example from `src/lib/structured-data.ts`:
```typescript
/**
 * Wraps one or more JSON-LD entities into a single @graph object.
 * Individual entities must NOT include @context.
 */
export function buildJsonLdGraph(...entities: Record<string, unknown>[]) {
  return {
    "@context": "https://schema.org",
    "@graph": entities,
  }
}
```

## Function Design

**Size:**
- Keep functions small (< 30 lines preferred)
- One responsibility per function
- Complex logic extracted to helpers

**Parameters:**
- Destructure parameters with inline types: `function myFn({ locale, tags }: { locale: string; tags: string[] })`
- Use default params for optional values
- Pass options objects for multiple optional params

**Return Values:**
- Always type return values explicitly
- Use type unions for success/error cases (or try/catch + fallback)
- Return early to reduce nesting

**Example from `src/lib/cruise-filter-helpers.ts`:**
```typescript
export function matchPrice(priceFilters: string[], price: number): boolean {
  if (priceFilters.length === 0) return true
  return priceFilters.some((filter) => {
    if (filter === "under100") return price < 100
    if (filter === "100to300") return 100 <= price && price <= 300
    if (filter === "300plus") return price > 300
    return false
  })
}
```

## Module Design

**Exports:**
- Prefer named exports: `export function getCruises()`
- Default export only for page components: `export default async function CruisePage()`
- Lib files export multiple utilities: `export { cn, getLqip }`

**Barrel Files:**
- Used in `src/components/ui/` (re-export shadcn/ui primitives)
- **NOT** used in feature component directories (import from specific files)

**Example pattern:**
- Don't: `import { Button } from "@/components/cruise"` (no barrel file for feature components)
- Do: `import { CruiseGrid } from "@/components/cruise/cruise-grid"`
- Do: `import { Button } from "@/components/ui/button"` (shadcn/ui is barreled)

## TypeScript Configuration

**File:** `tsconfig.json`
- Target: ES2017
- Module: ESNext with bundler resolution
- Strict mode: **enabled**
- JSX: `react-jsx` (Next.js 16, React 19 transform)
- Type checking: `pnpm exec tsc --noEmit` (no emit, type check only)

**Type Discipline:**
- All Sanity types prefixed with `Sanity`
- Interfaces for data structures (preferred over `type`)
- Use `import type` for type-only imports
- Exhaustive type coverage — no implicit `any`

---

*Convention analysis: 2026-04-11*
