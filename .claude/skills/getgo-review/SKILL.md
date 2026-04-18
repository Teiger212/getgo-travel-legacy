---
name: getgo-review
description: Project-specific review checklist for GetGo Travel. Use before /review, /ship, PR creation, or when auditing a set of changes. Covers i18n correctness, Sanity query patterns, SEO/metadata, content terminology, dark-mode bans, and performance regressions. Load this after gstack /review to add the GetGo-specific pass.
---

# GetGo Travel — project review checklist

Run through these in order. Flag anything that fails; don't auto-fix unless asked.

## i18n

- [ ] No `next/link` or `next/navigation` imports — must use `@/i18n/navigation`
- [ ] Every page component calls `setRequestLocale(locale)` before rendering
- [ ] No `export const metadata` — must be `export async function generateMetadata()`
- [ ] Dynamic routes cross-product locales × slugs in `generateStaticParams`
- [ ] Translation keys exist in all 5 locale files (`messages/{en,vi,zh,ko,ja}.json`) with parallel structure
- [ ] No `middleware.ts` file — routing proxy is `src/proxy.ts` (Next.js 16 renamed it)

## Sanity

- [ ] Queries use `coalesce()` translation fallback — no N+1 subqueries in list views
- [ ] Raw `client.fetch(...)` not used — always `sanityFetch<T>()` from `src/sanity/lib/fetch.ts`
- [ ] Image references use `urlFor()` with `.auto("format").quality(80)`
- [ ] LQIP fields cast as `string` (type inference returns `{}`)
- [ ] Types prefixed with `Sanity*` (e.g. `SanityCruise`, not `Cruise`)
- [ ] `import type` for type-only imports (Biome enforces)
- [ ] After schema or query change: `pnpm typegen` run
- [ ] Cache tags set on `sanityFetch` (`["cruise"]`, `["tour"]`, `["blogPost"]`)

## SEO

- [ ] JSON-LD structured data present where applicable (TouristTrip, Article, BreadcrumbList)
- [ ] Canonical URL set in `generateMetadata()`
- [ ] `alternates.languages` populated via `getAlternateLanguages()` for hreflang
- [ ] OG image + description present

## Content

- [ ] "Ha Long" (two words, both capitalized) — never "Halong" or "Ha long"
- [ ] "travelers" / "guests" — never "tourists" or "customers"
- [ ] No dark mode classes or `dark:` variants
- [ ] No "avoid scams" / "scam-free" framing
- [ ] No claims that founders personally answer inquiries — use "our team"

## Performance

- [ ] No heavy dependencies added (moment.js, full lodash, jquery)
- [ ] Images have `loading="lazy"` or explicit width/height
- [ ] No synchronous scripts without async/defer

## Image assets

- [ ] No images at repo root (must be in `/public/images/`)
- [ ] `.gitignore` still contains `/*.png`, `/*.jpg` safety net

## CSP (next.config.ts)

- [ ] `connect-src` includes `https://www.google.com` and `https://stats.g.doubleclick.net` (GA4 needs these for `/g/collect` and doubleclick pings)
- [ ] No wildcard `*` in any directive

## Detection commands

```bash
rg -n 'from ["'"'"']next/link["'"'"']|from ["'"'"']next/navigation["'"'"']' src/
rg -n 'export const metadata' src/app/
rg -n 'dark:' src/ -g '!*.generated.ts'
rg -n '\b[Hh]along\b|\bHa long\b' src/ messages/
rg -n '\btourists?\b|\bcustomers?\b' src/ messages/
rg -n 'client\.fetch\(' src/
rg -n 'urlFor\(.*\)\.(?!.*auto\(' src/ --pcre2
```
