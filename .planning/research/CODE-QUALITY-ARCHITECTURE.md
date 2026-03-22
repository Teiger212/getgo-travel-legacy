# Code Quality Audit -- Architecture

**Date:** 2026-03-22
**Scope:** Full codebase architectural review -- module boundaries, data flow, composition patterns, schema/query/type coherence, shared abstractions, extensibility, and configuration
**Prerequisite reading:** CODE-QUALITY-AUDIT.md, CODE-QUALITY-COMPONENTS.md, CODE-QUALITY-DATA.md (surface-level findings)

---

## Executive Summary

The codebase is well-structured for a ~10K-line early-stage product. The tech stack choices (App Router, Sanity parent+child, next-intl, shadcn/ui) are sound. However, the architecture has grown organically around two product types (cruises and tours) without establishing the abstractions needed for a third (packages). The dominant pattern is **copy-paste polymorphism**: cruises and tours share nearly identical data flows, UI patterns, and query structures, but each is implemented independently. This works at two product types; it will become painful at three and unmanageable at four.

Seven architectural issues warrant attention before the Packages milestone.

---

## ARCH-01: No "Product" abstraction unifies Cruises, Tours, and (future) Packages

**Severity:** HIGH -- will block Packages feature
**Phase:** 0 (foundational)

### What the issue is

Cruises and tours are conceptually both "bookable travel products" with shared attributes: name, slug, price, rating, reviewCount, duration, mainImage, badge, description, featured. But there is no shared type, no shared query pattern, and no shared mapper. Instead, each product type is handled through parallel but disconnected code paths:

- **Schemas:** `cruise.ts` and `tour.ts` define the same fields independently (price, rating, reviewCount, featured, mainImage, gallery, slug with the same uniqueness validator). Field names sometimes differ for no semantic reason (cruise has `location`, tour has `destinations`; cruise has `cabinCount`, tour has `groupSize`).
- **Queries:** `queries.ts` has separate query constants for cruises and tours that share structural patterns but are textually independent. The translation fallback is implemented four different ways (string constants for cruises, a function for tours, inline for teamMember/testimonial).
- **Types:** `SanityCruise` and `SanityTour` are flat interfaces with significant field overlap but no shared base.
- **Components:** `CruiseGrid` and `TourGrid` both wrap `ProductCard` + `StaggerGrid` + filters, but duplicate the shell logic. `CruiseFilters` and `TourFilters` are copy-pasted with minor filter option differences.
- **Pages:** `cruises/page.tsx` and `tours/page.tsx` follow the same data fetch -> transform -> grid pattern with no shared page template.
- **Mappers:** Three separate Sanity-to-card mapping functions exist: in `cruises/page.tsx` (lines 148-165), `explore/page.tsx` (lines 76-106), and `tours/actions.ts` (lines 38-55). All do the same `urlFor(mainImage).width(800).height(500)...` chain.

### Why it matters

When Packages are added, a developer must:
1. Create a new Sanity schema by copying `tour.ts`
2. Create a new translation schema by copying `tour-translation.ts`
3. Add a new translation subquery or copy the cruise pattern
4. Add a new set of queries (`PACKAGES_QUERY`, `PACKAGE_BY_SLUG_QUERY`, etc.)
5. Add a new TypeScript interface `SanityPackage`
6. Add a new mapper function
7. Create a new `PackageGrid` component by copying `TourGrid`
8. Create a new `PackageFilters` component by copying `TourFilters`
9. Create a new listing page by copying `tours/page.tsx`
10. Create a new detail page by copying `tours/[slug]/page.tsx`
11. Update `revalidate/route.ts` with the new type
12. Update `sitemap.ts` with the new slug query
13. Update the footer with new link group
14. Update structured data

That is 14 files to touch, with most of the code copy-pasted. Every copy introduces divergence risk.

### Recommended fix

Introduce a **Product abstraction layer** in three steps:

**Step 1: Shared base types** (`src/sanity/types.ts`)
```ts
interface BaseProduct {
  _id: string
  name: string
  slug: string
  mainImage?: SanityImage
  lqip?: string
  price: number
  rating?: number
  reviewCount?: number
  duration: string
  description: string
  badge?: string
  featured: boolean
  seo?: { metaTitle?: string; metaDescription?: string }
}

interface SanityCruise extends BaseProduct { /* cruise-specific fields */ }
interface SanityTour extends BaseProduct { /* tour-specific fields */ }
```

**Step 2: Shared mapper** (`src/lib/mappers.ts`)
```ts
function productToCard(product: BaseProduct, imageSize = { w: 800, h: 500 }): ProductCardData
function cruiseToCard(cruise: SanityCruise): CruiseCardData
function tourToCard(tour: SanityTour): TourCardData
```

**Step 3: Shared filter/grid shell** (`src/components/shared/filter-bar.tsx`)
Extract the filter bar layout (mobile sheet + desktop bar + results count + clear button) as a compound component that accepts filter slots as children.

---

## ARCH-02: Data flows through three implicit transformation layers with no clear contract

**Severity:** HIGH -- creates silent bugs
**Phase:** 0

### What the issue is

Data flows from Sanity to rendered UI through three layers, but the contracts between layers are implicit:

1. **Sanity query** projects a specific shape from the document store
2. **Page component** receives the result typed as `SanityCruise` (which may not match the actual projection)
3. **Page component** transforms it into a card data shape (inline `.map()`)
4. **Client component** receives the card data and renders it

The problem is that layers 1 and 2 have no enforced contract. The TypeScript types (`SanityCruise`, `SanityTour`) are hand-maintained and have already drifted from the actual query projections (documented in DATA-LAYER ISSUE-11/12). Concretely:

- `CRUISES_QUERY` (list view) projects only `{ name, description, duration, badge, guests }` from translation, but `SanityCruise` treats ALL translation fields as available (including `fullDescription`, `itinerary`, `cabinTypes`)
- `SanityCruise` is missing the `lqip` field that every query projects
- The card mapping in `cruises/page.tsx` uses `"lqip" in cruise` guards because the type does not declare `lqip` -- this is a type hole, not a feature

This means:
- A developer looking at `SanityCruise` has no idea which fields are populated for list views vs detail views
- Adding a new field to a query requires updating the query string, the TypeScript type, and the mapper -- but nothing enforces that all three are updated
- The `"field" in obj` guards sprinkled throughout page components are a code smell indicating the types do not describe the actual runtime shape

### Why it matters

- Silent data bugs: a field added to a query but not the type will be ignored by TypeScript
- Silent data bugs: a field assumed present (because it is in the type) but not projected by the list query will be `undefined` at runtime
- The "field in obj" guards make the code harder to read and maintain

### Recommended fix

1. **Split types by query shape:**
   - `SanityCruiseCard` (list view fields only) -- used by `CRUISES_QUERY`, `FEATURED_CRUISES_QUERY`
   - `SanityCruiseFull` (all fields) -- used by `CRUISE_BY_SLUG_QUERY`
   - Same for tours: `SanityTourCard` and `SanityTourFull`

2. **Add `lqip` to all types** since every query projects it

3. **Consider Sanity typegen:** `npx sanity typegen generate` can auto-generate types from GROQ queries, eliminating the manual drift. This is the strongest long-term solution but requires migration effort.

4. **Wrap `sanityFetch` calls in cached functions** using React's `cache()`:
```ts
// src/sanity/lib/loaders.ts
import { cache } from "react"

export const getCruiseBySlug = cache(async (slug: string, locale: string) =>
  sanityFetch<SanityCruiseFull>({
    query: CRUISE_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["cruise"],
  })
)
```
This gives each query a named function with a specific return type, making the contract explicit. It also enables React request deduplication (solving the double-fetch in generateMetadata + page noted in AUDIT 5a).

---

## ARCH-03: Fallback data is an ad-hoc system with no coherent strategy

**Severity:** MEDIUM -- creates inconsistent UX and maintenance burden
**Phase:** 1

### What the issue is

The codebase has two fundamentally different purposes for "fallback" data, but they are mixed together without distinction:

**Purpose A: Development scaffolding** -- Show something meaningful when Sanity is not configured (fresh clone, CI, design reviews). The `isSanityConfigured` flag exists for this purpose.

**Purpose B: Content resilience** -- Show graceful degradation when a CMS document is incomplete (e.g., a cruise published without an itinerary).

These two concerns are conflated throughout:

| Page | Strategy | Lines of fallback data |
|------|----------|----------------------|
| `cruises/[slug]/page.tsx` | 365 lines of hardcoded cruise objects in-file | Purpose A + B mixed |
| `cruises/page.tsx` | 70 lines of hardcoded cruise list | Purpose A |
| `page.tsx` (home) | 95 lines of fallback USPs, testimonials, stats, cruises | Purpose A |
| `about/page.tsx` | 55 lines of fallback values, team, stats | Purpose A |
| `blog/[slug]/page.tsx` | 90 lines of hardcoded article body in JSX | Purpose A (English only) |
| `blog/page.tsx` | 30 lines of fallback posts | Purpose A |
| `contact/page.tsx` | 25 lines of fallback contact info | Purpose A + B |
| `tours/[slug]/page.tsx` | 0 lines -- calls `notFound()` immediately | Neither |
| `tours/page.tsx` | 0 lines -- renders empty grid | Neither |
| Footer | 15 lines of fallback social/contact | Purpose B |

The total fallback data is ~745 lines spread across 8 files. The inconsistency is the real problem:
- Cruise detail pages show another cruise's itinerary when data is missing (AUDIT 8b)
- Tour detail pages 404 immediately (no fallback)
- Blog detail pages never 404 (always show hardcoded content)
- Stats show different numbers on homepage vs about page (AUDIT 3d)

### Why it matters

- Content editors cannot predict what happens when they publish incomplete content
- 745 lines of English-only hardcoded content cannot be translated (i18n violation)
- When Packages are added, another ~100 lines of fallback will be needed (or a different decision)
- The fallback data drifts from real content over time with no mechanism to detect it

### Recommended fix

1. **Decide on a site-wide fallback policy** and document it in CLAUDE.md:
   - **Pre-launch:** Show fallback content for development and demos
   - **Post-launch:** Remove all Purpose A fallbacks; use `notFound()` for missing documents; use empty-state UI for missing optional fields (itinerary, cabins)

2. **Move all fallback data to `src/data/fallbacks/`** immediately, regardless of strategy:
   - `src/data/fallbacks/cruises.ts`
   - `src/data/fallbacks/home.ts`
   - `src/data/fallbacks/about.ts`
   - `src/data/fallbacks/blog.ts`

   This separates content from code and makes the total fallback surface visible.

3. **For Purpose B (incomplete CMS data):** build empty-state components (`<EmptyItinerary />`, `<EmptyCabins />`) rather than substituting another product's content.

---

## ARCH-04: Component-page boundary violation -- pages are monolithic renderers

**Severity:** MEDIUM -- impedes decomposition and testing
**Phase:** 1

### What the issue is

Every page file (except `tours/page.tsx`) mixes three concerns in a single function:

1. **Data fetching** -- `sanityFetch()` calls with query params
2. **Data transformation** -- fallback resolution, Sanity-to-card mapping, image URL building
3. **Rendering** -- 100-400 lines of JSX

The homepage (`page.tsx`, 439 lines) and cruise detail page (`cruises/[slug]/page.tsx`, 780 lines) are the worst offenders. The cruise detail page contains the gallery building IIFE, itinerary accordion, cabin tabs, and booking sidebar -- all inline in a single function component.

The App Router encourages thin page components that compose server components:
```
page.tsx (fetch + compose)
  -> <HeroSection />     (render section)
  -> <FeaturedCruises />  (render section)
  -> <Testimonials />     (render section)
```

Instead, the current pattern is:
```
page.tsx (fetch + transform + render EVERYTHING)
```

### Why it matters

- A developer editing the cruise booking sidebar must scroll past 365 lines of fallback data and 200 lines of gallery/header/itinerary JSX to find it
- Sections cannot be independently tested
- Sections cannot be independently cached or streamed with Suspense boundaries
- The page function's cognitive load grows linearly with every section added

### Recommended fix

For the two largest pages:

**Homepage** -- extract into `src/components/home/`:
- `hero-section.tsx`
- `featured-cruises-section.tsx`
- `why-choose-us-section.tsx`
- `testimonials-section.tsx`
- `stats-section.tsx`

The page reduces to ~60 lines: data fetching + section composition.

**Cruise detail** -- extract into `src/components/cruise/`:
- `cruise-gallery.tsx` (replaces the IIFE)
- `cruise-header.tsx`
- `cruise-itinerary.tsx`
- `cruise-cabin-tabs.tsx`
- `cruise-booking-sidebar.tsx`

After extraction + fallback data removal, the page reduces to ~80 lines.

---

## ARCH-05: Three independent sources of truth for region/province data

**Severity:** MEDIUM -- will cause data bugs on region changes
**Phase:** 1

### What the issue is

Region and province information is defined in three separate places that can drift:

**Source 1: `src/data/regions.ts`** -- the canonical list of 11 tourism regions with their province IDs, section membership (north/central/south), and hrefs. This is the intended single source of truth.

**Source 2: `src/components/explore/vietnam-map.tsx`** (lines 28-100) -- hardcoded `Set<string>` literals for `northProvinces`, `centralProvinces`, `southProvinces`. These contain provinces NOT in `regions.ts` (e.g., `hoabinh`, `bacgiang` in the north set) because they represent ALL Vietnamese provinces, not just the tourism-region ones. But the overlap provinces are maintained independently and can diverge.

**Source 3: `src/sanity/schemas/tour.ts`** (lines 46-58) -- a hardcoded `options.list` array of region values. If a region is added or renamed in `regions.ts`, the Sanity schema will not automatically update. A content editor selecting regions in Studio sees a stale list.

**Source 4: `src/components/tour/tour-grid.tsx`** (lines 32-44) -- a hardcoded `REGIONS` array used for the filter dropdown. This is yet another copy of the region list.

Adding a new region requires updating 4 files. The recent expansion from 9 to 11 regions (adding `northeast` and `southCoast`) was likely done manually across all four sources -- any omission would cause a silent filter/display bug.

### Why it matters

- Adding, removing, or renaming a region requires touching 4 files with no compile-time enforcement
- The `vietnam-map.tsx` province sets include provinces that are NOT in any tourism region (like `hoabinh`), making the divergence intentional in some cases but accidental in others
- The Sanity schema `options.list` is a build-time artifact; it cannot be derived from `regions.ts` without a code generation step

### Recommended fix

1. **Derive the map province sets from `regions.ts`:**
```ts
// In vietnam-map.tsx or a shared data file:
const northProvinces = new Set(
  tourismRegions
    .filter(r => northRegionIds.has(r.id))
    .flatMap(r => r.provinceIds)
)
```
For provinces that belong to no tourism region (like `hoabinh`), add them to the nearest region in `regions.ts` or maintain a small explicit `unassignedProvinces` set.

2. **Derive the `REGIONS` array in `tour-grid.tsx` from `regions.ts`:**
```ts
import { tourismRegions } from "@/data/regions"
const REGIONS = tourismRegions.map(r => r.id)
```

3. **For the Sanity schema:** generate the region list from `regions.ts` at schema-definition time (this works because Sanity schemas are defined in Node at build time):
```ts
import { tourismRegions } from "../../data/regions"
options: {
  list: tourismRegions.map(r => ({ title: r.id, value: r.id }))
}
```
This requires the `regions.ts` module to be importable from the Sanity schema, which it should be since both run in Node.

---

## ARCH-06: No request-scoped data caching -- `sanityFetch` is called redundantly

**Severity:** MEDIUM -- latency impact, fragile deduplication
**Phase:** 1

### What the issue is

Multiple pages call `sanityFetch` with the same query and params from both `generateMetadata` and the page function:

- `cruises/[slug]/page.tsx`: `CRUISE_BY_SLUG_QUERY` called at line 447 (metadata) and line 510 (page)
- `tours/[slug]/page.tsx`: `TOUR_BY_SLUG_QUERY` called at line 46 (metadata) and line 102 (page)
- `blog/[slug]/page.tsx`: `BLOG_POST_BY_SLUG_QUERY` called at line 42 (metadata) and line 105 (page)

Additionally, `SITE_SETTINGS_QUERY` is fetched independently by the homepage, about page, contact page, and the footer -- four separate fetch calls per request for pages that render the footer plus the page content. Next.js fetch deduplication may or may not handle this, depending on whether `sanityFetch` uses the native `fetch` API with identical cache keys.

The `sanityFetch` wrapper uses `client.fetch()` from the Sanity client, which wraps `fetch` but constructs its own URL. Whether Next.js deduplicates these calls depends on the Sanity client's internal fetch implementation. This is undocumented and fragile to rely on.

### Why it matters

- On cold starts (ISR revalidation, first build), each duplicate fetch adds ~100-300ms of latency
- The footer fetches `SITE_SETTINGS_QUERY` on every page, meaning every page navigation triggers at least one siteSettings fetch even if the page component also fetches it
- If Sanity changes their client internals, deduplication could silently break

### Recommended fix

Create a `src/sanity/lib/loaders.ts` module with React `cache()` wrappers:

```ts
import { cache } from "react"

export const getCruiseBySlug = cache(
  async (slug: string, locale: string) =>
    sanityFetch<SanityCruiseFull>({ query: CRUISE_BY_SLUG_QUERY, params: { slug, language: locale }, tags: ["cruise"] })
)

export const getSiteSettings = cache(
  async (locale: string) =>
    sanityFetch<SanitySiteSettings | null>({ query: SITE_SETTINGS_QUERY, params: { language: locale }, tags: ["siteSettings"] })
)
```

Both `generateMetadata` and the page function call `getCruiseBySlug(slug, locale)` -- React guarantees a single execution per request. The footer calls `getSiteSettings(locale)` and so does the page -- deduplicated.

---

## ARCH-07: Hardcoded configuration that should be data-driven

**Severity:** MEDIUM -- friction on every config change
**Phase:** 1

### What the issue is

Several configuration values are hardcoded in component code rather than centralized:

**7a. `BASE_URL` is defined in 3 places:**
- `src/lib/i18n-metadata.ts` line 3: `const BASE_URL = "https://getgotravel.com.vn"`
- `src/lib/structured-data.ts` line 3: `const BASE_URL = "https://getgotravel.com.vn"`
- `src/app/sitemap.ts` line 6: `const BASE_URL = "https://getgotravel.com.vn"`

Plus the domain is hardcoded literally (not even as a constant) in the `canonical` URL construction in all 9 page `generateMetadata` functions.

**7b. Navigation links are defined in 3 places:**
- `src/components/layout/header.tsx` lines 32-40
- `src/components/layout/mobile-nav.tsx` lines 27-35
- `src/components/layout/footer.tsx` lines 60-79 (partially different set)

**7c. `LANGUAGES` array is defined in 2 places:**
- `src/i18n/config.ts` line 1: `locales = ["en", "vi", "zh", "ko", "ja"]`
- `sanity.config.ts` line 10: `LANGUAGES = [{ id: "en", title: "..." }, ...]`

The Sanity config version includes display titles; the i18n config does not. They are maintained independently.

**7d. `revalidate = 60` is repeated in every page file:**
9 separate `export const revalidate = 60` declarations. Changing the revalidation interval requires editing all 9 files.

**7e. Contact details are hardcoded in 3 places:**
- `src/lib/structured-data.ts` (organization JSON-LD)
- `src/app/[locale]/(site)/contact/page.tsx` (fallback contact info)
- `src/components/layout/footer.tsx` (fallback contact info)

The email differs: `info@getgotravel.com` in structured-data vs `info.getgotravel@gmail.com` in the contact page and footer. This is likely a bug -- which email is correct?

### Why it matters

- Domain change (staging, domain migration) requires touching 12+ files
- Adding a nav link requires touching 2-3 files
- Adding a locale requires touching 2 files
- Changing revalidation requires touching 9 files
- Contact info is already inconsistent (different emails)

### Recommended fix

1. **`src/lib/constants.ts`** should be the single source for all site-wide config:
```ts
export const BASE_URL = "https://getgotravel.com.vn"
export const SITE_NAME = "GetGo Travel"
export const DEFAULT_REVALIDATE = 60
export const TOURS_PAGE_SIZE = 24
export const CONTACT = {
  email: "info.getgotravel@gmail.com",
  phone: "+84 862 522 029",
  address: "17D Hang Da, Hoan Kiem, Hanoi, Vietnam",
}
```

2. **`src/lib/nav.ts`** should define the nav link structure:
```ts
export const NAV_LINKS = [
  { href: "/", labelKey: "home" },
  { href: "/cruises", labelKey: "cruises" },
  // ...
] as const
```

3. **`getCanonicalUrl(locale, path)`** should be added to `i18n-metadata.ts` (it already has `getAlternateLanguages` which does the same URL construction).

4. **`LANGUAGES`** in `sanity.config.ts` should import from `i18n/config.ts` and add display titles locally.

---

## ARCH-08: The Sanity schema-query-type pipeline has no automated coherence check

**Severity:** HIGH -- creates silent runtime bugs
**Phase:** 0

### What the issue is

The data pipeline from Sanity to UI has four manual steps with no automated verification:

```
Sanity Schema (defines fields)
  -> GROQ Query (projects fields)
    -> TypeScript Type (declares shape)
      -> Component (consumes shape)
```

Each step is maintained independently. The existing DATA-LAYER audit found that types have already drifted from queries (ISSUE-11, ISSUE-12). But the deeper architectural issue is that there is no mechanism to prevent this drift:

- Adding a field to a Sanity schema does not require updating the query
- Adding a field to a query does not require updating the TypeScript type
- The TypeScript type does not distinguish between list-view and detail-view projections
- The `urlFor(source: any)` function bypasses type safety entirely

The `"field" in cruise` runtime checks scattered through page components (e.g., `"mainImage" in cruise`, `"lqip" in cruise`, `"guests" in cruise`) are symptoms of this architectural gap -- the developer knows the type does not accurately represent the runtime shape and uses duck-typing guards instead.

### Why it matters

- Every new field or query change is a potential silent bug
- New developers will trust the TypeScript types and be surprised when fields are undefined
- The `"field" in obj"` pattern undermines the value of TypeScript entirely
- When Packages are added, this problem multiplies

### Recommended fix

**Option A (preferred): Sanity Typegen**
```bash
npx sanity typegen generate
```
This generates TypeScript types directly from GROQ queries, making the query and type always in sync. It requires query strings to be statically analyzable (which the cruise queries are, but the paginated tour queries using function-generated strings are not -- those would need to be converted to parameterized GROQ first, as noted in DATA-LAYER ISSUE-08).

**Option B (simpler): Manual but disciplined**
1. Split types into per-query shapes (`CruiseCard` vs `CruiseFull`)
2. Remove all `"field" in obj` guards -- if the type says a field exists, it should exist
3. Add `lqip` fields to all types that have them in queries
4. Add a comment block at the top of `types.ts` listing which query populates which type
5. Add a build-time smoke test that fetches one document per type and validates the shape matches the declared type (using Zod or a similar runtime validator)

---

## ARCH-09: `sitemap.ts` is missing tour slugs

**Severity:** MEDIUM -- SEO gap
**Phase:** 1

### What the issue is

The sitemap generator (`src/app/sitemap.ts`) fetches cruise slugs and blog slugs to generate detail page URLs, but does not fetch tour slugs. Tour detail pages (`/tours/[slug]`) are statically generated (they have `generateStaticParams`) but are not included in the XML sitemap. This means search engines may not discover tour detail pages through the sitemap, relying instead on internal links.

Additionally, the `/explore` page is missing from the `staticPages` array.

### Why it matters

- Tour detail pages have lower SEO discoverability
- Google Search Console may report sitemap coverage gaps
- As tours scale to 50+, the missing sitemap entries become more impactful

### Recommended fix

Add `TOUR_SLUGS_QUERY` to the sitemap fetch and add `/explore` to static pages:

```ts
import { TOUR_SLUGS_QUERY } from "@/sanity/lib/queries"

// In the sitemap function:
const tourSlugs = (await sanityFetch<{ slug: string }[]>({
  query: TOUR_SLUGS_QUERY,
  revalidate: 3600,
  tags: ["tour"],
})) ?? []

// Add tour detail pages
for (const { slug } of tourSlugs) {
  entries.push({ url: localizedUrl(`/tours/${slug}`, defaultLocale), ... })
}
```

---

## ARCH-10: `tours/actions.ts` creates a tight coupling between component and page layers

**Severity:** MEDIUM -- architectural boundary violation
**Phase:** 2

### What the issue is

`src/app/[locale]/(site)/tours/actions.ts` is a Server Action that the `TourGrid` client component imports and calls directly:

```ts
// tour-grid.tsx (client component)
import { fetchTours } from "@/app/[locale]/(site)/tours/actions"
```

This creates a dependency from `src/components/tour/` back to `src/app/[locale]/(site)/tours/`. The component layer should not import from the page layer -- the dependency should flow the other way (pages import components, not vice versa).

This also means `TourGrid` is tightly coupled to the tours page's specific data fetching logic. If tours appear on another page (e.g., a future "search results" page or a "recommended tours" section), the component still imports from the tours page directory.

Additionally, the Server Action performs Sanity-to-card transformation (the same `urlFor().width(800).height(500)...` pattern) that belongs in the data mapper layer, not in a route-specific action.

### Why it matters

- Circular dependency risk: page -> component -> page
- The action cannot be reused by other pages that display tours
- The data transformation logic in the action duplicates logic that should be in a shared mapper

### Recommended fix

Move `fetchTours` to `src/lib/loaders.ts` (alongside the `cache()` wrappers from ARCH-06) or to `src/sanity/lib/loaders.ts`. The Server Action in the page directory should be a thin wrapper that calls the shared loader.

---

## ARCH-11: `generateMetadata` has no shared template -- identical boilerplate in 9 pages

**Severity:** LOW -- maintenance friction
**Phase:** 2

### What the issue is

Every page's `generateMetadata` function repeats the same structure:
1. Await params, set locale
2. Get translations
3. Build canonical URL (copy-pasted pattern)
4. Return `{ title, description, alternates, openGraph, twitter }`

The `openGraph` object is ~15 lines of boilerplate that is identical in structure across all 9 pages, differing only in `title`, `description`, `url`, `images`, and `type`.

### Why it matters

- Adding a new metadata field (e.g., `robots`, `verification`) requires editing 9 files
- The OG image URL inconsistency (relative vs absolute) exists because there is no shared builder
- When Packages are added, another copy of the boilerplate is needed

### Recommended fix

Create `src/lib/metadata.ts`:
```ts
export function buildPageMetadata({
  locale, path, title, description, ogImage, type = "website"
}: PageMetadataInput): Metadata {
  const canonical = getCanonicalUrl(locale, path)
  return {
    title,
    description,
    alternates: { languages: getAlternateLanguages(path), canonical },
    openGraph: {
      title, description, url: canonical, siteName: SITE_NAME,
      locale, type,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description },
  }
}
```

Pages then reduce to:
```ts
return buildPageMetadata({
  locale, path: "/cruises", title: t("cruisesTitle"),
  description: t("cruisesDescription"),
  ogImage: `${BASE_URL}/images/og-cruises.jpg`,
})
```

---

## Summary Table

| ID | Issue | Severity | Phase | Core problem |
|----|-------|----------|-------|-------------|
| ARCH-01 | No Product abstraction | HIGH | 0 | Copy-paste polymorphism blocks Packages |
| ARCH-02 | Implicit data contracts | HIGH | 0 | Types drift from queries with no enforcement |
| ARCH-03 | Ad-hoc fallback system | MEDIUM | 1 | 745 lines of inconsistent, untranslatable fallback data |
| ARCH-04 | Monolithic page components | MEDIUM | 1 | 780-line files mixing fetch, transform, render |
| ARCH-05 | Region data in 4 sources | MEDIUM | 1 | Region changes require touching 4 files |
| ARCH-06 | No request-scoped caching | MEDIUM | 1 | Duplicate sanityFetch calls per request |
| ARCH-07 | Hardcoded configuration | MEDIUM | 1 | BASE_URL in 3 files, nav links in 3 files, etc. |
| ARCH-08 | No schema-query-type coherence | HIGH | 0 | Manual pipeline with no automated verification |
| ARCH-09 | Sitemap missing tours | MEDIUM | 1 | Tour detail pages not in XML sitemap |
| ARCH-10 | Component imports from page layer | MEDIUM | 2 | Architectural boundary violation |
| ARCH-11 | No shared metadata template | LOW | 2 | Identical generateMetadata boilerplate in 9 files |

---

## Recommended Execution Order

### Phase 0 -- Foundation (before any new feature work)

1. **ARCH-07** (hardcoded config) -- quick wins, reduces future diff noise. Extract `BASE_URL`, `SITE_NAME`, `getCanonicalUrl()`, revalidation constant, contact details.
2. **ARCH-02** (data contracts) -- split types into per-query shapes, add `lqip` fields, create loader functions with `cache()`.
3. **ARCH-08** (schema-query-type coherence) -- evaluate Sanity typegen; if not viable, add the per-query type split and "which query populates which type" documentation.

### Phase 1 -- Pre-Packages prep

4. **ARCH-01** (Product abstraction) -- define `BaseProduct`, create shared mapper, extract filter bar shell.
5. **ARCH-03** (fallback strategy) -- move all fallback data to `src/data/fallbacks/`, decide on site-wide policy.
6. **ARCH-04** (decompose pages) -- extract homepage sections and cruise detail sub-components.
7. **ARCH-05** (region single source of truth) -- derive all region/province data from `regions.ts`.
8. **ARCH-06** (request caching) -- wrap all Sanity fetches in `cache()` loaders.
9. **ARCH-09** (sitemap tours) -- add tour slugs to sitemap.

### Phase 2 -- Polish

10. **ARCH-10** (move actions.ts) -- relocate to shared loader layer.
11. **ARCH-11** (metadata template) -- extract `buildPageMetadata()`.
