# Code Quality Audit -- Round 2

Findings that were **not** flagged in the first audit.
Severity: **HIGH** = likely bug or security issue in production, **MEDIUM** = correctness/maintainability concern, **LOW** = cleanup or improvement opportunity.

---

## HIGH Severity

### H-1. CSP blocks YouTube embeds in PortableText

**Files:** `next.config.ts:32-42`, `src/components/portable-text.tsx:79`

The CSP header has `frame-ancestors 'none'` but declares no `frame-src` directive at all. The PortableText component renders `<iframe src="https://www.youtube-nocookie.com/embed/...">`. Because `default-src 'self'` applies as the fallback for `frame-src`, all YouTube embeds are silently blocked by the browser. Any blog post or cruise description with an embedded YouTube video will show a blank rectangle.

**Fix:** Add `frame-src 'self' https://www.youtube-nocookie.com` to the CSP header.

---

### H-2. Contact form has no submit handler -- form data goes nowhere

**File:** `src/app/[locale]/(site)/contact/page.tsx:195`

The `<form>` element has no `action`, no `onSubmit`, and no server action attached. Clicking "Send Message" causes a native HTML form submission (GET to the same URL), which does nothing. Guests filling out the contact form will believe their message was sent -- it was not.

**Fix:** Wire the form to a server action or API route, or at minimum add `e.preventDefault()` and show an informational toast until the backend is ready.

---

### H-3. Blog dates always formatted as English regardless of locale

**Files:** `src/app/[locale]/(site)/blog/page.tsx:164`, `src/app/[locale]/(site)/blog/[slug]/page.tsx:119`

Both files hard-code `toLocaleDateString("en-US", ...)` instead of using the current `locale`. A Vietnamese or Japanese visitor sees "February 28, 2026" instead of a localized date format.

**Fix:** Pass the page's `locale` variable (already available in scope) instead of `"en-US"`.

---

### H-4. `not-found.tsx` uses `next/link` and hard-codes English strings

**File:** `src/app/not-found.tsx:4, 19-31`

This file imports `Link` from `next/link` (violating the project convention to use `@/i18n/navigation`). It also uses `export const metadata` (forbidden per CLAUDE.md) and hard-codes all UI strings in English with no i18n support. Every 404 page -- regardless of visitor locale -- shows "You've Drifted Off Course" in English.

Note: Root-level `not-found.tsx` cannot easily use `next-intl` because it sits outside the `[locale]` segment, so this may require a locale-aware 404 at `src/app/[locale]/(site)/not-found.tsx` instead.

---

### H-5. `error.tsx` hard-codes all strings in English

**File:** `src/app/[locale]/error.tsx:25-36`

The error boundary is inside the `[locale]` segment but never calls `useTranslations`. All text ("Something Went Wrong", "Try Again", etc.) is English-only. This same error boundary serves all five locales.

---

### H-6. Server action `fetchTours` lacks input validation on `locale`/`region`

**File:** `src/app/[locale]/(site)/tours/actions.ts:15-17`

The `locale` parameter is passed directly from the client and injected into GROQ queries without validation. While GROQ is not SQL and Sanity client-side injection risk is minimal, the `region` parameter is also passed directly. A malicious client could invoke the server action with arbitrary `locale` or `region` values. At minimum, validate `locale` against the known locale list and `region` against the known REGIONS constant.

---

### H-7. `BLOG_SLUGS_QUERY` returns all blog posts without language filter, causing duplicate `generateStaticParams`

**File:** `src/sanity/lib/queries.ts:72`

`BLOG_SLUGS_QUERY` is `*[_type == "blogPost"] { "slug": slug.current }`. Since blog posts use per-locale documents (each locale is a separate document), this query returns every document across all languages. When `generateStaticParams` in `blog/[slug]/page.tsx:29-31` cross-products these slugs with all locales, it produces `slugs * locales` params. If the same slug exists in 3 languages, that is 15 params instead of 5 -- and worse, many will 404 because the slug+locale combination does not match.

**Fix:** Add a language filter or deduplicate slugs (like `TOUR_SLUGS_QUERY` does with `[...new Set(...)]`).

---

## MEDIUM Severity

### M-1. `generateStaticParams` for `cruises/[slug]` does not cross-product with locales when Sanity is unconfigured

**File:** `src/app/[locale]/(site)/cruises/[slug]/page.tsx:428-437`

When Sanity is configured, `CRUISE_SLUGS_QUERY` returns slugs and the function correctly creates `locales x slugs` params. But when Sanity is not configured, `Object.keys(fallbackCruises)` only provides slugs -- and `routing.locales.flatMap(...)` does produce the cross-product correctly. However, there is no `language` param in `CRUISE_SLUGS_QUERY` (line 46), so it always returns all cruise slugs regardless of locale. This is fine for parent+child pattern. No bug here, but noting for consistency.

Actually, the real issue: `generateStaticParams` fetches `CRUISE_SLUGS_QUERY` without `params: { language }`, but the query itself does not need a language parameter. This is correct. Removing this item.

---

### M-1 (revised). `SanityCruise.lqip` is missing from the TypeScript type

**File:** `src/sanity/types.ts:10-45`

The `SanityCruise` interface does not declare `lqip?: string`, but the GROQ queries project `"lqip": mainImage.asset->metadata.lqip` onto every cruise result. Code throughout the codebase accesses `cruise.lqip` with `"lqip" in cruise` runtime checks and `as string` casts because the type does not declare the field. This hides type errors and forces unsafe patterns everywhere.

**Fix:** Add `lqip?: string` to `SanityCruise` (and remove the scattered `"lqip" in cruise` checks that work around it).

---

### M-2. `SanityCruise.cabinTypes` type missing `imageLqip` field

**File:** `src/sanity/types.ts:37-42`, `src/sanity/lib/queries.ts:19`

The GROQ query projects `"imageLqip": image.asset->metadata.lqip` onto cabin types, but the `cabinTypes` interface in `SanityCruise` does not declare `imageLqip?: string`. The rendering code at `cruises/[slug]/page.tsx:706-711` accesses it with `"imageLqip" in cabin` checks and `as string` casts.

---

### M-3. `about/page.tsx` passes `blurDataURL` even when `settings.aboutLqip` is undefined

**File:** `src/app/[locale]/(site)/about/page.tsx:202-203`

```tsx
placeholder={settings.aboutLqip ? "blur" : "empty"}
blurDataURL={settings.aboutLqip as string}
```

When `settings.aboutLqip` is falsy, `placeholder` is `"empty"` but `blurDataURL` is still passed as `undefined as string`. Next.js Image may ignore it, but this is fragile and inconsistent with how every other image in the codebase handles the same pattern (using spread syntax to conditionally include the prop).

---

### M-4. `image-gallery.tsx` hardcodes English strings

**File:** `src/components/cruise/image-gallery.tsx:104, 117`

- Line 104: `"+{remainingCount} more"`
- Line 117: `"View all {images.length} photos"`

These strings are visible to users and are not passed through `useTranslations`. They will display in English for all locales.

---

### M-5. `cruise-grid.tsx` hardcodes English "{cabinCount} cabins"

**File:** `src/components/cruise/cruise-grid.tsx:54`

```tsx
<span className="flex items-center gap-1">{cruise.cabinCount} cabins</span>
```

"cabins" is hard-coded in English and not translated.

---

### M-6. `loading.tsx` at site root hardcodes "Loading..." in English

**File:** `src/app/[locale]/(site)/loading.tsx:6`

The loading skeleton displays `"Loading..."` as English text for all locales. Since this is a Server Component that cannot use `useTranslations`, consider either removing the text label or using a locale-aware approach.

---

### M-7. `sitemap.ts` does not include tour detail pages

**File:** `src/app/sitemap.ts:22-83`

The sitemap fetches cruise slugs and blog slugs, but never fetches `TOUR_SLUGS_QUERY`. All `/tours/{slug}` pages are missing from the sitemap, which hurts SEO for what is likely a significant content category.

**Fix:** Add `TOUR_SLUGS_QUERY` fetch and generate tour entries.

---

### M-8. `explore/page.tsx` missing from sitemap

**File:** `src/app/sitemap.ts:37-44`

The static pages list includes `/cruises`, `/tours`, `/blog`, `/about`, `/contact` but not `/explore`. The explore page exists and is linked in navigation.

---

### M-9. Revalidation webhook maps to paths not tags

**File:** `src/app/api/revalidate/route.ts:4-11`

The webhook uses `revalidatePath` to invalidate whole page paths. However, all `sanityFetch` calls use `tags: ["cruise"]` / `tags: ["tour"]` etc. for Next.js cache tagging. The webhook should use `revalidateTag` instead of (or in addition to) `revalidatePath` for more precise, efficient cache invalidation. Currently, updating a single cruise revalidates `/cruises` and `/` entirely.

---

### M-10. `header.tsx` uses `usePathname` from `next/navigation` (not `@/i18n/navigation`)

**File:** `src/components/layout/header.tsx:4`

The header imports `usePathname as useNextPathname` from `next/navigation`. While this is intentional (to get the raw pathname with locale prefix for transparent-header detection), the first audit already flagged this kind of import in other files. The TRANSPARENT_PATHS array at line 20 hard-codes locale-prefixed paths (`/en`, `/vi`, etc.) which is fragile.

The same pattern exists in `mobile-nav.tsx:3`.

A cleaner approach would be to use `usePathname` from `@/i18n/navigation` (which strips the locale) and check for `/` only.

---

### M-11. `new Date().getFullYear()` in Footer server component may cause hydration mismatch

**File:** `src/components/layout/footer.tsx:94`

The Footer is an async server component that computes `new Date().getFullYear()`. During ISR, this value is baked into the cached HTML. If the page is cached on December 31 and served on January 1, the copyright year will be stale until the next revalidation. This is a minor correctness issue but worth noting.

---

### M-12. `SanityTour` type marks `rating` and `reviewCount` as required, but server action defaults them to 0

**File:** `src/sanity/types.ts:97-98`, `src/app/[locale]/(site)/tours/actions.ts:49-50`

`SanityTour` declares `rating: number` and `reviewCount: number` as required. But `actions.ts` defaults them with `tour.rating ?? 0` and `tour.reviewCount ?? 0`, acknowledging they can be undefined at runtime. The type should use optional fields (`rating?: number`) or the nullish coalescing is unnecessary noise.

---

### M-13. `structuredData.ts` email mismatch with actual business email

**File:** `src/lib/structured-data.ts:8`, `src/app/[locale]/(site)/contact/page.tsx:147`

`structured-data.ts` uses `info@getgotravel.com` but the contact page and footer use `info.getgotravel@gmail.com`. Google may flag this Schema.org mismatch.

---

### M-14. Framer Motion loaded for every page via animation components

**Files:** `src/components/animations/fade-in.tsx`, `src/components/animations/stagger-children.tsx`, `src/components/shared/stagger-grid.tsx`

Every page uses `FadeIn` and/or `StaggerChildren`, which import `motion` from `framer-motion`. This is a "use client" boundary that adds the entire framer-motion library (~30-40KB gzipped) to the client bundle of every page. For a content-heavy site where SEO and mobile performance are critical, consider whether CSS animations or the lighter `motion` package (standalone from framer-motion) would suffice.

---

## LOW Severity

### L-1. `counter.tsx` animation leaks `requestAnimationFrame` on unmount

**File:** `src/components/animations/counter.tsx:42-60`

The `useEffect` cleanup clears the `setTimeout`, but if the timeout has already fired and `requestAnimationFrame` is running, there is no cleanup for the animation frame loop. If the component unmounts mid-animation, `requestAnimationFrame(update)` will continue calling `setCount` on an unmounted component. React 19 silences this warning, but it is still a memory leak.

**Fix:** Store the animation frame ID in a ref and cancel it on cleanup.

---

### L-2. `stagger-grid.tsx` has unused variant constants

**File:** `src/components/shared/stagger-grid.tsx:11-23`

`_containerVariants` and `_itemVariants` are declared but never used (the underscore prefix confirms this). Dead code that should be removed.

---

### L-3. `stagger-children.tsx` has unused `_itemVariants`

**File:** `src/components/animations/stagger-children.tsx:56-71`

Same pattern -- `_itemVariants` is computed inside `StaggerChildren` but never referenced. The actual item variants are defined inside `StaggerItem` separately.

---

### L-4. `explore/page.tsx` RegionCards visible on desktop alongside the map

**File:** `src/app/[locale]/(site)/explore/page.tsx:131-134`

The `VietnamMap` is wrapped in `hidden lg:block` (desktop-only), but `RegionCards` at line 132 has `lg:hidden` inside the component itself (`region-cards.tsx:75`). This means on desktop, both the map AND the region cards render (cards hidden via CSS but still in the DOM and hydrated). Consider not rendering `RegionCards` on desktop or vice versa.

Actually looking again: the cards div at line 132 has no `lg:hidden` class -- that class is inside the `RegionCards` component itself. So this works correctly at the CSS level. However, the component still renders and hydrates on desktop unnecessarily.

---

### L-5. `regions.ts` has duplicate `"haiduong"` in Hanoi province IDs

**File:** `src/data/regions.ts:29`

```ts
provinceIds: ["hanoi", "haiduong", "haiphong", "bacninh", "hungyen", "vinhphuc", "haiduong"],
```

`"haiduong"` appears twice. (Already noted in first audit but included here as it was in a "data integrity" list -- confirmed it is still present.)

*Removing since first audit already flagged this.*

---

### L-5 (revised). `TOURS_PAGINATED_FIELDS` duplicates `TOURS_LIST_FIELDS`

**File:** `src/sanity/lib/queries.ts:110-116`

These two constants are character-for-character identical. One should reference the other.

---

### L-6. `cruise-filters.tsx` uses `next/navigation` for `useRouter`/`usePathname`/`useSearchParams`

**File:** `src/components/cruise/cruise-filters.tsx:4`

The first audit already flagged the locale-stripping import pattern. Noting here that `useSearchParams` is correctly from `next/navigation` (next-intl does not wrap it), but `useRouter` and `usePathname` should come from `@/i18n/navigation`. The `router.replace(pathname...)` call constructs the URL manually including the raw pathname, which may lose or double-up the locale prefix.

*Removing since first audit covers this.*

---

### L-6 (revised). `SanityCruise.rating` and `SanityCruise.reviewCount` are optional but used without null checks

**Files:** `src/app/[locale]/(site)/page.tsx:305-306`, `src/app/[locale]/(site)/cruises/[slug]/page.tsx:616`

The type says `rating?: number` and `reviewCount?: number`, but templates render `{cruise.rating} ({cruise.reviewCount})` directly. If either is undefined, this renders "undefined (undefined)" in the UI.

---

### L-7. `/book` route does not exist but is linked from header and mobile-nav

**Files:** `src/components/layout/header.tsx:123`, `src/components/layout/mobile-nav.tsx:82`

Both the desktop "Book Now" CTA and the mobile "Book Now" button link to `/book`, which has no corresponding page. This results in a 404 for the primary CTA.

---

### L-8. Footer links to non-existent pages

**File:** `src/components/layout/footer.tsx:63-79`

Several footer links point to routes that do not exist:
- `/careers`
- `/cruises?category=luxury`, `/cruises?category=budget`, `/cruises?category=family` (query params not implemented)
- `/ha-long-bay-guide`
- `/faq`
- `/travel-tips`
- `/privacy`
- `/terms`

These all result in 404s.

---

### L-9. `JsonLdScript` and `ArticleJsonLd` etc. imported from `next-seo` but never verified installed

A minor note -- the codebase imports from `next-seo` for JSON-LD components. If this package is not installed or is a different version, the build will fail. This is presumably fine but worth verifying during CI.

---

### L-10. Home page has dual `<main>` tags (layout wraps children in `<main>`, page also uses `<main>`)

**Files:** `src/app/[locale]/(site)/layout.tsx:12`, `src/app/[locale]/(site)/page.tsx:205`

The site layout wraps `{children}` in `<main className="pt-16">`. The home page component also renders `<main className="-mt-16">`. This creates nested `<main>` elements, which is invalid HTML and an accessibility concern (screen readers expect one `<main>` landmark per page). The same issue exists for every page that uses `<main>` as its root element (cruises, tours, blog, about, contact, explore).

**Fix:** Remove `<main>` from the layout and keep it in each page component, or vice versa.

---

