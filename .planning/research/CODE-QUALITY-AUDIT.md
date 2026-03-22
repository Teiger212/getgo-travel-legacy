# Code Quality Audit — Page Files

**Date:** 2026-03-22
**Scope:** All page components under `src/app/[locale]/(site)/` plus `tours/actions.ts`
**Purpose:** Identify code quality issues — not lint errors, but Next.js best practices, separation of concerns, and maintainability.

---

## Summary Table

| Category | Count | Severity |
|---|---|---|
| Inline helpers that should be extracted | 3 | MEDIUM–HIGH |
| Large pages that should be decomposed | 3 | MEDIUM |
| Duplicated code across pages | 5 patterns | MEDIUM–HIGH |
| Server/client boundary issues | 2 | MEDIUM |
| Data fetching inconsistencies | 4 | MEDIUM–HIGH |
| Hardcoded strings | 4 | MEDIUM |
| generateMetadata inconsistencies | 3 | MEDIUM |
| Import pattern violations | 0 | — |

No `next/link` violations found. All pages correctly use `@/i18n/navigation`.

---

## 1. Inline Helper Functions That Should Be Extracted

### 1a. `buildContactInfo()` defined inside `contact/page.tsx`

**File:** `src/app/[locale]/(site)/contact/page.tsx`, lines 91–124
**Problem:** `buildContactInfo` is a module-level function declared inside the page file but is not a component and has no reason to live here. It is a pure data-transformation utility that takes `SanitySiteSettings` and a translator function and returns a structured array. It is also tightly coupled to `fallbackContactInfo` (lines 64–89) which is also defined in the same file.
**Fix:** Extract both `fallbackContactInfo` and `buildContactInfo` to `src/lib/contact-info.ts`. The page then imports the helper cleanly.
**Severity:** MEDIUM — not a bug, but pollutes the page with utility logic that will be harder to test or reuse.

---

### 1b. IIFE gallery-building block inside `cruises/[slug]/page.tsx`

**File:** `src/app/[locale]/(site)/cruises/[slug]/page.tsx`, lines 546–597
**Problem:** An IIFE (`{(() => { ... })()}`) is used inside JSX to build the `galleryImages` array and decide between `<ImageGallery>` and a placeholder grid. This is a code smell: IIFEs in JSX make the render tree harder to read, cannot be tested in isolation, and suggest logic that belongs outside of JSX.
**Fix:** Extract the image-building logic to a named helper or a small server component like `<CruiseGallery cruise={cruise} />`. The logic already knows how to handle both `mainImage` and `gallery` array — it would be a natural, self-contained component.
**Severity:** MEDIUM — readability and testability issue. Future editors must understand the IIFE pattern to safely modify it.

---

### 1c. Inline `cruiseCards` transform in `cruises/page.tsx`

**File:** `src/app/[locale]/(site)/cruises/page.tsx`, lines 148–165
**Problem:** The `.map()` that transforms `SanityCruise[]` into `CruiseCard[]` objects is inlined inside the page component function. A nearly identical transform also appears in `explore/page.tsx` (lines 76–90 for cruises and 92–106 for tours). This is duplicated transformation logic.
**Fix:** Extract a `toProductCard(cruise: SanityCruise): ProductCardData` utility (or similar) to `src/lib/mappers.ts` or co-locate with the shared `ProductCard` component. See also Issue 3b below.
**Severity:** MEDIUM — duplication + logic in wrong layer.

---

## 2. Large Pages That Should Be Decomposed

### 2a. `page.tsx` (Homepage) — 439 lines, 6 distinct sections

**File:** `src/app/[locale]/(site)/page.tsx`
**Problem:** The homepage has 6 distinct rendered sections (Hero, Featured Cruises, Why Choose Us, Testimonials, Stats, CTA), plus fallback data constants for all of them (lines 75–172), plus the data-fetching + merging logic. At 439 lines it is approaching the threshold where a new developer cannot get a mental model of the page without reading the whole file.
**Fix:** Extract each section to a dedicated server component:
- `<HeroSection settings={siteSettings} t={t} />` — `src/components/home/hero-section.tsx`
- `<FeaturedCruisesSection cruises={featuredCruises} t={t} tc={tc} />` — `src/components/home/featured-cruises-section.tsx`
- `<WhyChooseUsSection usps={usps} t={t} />` — `src/components/home/why-choose-us-section.tsx`
- `<TestimonialsSection testimonials={testimonials} t={t} />` — `src/components/home/testimonials-section.tsx`
- `<StatsSection stats={stats} />` — `src/components/home/stats-section.tsx`

The page itself would become ~60 lines: just data fetching and section composition.
**Severity:** MEDIUM — not a bug, but the homepage will grow over time and is already at the boundary.

---

### 2b. `cruises/[slug]/page.tsx` — 780 lines, 4 distinct page sections

**File:** `src/app/[locale]/(site)/cruises/[slug]/page.tsx`
**Problem:** At 780 lines this is the largest page file. It contains: a large `fallbackCruises` object (lines 58–422 — over half the file), rendering for Gallery, Cruise Header + Description, Itinerary, Cabin Types tabs, and a Booking Sidebar. Each section is complex enough to warrant its own component.
**Fix:**
- Move `fallbackCruises` to `src/data/fallback-cruises.ts` — it is content, not code
- Extract `<CruiseItinerary itinerary={itinerary} t={t} />` — `src/components/cruise/cruise-itinerary.tsx`
- Extract `<CruiseCabinTabs cabinTypes={cabinTypes} t={t} tc={tc} />` — `src/components/cruise/cruise-cabin-tabs.tsx`
- Extract `<CruiseBookingSidebar cruise={cruise} bookingFeatures={bookingFeatures} t={t} tc={tc} />` — `src/components/cruise/cruise-booking-sidebar.tsx`

**Severity:** HIGH — at 780 lines, the fallback data alone (365 lines of content) makes the actual page logic nearly unreadable. Any edit requires navigating past a wall of JSON-like constants.

---

### 2c. `blog/[slug]/page.tsx` — hardcoded fallback article body

**File:** `src/app/[locale]/(site)/blog/[slug]/page.tsx`, lines 212–302
**Problem:** When no Sanity content is available, the page renders 90 lines of hardcoded article body text inline in the JSX (the "First Time in Ha Long Bay" article content). This blends content with code and is untranslatable.
**Fix:** Move the fallback article content to a dedicated component `<FallbackBlogPost />` in `src/components/blog/fallback-blog-post.tsx`, or better yet move it to a translation key so it can be localized.
**Severity:** MEDIUM — the fallback is functional but the content is in English only, impossible to translate, and pollutes the page component with static prose.

---

## 3. Duplicated Code Across Pages

### 3a. `generateMetadata` canonical URL construction — copy-pasted in all 9 pages

**Files:** All page files
**Problem:** Every `generateMetadata` function contains the same canonical URL construction pattern:
```ts
const canonical =
  locale === "en"
    ? `https://getgotravel.com.vn${path}`
    : `https://getgotravel.com.vn/${locale}${path}`
```
This is copy-pasted verbatim in 9 files. The `BASE_URL` is already defined in `src/lib/i18n-metadata.ts` but not re-exported, so each page hard-codes the full domain string.
**Fix:** Add a `getCanonicalUrl(locale: string, path: string): string` function to `src/lib/i18n-metadata.ts`. One implementation, referenced everywhere. If the domain ever changes, there is one place to update.
**Severity:** HIGH — the domain string `https://getgotravel.com.vn` appears 18+ times across page files. A domain rename or staging-environment override requires touching every page.

---

### 3b. Sanity-to-card data transformation duplicated in `cruises/page.tsx` and `explore/page.tsx`

**Files:**
- `src/app/[locale]/(site)/cruises/page.tsx`, lines 148–165
- `src/app/[locale]/(site)/explore/page.tsx`, lines 76–90 (cruises) and 92–106 (tours)

**Problem:** The pattern of mapping a `SanityCruise` to a flat card object (extracting `name`, `slug`, `imageUrl` via `urlFor`, `lqip`, `duration`, `price`, `rating`, etc.) is repeated. The `explore/page.tsx` version is a slightly different shape (`ProductCardData`) from the `cruises/page.tsx` version — but they overlap significantly.
**Fix:** Create mapper functions in `src/lib/mappers.ts`:
- `cruiseToProductCard(cruise: SanityCruise): ProductCardData`
- `tourToProductCard(tour: SanityTour): ProductCardData`

Also used indirectly in `tours/actions.ts` (a similar mapping to `TourCardData`). Consolidating these means the `urlFor().width(800).height(500)...` chain lives in one place.
**Severity:** MEDIUM — when image dimensions or URL parameters change, they must be updated in multiple places.

---

### 3c. `openGraph.siteName: "GetGo Travel"` hardcoded in all `generateMetadata` functions

**Files:** All page files
**Problem:** Every `generateMetadata` returns `siteName: "GetGo Travel"` hardcoded as a string. This is not a translation key, not a constant — it's raw string duplication across 9 files.
**Fix:** Define `SITE_NAME = "GetGo Travel"` in `src/lib/constants.ts` and import it in all metadata functions. The constant already exists for `TOURS_PAGE_SIZE`, so this is a natural addition.
**Severity:** LOW — cosmetic, but establishes a single source of truth for the brand name.

---

### 3d. Fallback data object for stats duplicated between `page.tsx` and `about/page.tsx`

**Files:**
- `src/app/[locale]/(site)/page.tsx`, lines 159–164 (`fallbackStats`)
- `src/app/[locale]/(site)/about/page.tsx`, lines 117–122 (`fallbackStats`)

**Problem:** Two separate `fallbackStats` arrays with different content (`"15,000+ Happy Travelers"` on the homepage vs. `"500+ Happy Travelers"` on about). This is not a bug (different numbers were intentionally chosen) but the variable names and shapes are identical, suggesting intent to share data that has since diverged. The discrepancy (`15,000+` vs `500+`) is also a potential content bug.
**Fix:** Decide if these should be the same data (fetch once from `SiteSettings`) or intentionally different. If different, rename them clearly (`fallbackHomeStats` / `fallbackAboutStats`) to signal the distinction. If they should be the same, deduplicate.
**Severity:** MEDIUM — the numbers diverge silently. A content editor updating fallbacks in one place won't know to update the other.

---

### 3e. `generateStaticParams` slug-fetching pattern differs between `cruises/[slug]` and `tours/[slug]`

**Files:**
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx`, lines 428–437
- `src/app/[locale]/(site)/tours/[slug]/page.tsx`, lines 28–37

**Problem:** The two `generateStaticParams` implementations have subtle inconsistencies:
- Cruises: uses `routing.locales` (from `@/i18n/routing`), has a fallback to `Object.keys(fallbackCruises)` if Sanity returns nothing
- Tours: uses `locales` (from `@/i18n/config`), deduplicates with `[...new Set()]`, no fallback if Sanity returns nothing

These import from two different sources for the same `locales` list (`@/i18n/routing` vs `@/i18n/config`). The deduplication step in tours (`new Set`) suggests the query may return duplicate slugs — worth investigating.
**Fix:** Standardize to one import source for `locales` (`routing.locales` is the canonical source per CLAUDE.md). Decide whether fallbacks are needed for tours slugs. Create a shared `generateLocalizedStaticParams(slugs: string[])` utility in `src/lib/static-params.ts`.
**Severity:** MEDIUM — inconsistency between routing imports creates confusion. Missing fallback in tours means a build with no Sanity connection generates zero tour detail pages.

---

## 4. Server/Client Boundary Issues

### 4a. Contact form is a static HTML `<form>` with no action — no submission logic exists

**File:** `src/app/[locale]/(site)/contact/page.tsx`, lines 195–237
**Problem:** The contact form renders `<Input>`, `<Textarea>`, and a `<Button type="submit">` as pure HTML elements inside a server component, with no `action=`, no Server Action, and no client-side handler. The form will silently do nothing when submitted. This is the most common mistake when mixing server components with interactive forms in App Router.
**Fix:** Either:
1. Create a `ContactForm` client component (`"use client"`) with proper state and a Server Action for form submission, or
2. Add a `<form action="/api/contact">` route handler

The current code creates an accessibility and UX trust problem: users who fill out the contact form and click "Send Message" receive zero feedback.
**Severity:** HIGH — this is a functional bug. The form does not work.

---

### 4b. `explore/page.tsx` uses raw `<Link>` for CTA buttons instead of `<Button asChild>`

**File:** `src/app/[locale]/(site)/explore/page.tsx`, lines 200–211
**Problem:** The CTA section renders clickable links styled with inline Tailwind classes (`className="inline-flex h-12 items-center rounded-lg bg-teal-700..."`) rather than using the `<Button asChild>` pattern established everywhere else in the codebase. This is not technically wrong but creates visual inconsistency and bypasses the design system.
**Fix:** Replace with `<Button size="lg" asChild><Link href="/cruises">...</Link></Button>` matching the pattern used in `page.tsx`, `about/page.tsx`, `blog/[slug]/page.tsx`.
**Severity:** LOW — inconsistent design system usage. The teal-700 color is also inline instead of using the `primary` token.

---

## 5. Data Fetching Pattern Issues

### 5a. `generateMetadata` in `cruises/[slug]/page.tsx` fetches Sanity data that the page function also fetches

**File:** `src/app/[locale]/(site)/cruises/[slug]/page.tsx`, lines 447–451 and 510–514
**Problem:** Both `generateMetadata` (lines 447–451) and the page function (lines 510–514) issue `sanityFetch({ query: CRUISE_BY_SLUG_QUERY, ... })` with identical parameters. Next.js will deduplicate these via `fetch` deduplication, but only if using the native fetch API. Because `sanityFetch` uses the Sanity client (which wraps fetch with its own caching layer), it is unclear whether deduplication is active. The same pattern appears in `tours/[slug]/page.tsx` (lines 46–50 vs 102–106) and `blog/[slug]/page.tsx` (lines 42–46 vs 105–109).
**Fix:** Verify whether `sanityFetch` results are deduplicated per request. If not, consider caching the result at the route level using React's `cache()` wrapper from `react`. This is a standard pattern in Next.js App Router:
```ts
import { cache } from "react"
export const getCruiseBySlug = cache(async (slug: string, locale: string) =>
  sanityFetch({ query: CRUISE_BY_SLUG_QUERY, params: { slug, language: locale }, tags: ["cruise"] })
)
```
**Severity:** MEDIUM — potential double data fetching per page render, adding latency on non-cached cold starts.

---

### 5b. Inconsistent fallback strategy between pages

**Files:** Multiple
**Problem:** Pages handle missing CMS data inconsistently:
- `cruises/page.tsx`: falls back to hardcoded cruise list (always shows something)
- `tours/[slug]/page.tsx`: calls `notFound()` immediately if Sanity returns null (no fallback)
- `cruises/[slug]/page.tsx`: falls back to `fallbackCruises[slug]`, then `notFound()` if neither exists
- `blog/[slug]/page.tsx`: falls back to hardcoded article content (never 404s for a missing post)
- `tours/page.tsx`: no fallback — if Sanity returns empty, page renders an empty grid

This creates unpredictable user experiences across the site: some pages 404, some show stale hardcoded content, some show nothing.
**Fix:** Decide on a site-wide strategy: either always have fallback content (good for pre-launch) or always 404 when Sanity returns nothing (correct for production). Document the chosen strategy in CLAUDE.md under Conventions.
**Severity:** MEDIUM — inconsistency makes the fallback behavior unpredictable. The blog detail page in particular never 404s, which means a broken slug renders stale fallback content instead of a proper not-found page.

---

### 5c. `explore/page.tsx` uses `TOURS_QUERY` not `FEATURED_TOURS_QUERY`

**File:** `src/app/[locale]/(site)/explore/page.tsx`, line 14 and 69–73
**Problem:** The explore page fetches tours via `TOURS_QUERY` (which presumably returns all tours) and then slices to 3 with `.slice(0, 3)` on line 92. The cruises section uses `FEATURED_CRUISES_QUERY` (correct — specifically fetches featured/flagged items). For tours, fetching all tours just to display 3 is inefficient and fragile (relies on array order rather than a `featured` flag).
**Fix:** Either add a `FEATURED_TOURS_QUERY` that filters by `featured: true` in Sanity, or add a `limit` parameter to `TOURS_QUERY`. Remove the `.slice(0, 3)` in the page component.
**Severity:** MEDIUM — over-fetching at scale. If there are 200 tours, fetching all 200 to display 3 wastes bandwidth and increases payload size.

---

### 5d. `blog/page.tsx` uses inline `useSanity` flag instead of unified fallback

**File:** `src/app/[locale]/(site)/blog/page.tsx`, lines 110–231
**Problem:** The page defines `const useSanity = sanityPosts?.length > 0` and then uses a ternary to render entirely different JSX trees for Sanity vs. fallback posts. The two branches share ~80% of their markup (Card, CardHeader, CardTitle, CardFooter with Link and ArrowRight) but cannot share a component because they access different field names (`post.featuredImage` vs no image, `post.publishedAt` vs `post.date`, `post._id` vs `post.slug` as key).
**Fix:** Create a unified `BlogCard` component that accepts a normalized `BlogCardData` interface. The page transforms both Sanity posts and fallback posts into this interface before rendering, and passes them all to a single `<BlogCard>` component. This collapses 120 lines of duplicated JSX into ~20 lines of transform + ~40 lines of component.
**Severity:** MEDIUM — the duplicated JSX trees will drift over time. Any styling change to the blog card must be made in two places.

---

## 6. Hardcoded Strings That Should Be in Translation Files

### 6a. Fallback author name and bio in `blog/[slug]/page.tsx`

**File:** `src/app/[locale]/(site)/blog/[slug]/page.tsx`, lines 114–117
**Problem:**
```ts
const authorName = post?.author?.name || "Linh Nguyen"
const authorBio =
  post?.author?.bio ||
  "Founder & Lead Travel Specialist at GetGo Travel. Born in Quang Ninh province and still happiest on the water."
```
These are hardcoded English strings used as fallback author attribution. If the site serves non-English visitors (which it does — 5 locales), these strings appear in English when Sanity data is missing.
**Fix:** Move to translation file under `blogDetail.fallbackAuthorName` and `blogDetail.fallbackAuthorBio`.
**Severity:** MEDIUM — i18n violation. Fallback content should be translatable.

---

### 6b. `"Day {day.dayNumber}"` hardcoded in `tours/[slug]/page.tsx`

**File:** `src/app/[locale]/(site)/tours/[slug]/page.tsx`, line 229
**Problem:**
```tsx
<Badge variant="outline" className="shrink-0">
  Day {day.dayNumber}
</Badge>
```
The word "Day" is hardcoded in English. In Vietnamese, Japanese, Korean, or Chinese, "Day 1" is expressed differently. This label appears in the itinerary accordion for every tour.
**Fix:** Use `t("day", { number: day.dayNumber })` with a translation key in the `tours` namespace.
**Severity:** MEDIUM — visible i18n bug for non-English locales.

---

### 6c. Fallback blog article body text in `blog/[slug]/page.tsx`

**File:** `src/app/[locale]/(site)/blog/[slug]/page.tsx`, lines 213–301
**Problem:** 90 lines of English prose (the "First Time in Ha Long Bay" article body) are rendered when no Sanity content is available. This content is entirely untranslatable — it cannot be localized without moving it to translation files or a separate content source.
**Fix:** Either remove the hardcoded fallback body (show nothing when no Sanity content exists, and ensure Sanity content is always present before launch), or move the fallback content to translation keys.
**Severity:** MEDIUM — significant English-only content renders for all locales when Sanity is unavailable.

---

### 6d. `generateMetadata` fallback description in `blog/[slug]/page.tsx`

**File:** `src/app/[locale]/(site)/blog/[slug]/page.tsx`, lines 65–68
**Problem:**
```ts
const description =
  post?.seo?.metaDescription ||
  post?.excerpt ||
  "The honest first-timer's guide to Ha Long Bay — choosing the right cruise, what to pack, avoiding scams, and making the most of your time on the water."
```
The final fallback description is English-only. If Google indexes a non-English URL with this description, it is an SEO quality issue.
**Fix:** Use `t("metadata.defaultBlogDescription")` as the final fallback, which can be translated per locale.
**Severity:** LOW — only affects SEO for pages where Sanity data is missing, but worth fixing.

---

## 7. `generateMetadata` / `generateStaticParams` Inconsistencies

### 7a. `blog/[slug]/page.tsx` `generateStaticParams` does not filter by language

**File:** `src/app/[locale]/(site)/blog/[slug]/page.tsx`, lines 23–32
**Problem:**
```ts
const slugs = await sanityFetch<{ slug: string }[]>({
  query: BLOG_SLUGS_QUERY,
  tags: ["blogPost"],
})
```
No `params: { language: "en" }` is passed, unlike `tours/[slug]/page.tsx` which explicitly fetches slugs in English only. If `BLOG_SLUGS_QUERY` returns locale-specific documents (e.g., it returns the same slug 5 times for 5 locales), `routing.locales.flatMap(...)` would cross-product already-locale-scoped slugs, generating incorrect static routes.
**Fix:** Review `BLOG_SLUGS_QUERY` to confirm it returns parent slugs (not locale-specific children). If needed, add `params: { language: "en" }` for consistency with the tours pattern.
**Severity:** MEDIUM — could generate duplicate or malformed static params, leading to 404s on blog detail pages.

---

### 7b. `generateMetadata` in `tours/[slug]/page.tsx` returns early without `twitter` card

**File:** `src/app/[locale]/(site)/tours/[slug]/page.tsx`, lines 60–88
**Problem:** The tour detail `generateMetadata` does not include a `twitter` field, while all other pages include `twitter: { card: "summary_large_image", title, description }`. This is inconsistent and means tour detail pages lack Twitter/X card metadata.
**Fix:** Add `twitter: { card: "summary_large_image", title, description }` to the tour detail metadata return.
**Severity:** LOW — SEO/social sharing gap for tour pages.

---

### 7c. Inconsistent OG image handling in `generateMetadata`

**Files:**
- `cruises/[slug]/page.tsx` line 459–462: falls back to `"/images/og-cruises.jpg"` (relative path)
- `blog/[slug]/page.tsx` line 54–57: falls back to `"/images/og-blog.jpg"` (relative path)
- `cruises/page.tsx` line 44: absolute URL `"https://getgotravel.com.vn/images/og-cruises.jpg"`
- `about/page.tsx` line 52: absolute URL `"https://getgotravel.com.vn/images/og-about.jpg"`

**Problem:** Static OG image fallbacks are inconsistently specified — some are absolute URLs, some are relative paths. Open Graph `images.url` should always be absolute URLs. Relative paths will not be understood by social media crawlers.
**Fix:** Standardize all OG image fallbacks to absolute URLs using the `BASE_URL` constant.
**Severity:** HIGH — relative OG image URLs are broken for social sharing (Facebook, Twitter, LinkedIn scrapers require absolute URLs).

---

## 8. Additional Issues

### 8a. `about/page.tsx` CTA button uses wrong translation key

**File:** `src/app/[locale]/(site)/about/page.tsx`, line 344
**Problem:**
```tsx
<Button size="lg" asChild>
  <Link href="/contact">{t("ctaTitle")}</Link>
</Button>
```
The button label is `t("ctaTitle")` — but this renders the section heading ("Ready to plan your Ha Long Bay trip?" or similar) as the button text, rather than a dedicated CTA button label like "Contact Us" or "Get in Touch". This is likely a copy-paste error — the intent was probably a separate `t("ctaButton")` key.
**Fix:** Add a `ctaButton` translation key to the `about` namespace and use it here.
**Severity:** MEDIUM — renders a long section headline as a button label.

---

### 8b. `cruises/[slug]/page.tsx` uses `fallbackDefault` for missing itinerary/cabins regardless of cruise

**File:** `src/app/[locale]/(site)/cruises/[slug]/page.tsx`, lines 522–526
**Problem:**
```ts
const itinerary = cruise.itinerary?.length ? cruise.itinerary : fallbackDefault.itinerary
const cabinTypes = cruise.cabinTypes?.length ? cruise.cabinTypes : fallbackDefault.cabinTypes
const bookingFeatures = cruise.bookingFeatures?.length
  ? cruise.bookingFeatures
  : fallbackDefault.bookingFeatures
```
`fallbackDefault` is `fallbackCruises["selina-cruise"]`. This means if any cruise is loaded from Sanity but is missing `itinerary` or `cabinTypes` (e.g., a newly created cruise with incomplete data), it will display the Selina Cruise's itinerary — a silent and confusing data error.
**Fix:** Either render a "Coming soon" / empty state, or require these fields in the Sanity schema validation. The fallback should be an empty array `[]` with a placeholder UI, not another cruise's content.
**Severity:** HIGH — if any Sanity cruise is published without complete data, it shows another cruise's itinerary with no warning.

---

### 8c. `tours/actions.ts` arithmetic logic for end index is fragile

**File:** `src/app/[locale]/(site)/tours/actions.ts`, lines 16–17
**Problem:**
```ts
const s = typeof start === "number" && !Number.isNaN(start) ? Math.floor(start) : 0
const e = typeof end === "number" && !Number.isNaN(end) ? Math.floor(end) : s + 23
```
The defensive guards (`typeof ... && !isNaN`) are appropriate for a Server Action that accepts external input. However the magic number `23` (the default end index) duplicates the `TOURS_PAGE_SIZE` constant defined in `src/lib/constants.ts`. If `TOURS_PAGE_SIZE` changes from 24 to a different value, the default in `actions.ts` will silently diverge.
**Fix:**
```ts
import { TOURS_PAGE_SIZE } from "@/lib/constants"
const e = typeof end === "number" && !Number.isNaN(end) ? Math.floor(end) : s + TOURS_PAGE_SIZE - 1
```
**Severity:** LOW — minor constant drift risk.

---

## Priority Order

1. **Fix immediately (functional bugs):**
   - Issue 4a: Contact form has no submission handler — it is broken
   - Issue 7c: Relative OG image URLs are broken for social sharing
   - Issue 8b: Wrong cruise's itinerary shown for Sanity cruises missing data

2. **Fix before scaling content:**
   - Issue 3a: Extract `getCanonicalUrl()` helper — domain hard-coded 18+ times
   - Issue 2b: Move `fallbackCruises` data out of page file (365 lines of content)
   - Issue 5a: Verify/fix double Sanity fetches in detail pages

3. **Fix during next refactor sprint:**
   - Issue 3e: Standardize `generateStaticParams` locale imports and patterns
   - Issue 5b: Decide on a consistent fallback strategy
   - Issue 5c: Replace `TOURS_QUERY` + `.slice(0, 3)` with a proper featured query
   - Issue 6b: Fix "Day X" hardcoded string in tour itinerary
   - Issue 8a: Fix wrong translation key on About CTA button

4. **Nice-to-have cleanup:**
   - Issue 2a: Decompose homepage into section components
   - Issue 3b: Shared mapper functions for Sanity→card transforms
   - Issue 3d: Reconcile diverged stats fallback data
   - Issue 5d: Unified `BlogCard` component to collapse duplicated JSX
   - Issue 6a: Translate fallback author name/bio
   - Issue 7b: Add twitter card to tour detail metadata
