# Coding Conventions

**Analysis Date:** 2026-04-30

## Navigation Imports

**Rule:** Import `Link`, `useRouter`, `usePathname`, `redirect` from `@/i18n/navigation` — never from `next/link` or `next/navigation`.

**Wrapper:** `src/i18n/navigation.ts`
```ts
import { createNavigation } from "next-intl/navigation"
import { routing } from "./routing"
export const { Link, redirect, usePathname, useRouter } = createNavigation(routing)
```

**Current state (2026-04-30):**
- 38 files import from `@/i18n/navigation`
- **1 violation** of `from "next/link"`: `src/app/not-found.tsx:3` (root-level `not-found` outside the `[locale]` segment — likely intentional but worth a review)
- 19 files import from `next/navigation` — all are scoped to `notFound`, `redirect`, or `useSearchParams`. These are NOT covered by next-intl's wrapper (only `Link`/`useRouter`/`usePathname`/`redirect`-as-navigation are) and `useSearchParams` legitimately comes from `next/navigation`. The hard rule applies to `Link`/`useRouter`/`usePathname` — those should never come from next; `notFound` from `next/navigation` is correct.

**Forbidden imports to grep before commit:**
```bash
grep -rn 'from "next/link"' src/                         # must be empty (except root not-found)
grep -rn 'useRouter\|usePathname.*from "next/navigation"' src/  # must be empty
```

## Page Structure

**Every locale page must:**
1. Call `setRequestLocale(locale)` before rendering — verified: 67 occurrences across `src/app/[locale]/`
2. Use `export async function generateMetadata()` — verified: 20 occurrences
3. Never use `export const metadata` (static) inside `[locale]` routes

**`export const metadata` exceptions (legitimate, outside i18n tree):**
- `src/app/studio/layout.tsx`, `src/app/studio/[[...tool]]/layout.tsx` — Sanity Studio
- `src/app/staff/layout.tsx`, `src/app/staff/walk-in/page.tsx`, `src/app/staff/signin/page.tsx` — staff routes (noindex)

These are correct: studio + staff sit outside `[locale]/` and don't need translation-aware metadata.

**Pattern (canonical):** see `src/app/[locale]/(site)/page.tsx`
```ts
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const [t, brand] = await Promise.all([getTranslations("metadata"), getBrand()])
  // ...
}
```

## Dynamic Route Static Params

`generateStaticParams()` must cross-product locales × slugs OR return one locale and let ISR handle the rest. Current pattern (e.g. `src/app/[locale]/(site)/cruises/[slug]/page.tsx`):
```ts
return cruiseSlugs.map((slug) => ({ locale: "en", slug }))
// Pre-render English only at build time; other locales build on-demand via ISR
```

## Sanity Data Layer

**Rule:** Always use `sanityFetch<T>()` from `src/sanity/lib/fetch.ts`. Never `client.fetch` in route components.

**Verified `client.fetch` callsites (2026-04-30) — all legitimate:**
- `src/sanity/lib/fetch.ts` (the wrapper itself)
- `src/sanity/schemas/blog-post.ts`, `blog-author.ts`, `fields/slug.ts` — Studio uniqueness validators (server-side, not request)
- `src/app/[locale]/(site)/blog/[slug]/page.tsx:26` — `generateStaticParams`, comment explains: `draftMode()` can't be called there
- `src/app/actions/shortlist.ts:64`, `src/app/api/shortlist/resolve/route.ts:58` — server actions / API routes that intentionally bypass cache

61 callsites use `sanityFetch` / cached wrappers (`getCachedSiteSettings`, `getCachedCruise`, `getCachedTour`, `getCachedBlogPostStatic`, etc.).

**Cache wrappers** in `src/sanity/lib/fetch.ts` use React `cache()` for request-deduplication. Use these for any data that's read in both `generateMetadata` and the page body.

**`stega: false`** is set on `*Meta` cache helpers — required to keep invisible stega chars out of `<title>` / `<meta description>`.

## GROQ Queries (`src/sanity/lib/queries.ts`)

**Translation fallback uses `coalesce()`** — verified: 37 occurrences. Pattern:
```groq
...coalesce(
  *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
  *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
  { "name": internalName }
)
```

**Always 3-tier fallback:** requested locale → English → `internalName` (or other safe default). No N+1 subqueries in list queries — translation lookup is inlined per item.

**Field set constants** (`PRODUCT_LIST_TRANSLATION_FIELDS`, `CRUISE_DETAIL_TRANSLATION_FIELDS`, `GUIDE_DETAIL_TRANSLATION_FIELDS`) keep query bodies DRY.

## Sanity Image Pipeline

**Canonical helper:** `src/sanity/lib/image.ts`
```ts
export function urlFor(source: SanityImageSource) {
  return builder.image(source).auto("format").quality(80)
}
```

`auto("format")` and `quality(80)` are baked into the builder so callsites don't have to remember.

**Callsite pattern:** `urlFor(asset).width(N).height(N?).url()` — width is required, height optional (use for OG cards / hard-cropped tiles).

**OG override:** `urlFor(...).quality(85)` is used once for hero meta-image (`src/app/[locale]/(site)/tours/[slug]/page.tsx:114`) — acceptable.

**OG helper:** `buildOgImageUrl(source, fallback)` returns 1200×630 OG URL with built-in fallback. Use for `openGraph.images[0].url`.

## LQIP

LQIP comes back from GROQ as `string | null`, but Sanity's generated types widen it. **Cast as `string`** when piping into `next/image` `blurDataURL`:
```ts
blurDataURL: typedPost.featuredImageLqip as string
featuredImageLqip: (post.featuredImageLqip as string) ?? null
```
Examples: `src/app/[locale]/(site)/blog/[slug]/page.tsx:184,214,264`, `src/components/about/team-section.tsx:153`.

## Sanity Types

- **Prefix:** all hand-rolled aliases live in `src/sanity/types.ts` and start with `Sanity*` (`SanityCruise`, `SanityTour`, `SanityBlogPost`, `SanityBlogPostListItem`, `SanityTeamMember`, `SanityExternalReview`, `SanitySiteSettings`)
- **Import as type:** `import type { SanityCruise } from "@/sanity/types"` — verified across page files
- **Generated types** in `src/sanity/types.generated.ts` — do not hand-edit; regenerate via `pnpm typegen` after schema or query changes

## Translations

**5 locales:** `en, vi, zh, ko, ja` (files in `messages/`).

**Parity (2026-04-30):**
- en: 581 keys
- vi: 581 keys (in parity)
- zh: 582 keys (1 extra)
- ko: 582 keys (1 extra)
- ja: 582 keys (1 extra)

**Action item:** zh/ko/ja each have one orphan key relative to en. Run a parity check (e.g. `tests/i18n-parity.test.ts` covers `shortlist.*` only) and either backport the key to en or strip from the CJK files.

**Parity test:** `tests/i18n-parity.test.ts` — currently asserts only `shortlist.*` namespace parity. Worth extending to all namespaces.

**Hard rule:** every key passed to `useTranslations` / `getTranslations` must exist in all 5 files. Add CI parity coverage if you ship new namespaces.

## Light Mode Only

**Rule:** No `dark:` Tailwind variants in app code.

**Current state:** `dark:` variants ARE present, but **only in shadcn base components** (`src/components/ui/*` — button, badge, input, textarea, checkbox, select, tabs, calendar, etc.). Per memory `feedback_shadcn_dark_classes`, do NOT modify shadcn primitives to strip them — the project ships in light mode and never emits `class="dark"` on `<html>`, so those branches are dead code.

**For new app/feature code:** never add `dark:` variants. Grep should return zero hits outside `src/components/ui/`.

## Content Rules

- **"Ha Long" — two words, capitalized.** "Halong" is permitted only as a code/slug literal:
  - `src/components/cruise/cruise-filters.tsx:74` (`{ value: "halong", label: t("locationHalong") }`) — filter slug, fine
  - Test fixtures referring to a fake "Halong Lux" cruise — fine
  - All user-facing copy must read "Ha Long"
- **"travelers" / "guests"** — never "tourists" / "customers". Single violation: `src/lib/countries.ts:3` ("walk-in customers are foreign tourists") — internal comment, acceptable.
- **No scam framing.** `grep -i scam src/ messages/` returns zero — clean.
- **No founders-answer-inquiries copy** — use "our team".
- **Lantern Route H1 coupling.** `src/app/[locale]/(site)/page.tsx` H1 metaphor depends on the brand string. Any rebrand requires copy rewrite.

## Branding Strings

**Rule:** Resolve brand identity from `getBrand()` (server) or `useBrandName()` (client) — never hardcode.

**Helpers:**
- `src/lib/brand.ts` — `getBrand()` reads `host`/`x-forwarded-host` headers, returns `BrandConfig` (name + email). Server-only.
- `src/lib/brand-client.ts` — `useBrandName()` reads `window.location.hostname`. Client-only.
- `src/lib/constants.ts` — `getBrandConfigFromHostname(host)` and `BrandConfig` type.

**Hardcoded "GetGo Travel" survey:**
- `src/lib/shortlist-email.ts:72` — `env.RESEND_FROM_NAME?.trim() || "GetGo Travel"` (acceptable: env-driven with fallback)

**Pattern across 16 callsites** (e.g. `src/app/[locale]/layout.tsx:41`, `src/app/[locale]/(site)/contact/page.tsx:131-186`): `const { name, email } = await getBrand()`.

**Note:** the rule referenced as `getBrandName()` / `getBrandEmail()` is implemented as destructuring from `getBrand()` returning `BrandConfig` — there are no separate `getBrandName` / `getBrandEmail` functions. The behavioral guarantee (brand-coupled, never hardcoded) is the same.

## File Naming

- **Components:** kebab-case, `.tsx` (`save-button.tsx`, `cruise-filters.tsx`, `hero-section.tsx`)
- **Utilities:** kebab-case, `.ts` (`format-duration.ts`, `cruise-filter-helpers.ts`, `phone.ts`)
- **Tests:** `*.test.ts` / `*.test.tsx`, colocated next to source
  - Some legacy tests live in `src/lib/__tests__/` — both patterns are accepted
- **No PascalCase filenames** anywhere in `src/` (verified)

## TypeScript

- `strict: true` — `tsconfig.json`
- Path alias: `@/*` → `./src/*`
- Module resolution: `bundler`, target ES2017, JSX `react-jsx`
- 127 `.ts` files, 156 `.tsx` files in `src/`

## Server vs Client Boundary

- **71 client components** (`"use client"` at top) — interactive components, hooks, anything reading `useState`/`useEffect`/`useSearchParams`
- **6 server-action modules** (`"use server"` at top) — `src/app/actions/*.ts`
- **Default = server** (Next.js App Router) — pages, layouts, data fetching, metadata are all server unless explicitly marked client
- Server actions return discriminated-union results: `{ success: true, ... } | { success: false, error: string }` (see `src/app/actions/contact.ts:13-22`)

## Import Organization

Biome's `assist.actions.source.organizeImports: "on"` enforces order automatically on save / `biome check --write`. Observed order (e.g. `src/app/[locale]/(site)/blog/[slug]/page.tsx`):
1. External named imports (`lucide-react`, `next`, `next/image`, `next/navigation`, `next-intl/server`, `next-seo`)
2. Internal `@/components/...` (alphabetical by path)
3. Internal `@/lib/...`
4. Internal `@/sanity/...`
5. `import type` lines mixed in among the relevant import block

`import type` is enforced by `style.useImportType: "warn"`.

## Code Style (Biome 2.4.13)

`biome.json` rules in effect:
- 2-space indent, 100-char lines, LF line endings
- Double quotes, **no semicolons** (`"semicolons": "asNeeded"`)
- Trailing commas: `all`
- Arrow parens: `always`
- JSX double quotes
- `noNonNullAssertion: warn` (off for `src/sanity/**`)
- `noExplicitAny: warn`, `noArrayIndexKey: warn`
- `useConst: error`, `useImportType: warn`, `noParameterAssign: warn`
- A11y suite enabled (alt text, anchor content, button type, valid anchor, focusable interactive)

**Per-folder overrides:**
- `src/sanity/**` — `noNonNullAssertion: off` (working with generated types)
- `src/components/json-ld.tsx` — `noDangerouslySetInnerHtml: off`
- `src/app/**/error.tsx` — `noShadowRestrictedNames: off`
- `src/components/ui/**` — relaxed a11y rules (shadcn primitives)

**Run safe autofix:** `pnpm exec biome check --write` (never `--unsafe`).

## Error Handling

- Server actions return tagged `{ success: false, error: "..." }` instead of throwing
- API routes return `Response.json({...}, { status: 4xx })` for known errors, throw for unknown
- Schema validation via Zod — schemas live in `src/lib/schemas/`
- Forms use `react-hook-form` + `@hookform/resolvers/zod` for client-side validation; server re-validates with `schema.safeParse`

## Logging

- Production: Sentry (`@sentry/nextjs`) — configured in `instrumentation.ts`, `instrumentation-client.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`
- Dev/local: `console.error` for diagnostic, never `console.log` for warm-path code

## Anti-patterns

- No featured-product carousels on the homepage (per memory `feedback_no_homepage_featured_products`). Homepage is Hero → WhyChoose → Testimonials → CTA.
- No DMC-positioning copy — GetGo is a travel agency.
- Don't promise founders personally answer inquiries — use "our team".

---

*Convention analysis: 2026-04-30*
