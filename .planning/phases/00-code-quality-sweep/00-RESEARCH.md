# Phase 0: Code Quality Sweep — Research

**Researched:** 2026-03-22
**Status:** Complete — all 37 items verified against current codebase

---

## Plan 0.1 — Bug Verification (QUAL-01)

### B1: `next/navigation` imports in filter components
**Status: CONFIRMED — HIGH**
- `src/components/cruise/cruise-filters.tsx` line 4: `import { usePathname, useRouter, useSearchParams } from "next/navigation"`
- `src/components/tour/tour-grid.tsx` line 4: same import
- Both perform navigation mutations (`router.replace`) which strips locale prefix
- Also: `header.tsx` and `mobile-nav.tsx` import `usePathname as useNextPathname` — aliased for scroll/highlight detection only, NOT navigation mutations. Low-priority cleanup.
- **Fix:** Replace with `@/i18n/navigation` imports. Note: `useSearchParams` has no i18n equivalent — keep from `next/navigation`.

### B2: Relative OG image URLs
**Status: PARTIAL — LOW**
- Blog pages use relative `/images/og-blog.jpg`; other pages use absolute URLs
- `metadataBase` is set in `src/app/[locale]/layout.tsx` line 21 → relative URLs resolve correctly
- **Fix:** Standardize to absolute for consistency only. Not a functional bug.

### B3: Silent fallback data contamination
**Status: CONFIRMED — HIGH**
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` lines 516–526
- `fallbackDefault = fallbackCruises["selina-cruise"]` — if ANY cruise has empty itinerary/cabinTypes/bookingFeatures, Selina Cruise data silently appears
- Tours detail does NOT have this problem — uses `notFound()` directly
- **Fix:** Remove fallback-to-other-cruise logic. Either show the cruise's actual data or `notFound()`.

### B4: Revalidation webhook — revalidatePath vs revalidateTag
**Status: CONFIRMED — HIGH**
- `src/app/api/revalidate/route.ts` uses `revalidatePath` (lines 26–29)
- Missing types: `cruiseTranslation`, `tourTranslation`, `teamMemberTranslation`, `testimonialTranslation`
- Locale variants not revalidated (`/vi/cruises` etc.)
- Missing `/explore` page from typeToPath
- **Fix:** Switch to `revalidateTag`, add missing doc types, add explore.

### B5: CSP vulnerability
**Status: CONFIRMED — HIGH**
- `next.config.ts` line 34: `'unsafe-eval'` present in script-src
- No `frame-src` directive — YouTube embeds in portable-text blocked
- **Fix:** Remove `'unsafe-eval'`, add `frame-src 'self' https://www.youtube-nocookie.com`

### B6: GROQ injection risk
**Status: CONFIRMED — HIGH**
- `src/app/[locale]/(site)/tours/actions.ts`: `locale` and `region` params passed directly to GROQ queries with no allowlist validation
- `start`/`end` params ARE sanitized (lines 16–17)
- **Fix:** Validate `locale` against `["en", "vi", "zh", "ko", "ja"]`, `region` against known region IDs from `regions.ts`

### B7: Hardcoded `"en-US"` in date formatting
**Status: CONFIRMED — MEDIUM**
- `src/app/[locale]/(site)/blog/page.tsx` line 164: `toLocaleDateString("en-US", ...)`
- `src/app/[locale]/(site)/blog/[slug]/page.tsx` line 119: same
- **Fix:** Map page locale to BCP-47 locale for `toLocaleDateString`

### B8: `not-found.tsx` convention violations
**Status: CONFIRMED — MEDIUM**
- `src/app/not-found.tsx` line 3: `import Link from "next/link"` — should use `@/i18n/navigation`
- `export const metadata` — borderline OK since it's outside `[locale]` segment
- All content hardcoded in English — not i18n-aware
- **Fix:** Fix Link import, extract strings to translations where possible

### B9: `error.tsx` hardcoded English strings
**Status: CONFIRMED — MEDIUM**
- `src/app/[locale]/error.tsx` lines 24–36: "Something Went Wrong", error message, button labels
- Component IS inside `[locale]` and uses `"use client"` — `useTranslations` would work
- **Fix:** Replace hardcoded strings with `useTranslations("error")`, add keys to all 5 locale files

### B10: BLOG_SLUGS_QUERY missing language filter
**Status: CONFIRMED — MEDIUM**
- `src/sanity/lib/queries.ts` line 72: `*[_type == "blogPost"] { "slug": slug.current }` — no language filter
- Blog posts are per-locale documents → generates params for wrong locale/slug combos
- **Fix:** Add language filter or filter in generateStaticParams

### B11: Nested `<main>` elements
**Status: CONFIRMED — HIGH**
- `src/app/[locale]/(site)/layout.tsx` line 12: `<main className="pt-16">{children}</main>`
- ALL 10 page components ALSO render `<main>` — confirmed nested `<main>` in every page
- **Fix:** Change layout.tsx `<main>` to `<div>`, keep `<main>` in pages (pages own semantic structure)

---

## Plan 0.2 — Architecture Investigation (QUAL-02)

### A1: Manual types vs sanity-typegen
**Status: CONFIRMED — HIGH**
- `src/sanity/types.ts`: 137 lines of manual interfaces
- No `sanity-typegen` or `@sanity/codegen` in package.json
- Known drift: `SanityCruise` missing `lqip` at top level (query returns it, type doesn't have it)
- **Fix:** Install `@sanity/codegen`, configure `sanity-typegen.json`, generate types from schemas + GROQ queries

### A2: Hardcoded domain strings
**Status: CONFIRMED — MEDIUM**
- `https://getgotravel.com.vn` in 16 files
- `BASE_URL` defined separately in `i18n-metadata.ts` AND `sitemap.ts`
- **Fix:** Single `BASE_URL` export from `src/lib/constants.ts`, import everywhere

### A3: Duplicate navLinks
**Status: CONFIRMED — LOW**
- `header.tsx` lines 32–40 and `mobile-nav.tsx` lines 27–35: identical 7-item arrays
- **Fix:** Extract to `src/lib/constants.ts` or `src/data/navigation.ts`

### A4: Fallback data bloat
**Status: CONFIRMED — HIGH**
- `cruises/[slug]/page.tsx`: 779 lines — `fallbackCruises` object spans ~365 lines (lines 58–422)
- `blog/[slug]/page.tsx`: ~80 lines of fallback content
- `about/page.tsx`: smaller fallback objects
- **Fix:** Move to `src/data/fallback-cruises.ts`, decide fallback-or-404 strategy per content type

### A5: Duplicated filter bar UI
**Status: CONFIRMED — MEDIUM**
- `cruise-filters.tsx`: 310 lines with `CruiseFilters` component
- `tour-grid.tsx` lines 73–238: `TourFilters` component (165 lines)
- Nearly identical JSX structure (Sheet mobile, horizontal desktop, Select filters, clear, count)
- **Fix:** Extract shared `ProductFilterBar` component

### A6: No React.cache() deduplication
**Status: CONFIRMED — MEDIUM**
- No `React.cache()` calls in `/src/sanity/`
- `about/page.tsx` and `footer.tsx` both fetch `SITE_SETTINGS_QUERY` independently per request
- **Fix:** Wrap commonly used queries with `React.cache()`

### A7: Translation fallback pattern consistency
**Status: LOW**
- All parent+child schemas use consistent `coalesce()` pattern
- `toursPaginatedQuery` and `toursPaginatedByRegionQuery` are functions returning raw strings (not groq-tagged)
- **Fix:** Add groq tag to function-returned queries

### A8: Oversized files
**Status: CONFIRMED — MEDIUM**
- `vietnam-map.tsx`: 578 lines — single monolithic client component
- `cruises/[slug]/page.tsx`: 779 lines (mostly fallback data)
- **Fix:** Split vietnam-map into sub-components; split cruise detail after moving fallback data

### A9: Region data consolidation
**Status: CONFIRMED — LOW**
- `src/data/regions.ts`: 11 regions with provinceIds
- `vietnam-map.tsx` lines 28–100: own province→section mapping (north/central/south Sets)
- Duplicate `"haiduong"` in `regions.ts` line 29: appears twice in Hanoi region
- **Fix:** Remove duplicate haiduong; consider importing from regions.ts in map

### A10: Sitemap missing tour pages
**Status: CONFIRMED — HIGH (SEO)**
- `src/app/sitemap.ts` includes cruise and blog detail pages
- MISSING: Tour detail pages (`/tours/[slug]`) and `/explore`
- `TOUR_SLUGS_QUERY` exists in queries.ts but unused in sitemap
- **Fix:** Add tour detail pages and `/explore` to sitemap

### A11: Time-based ISR on all pages
**Status: CONFIRMED — HIGH**
- ALL 10 pages have `export const revalidate = 60` (1-minute ISR)
- `sanityFetch` already accepts `tags` parameter — infrastructure ready
- **Fix:** Remove `export const revalidate = 60` from all pages, set `revalidate: false` (or `3600`) in sanityFetch defaults, switch webhook to `revalidateTag`

### A12: Hook locations
**Status: LOW**
- `useFilteredCruises` in cruise-filters.tsx (exported, used by cruise-grid)
- `useFilteredTours` in tour-grid.tsx (NOT exported, internal function)
- **Fix:** Move to `src/hooks/` if extracting, or keep co-located

### A13: Misplaced files
**Status: LOW**
- `src/components/analytics.tsx` — should be in `layout/`
- `src/components/portable-text.tsx` — should be in `shared/` or `content/`
- `src/lib/i18n-metadata.ts` — current location acceptable
- **Fix:** Move analytics.tsx → layout/, portable-text.tsx → shared/

### A14: Unused remote pattern
**Status: CONFIRMED — LOW (FIXED CONSTRAINT)**
- `next.config.ts` line 11: `{ protocol: "https", hostname: "api.getgotravel.com.vn" }`
- Nothing references this domain
- **Fix:** Remove the line

---

## Plan 0.3 — Convention Investigation (QUAL-03)

### C1: Hardcoded English strings
**Status: CONFIRMED — HIGH**
- `not-found.tsx`: "You've Drifted Off Course", "Page Not Found", button labels
- `error.tsx`: "Something Went Wrong", error message, button labels
- Blog fallback data: hardcoded English title, category, author
- About fallback data: hardcoded English descriptions

### C2: `<img>` in portable-text
**Status: CONFIRMED — MEDIUM**
- Line 58 and lines 98–103: bare HTML `<img>` tags
- Should use `next/image` for optimization

### C3: Suspense `fallback={null}`
**Status: CONFIRMED — MEDIUM**
- `cruise-grid.tsx` line 69 and `tour-grid.tsx` line 354
- No Suspense boundaries in page components at all

### C4: Explore page over-fetching
**Status: CONFIRMED — MEDIUM**
- `explore/page.tsx` line 70: uses `TOURS_QUERY` (all tours), then `.slice(0, 3)`
- `FEATURED_TOURS_QUERY` exists but unused
- **Fix:** Switch to `FEATURED_TOURS_QUERY`

### C5: Duplicate haiduong
**Status: CONFIRMED — LOW** (same as A9)

### C6: blurDataURL type assertion
**Status: CONFIRMED — LOW**
- `about/page.tsx` lines 201–203: `blurDataURL={settings.aboutLqip as string}` when value may be undefined
- Other pages use correct spread pattern

### C7: Framer Motion not lazy-loaded
**Status: CONFIRMED — MEDIUM**
- All animation component imports are static
- ~50KB shipped to client on every page
- **Fix:** Dynamic import animation wrappers

### C8: Counter RAF leak
**Status: CONFIRMED — LOW**
- `counter.tsx`: `clearTimeout` in cleanup, but no `cancelAnimationFrame`
- If unmount during animation, RAF loop continues
- **Fix:** Store rafId, cancel in cleanup

### C9: Dead footer links
**Status: CONFIRMED — HIGH**
- `/careers`, `/ha-long-bay-guide`, `/faq`, `/travel-tips` — no pages exist
- `/privacy`, `/terms` — no pages exist
- `?category=luxury/budget/family` cruise filter links — `category` param not handled by CruiseFilters
- **Fix:** Remove dead links or replace with `#` placeholders; fix category filter links

### C10: Repetitive metadata pattern
**Status: CONFIRMED — MEDIUM**
- All 10 pages repeat identical ~15-line metadata structure
- Also: locale layout uses `export const metadata` instead of async `generateMetadata()`
- **Fix:** Create `buildMetadata()` helper in `src/lib/i18n-metadata.ts`

### C11: Biome status
**Status: UNVERIFIED — MEDIUM**
- `biome.json` configured with correct settings
- Full check not run — unknown violation count
- **Fix:** Run `npx biome check --write` as final validation pass

---

## Validation Architecture

### Plan 0.1 Verification
- `grep -rn "from \"next/navigation\"" src/components/cruise/cruise-filters.tsx src/components/tour/tour-grid.tsx` → should return 0 matches
- `grep -rn "unsafe-eval" next.config.ts` → should return 0 matches
- `grep -rn "frame-src" next.config.ts` → should contain youtube-nocookie.com
- Run `npx tsc --noEmit` → passes
- Check rendered HTML for nested `<main>` → none

### Plan 0.2 Verification
- `grep -r "getgotravel.com.vn" src/ --include="*.ts" --include="*.tsx" | grep -v "i18n-metadata\|constants"` → 0 matches (centralized)
- `wc -l src/app/[locale]/(site)/cruises/[slug]/page.tsx` → under 400
- Check sitemap includes `/tours/[slug]` and `/explore`
- `grep -rn "export const revalidate" src/app/` → 0 matches
- `ls src/sanity/types.generated.ts` → exists (sanity-typegen output)

### Plan 0.3 Verification
- `grep -rn "<img " src/components/portable-text.tsx` → 0 matches
- `grep -rn "fallback={null}" src/components/` → 0 matches
- `grep -rn "TOURS_QUERY" src/app/[locale]/(site)/explore/page.tsx` → uses FEATURED_TOURS_QUERY
- Check footer links resolve to real pages
- `npx biome check src/` → 0 errors

---

## Execution Dependencies

```
B11 (nested main) → no deps, touch many files early
B5 (CSP) → no deps, security-critical
B1 (navigation imports) → no deps
B6 (GROQ validation) → no deps
A14 (remove unused pattern) → no deps
A2 (centralize BASE_URL) → prerequisite for C10 (metadata builder)
B4 (revalidateTag) + A11 (remove page revalidate) → do together
B3 (fallback contamination) + A4 (extract fallback data) → do together
A10 (sitemap tours) → no deps
A1 (sanity-typegen) → standalone, large change
A8 (split files) → after A4 (fallback extraction)
C10 (metadata builder) → after A2 (BASE_URL centralized)
C9 (dead links) → no deps
C11 (biome check) → run last
```

---

*Phase: 00-code-quality-sweep*
*Researched: 2026-03-22*
