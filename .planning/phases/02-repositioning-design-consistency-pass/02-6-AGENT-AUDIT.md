# Phase 2 Post-Execution: 6-Agent Quality Audit

**Date:** 2026-03-23
**Agents:** UI Designer, UX Architect, Performance Benchmarker, SEO Specialist, Code Reviewer, Brand Guardian

---

## Audit Summary

| Agent | P0/CRITICAL | P1/HIGH | P2/MEDIUM | LOW |
|-------|-------------|---------|-----------|-----|
| UI Designer | 3 | 12 | — | 13 |
| UX Architect | 3 | 8 | 9 | — |
| Performance | 3 HIGH | 3 MEDIUM | 3 LOW | — |
| SEO | 1 CRITICAL + 8 HIGH | 7 MEDIUM | 4 LOW | — |
| Code Reviewer | 1 CRITICAL | 5 HIGH | 6 MEDIUM | 4 LOW |
| Brand Guardian | 3 HIGH | 2 MEDIUM | 2 LOW | — |

---

## CRITICAL / P0

### Code: Wrong `revalidateTag` signature
- `src/app/api/revalidate/route.ts:31` — `revalidateTag(tag, "default")` passes two args; second is silently ignored

### SEO: Blog OG image URL is relative
- `src/app/[locale]/(site)/blog/page.tsx:61` — `/images/og-blog.jpg` not prefixed with `BASE_URL`

### UI: Contact form submits to nowhere
- `src/app/[locale]/(site)/contact/page.tsx:183` — no `action`, no `onSubmit`, no server action

### UI: Footer privacy/terms are dead spans
- `src/components/layout/footer.tsx:153-154` — `<span>` elements styled as links but not clickable

### UI: Explore page shows both map and cards on desktop
- `src/app/[locale]/(site)/explore/page.tsx:108` — `RegionCards` missing `lg:hidden`

---

## HIGH / P1

### Brand
1. **Homepage positions as Ha Long Bay-only** — hero CTAs ignore tours entirely; `findYourCruise` CTA; fallbackUsps says "Our team lives in Ha Long" (contradicts Hanoi)
2. **Blog description scoped to Ha Long Bay** — `blog.pageDescription` only mentions Ha Long Bay
3. **Blog detail CTA Ha Long Bay-specific** — `blogDetail.readyToPlan` says "Ready to Plan Your Ha Long Bay Cruise?" on every blog post

### UX
4. **Cruise/tour detail CTA links to /contact with no context** — no pre-fill of product name
5. **No sticky CTA on mobile detail pages** — 60% mobile traffic, CTA at bottom of long page
6. **No tours on homepage** — tours invisible from home funnel
7. **Homepage hero "Watch Our Story" implies video** — links to /about which has no video
8. **Empty state on cruise filter** — no "Clear filters" button, no guidance
9. **Same empty state issue on tour grid**
10. **ProductCard entire card not clickable** — only the button triggers navigation
11. **Mobile nav has no language switcher**

### Performance
12. **`lazy.tsx` uses `ssr: false`** — animation components render nothing server-side, hurts LCP and causes CLS
13. **`sanityFetch` defaults `revalidate: false`** — no time-based cache fallback; stale content forever if webhook fails
14. **Two logo images with `priority`** — one always hidden, wasting bandwidth

### SEO
15. **Tour detail has no Twitter card** — `tours/[slug]/page.tsx` missing `twitter` in metadata
16. **Explore page has no OG image**
17. **`not-found.tsx` uses static `export const metadata`** + imports `next/link`
18. **Tour detail has no JSON-LD structured data** — cruises have it, tours don't
19. **WebSite SearchAction targets non-functional URL** — `/cruises?q=` doesn't exist
20. **Sitemap only lists English URLs as primary entries** — non-English pages not indexed properly
21. **Blog `generateStaticParams` doesn't cross-product locales** — only generates route for post's own language
22. **Footer privacy/terms are `<span>`** — (duplicate of UI finding)

### Code
23. **Unhandled `request.json()` parse error** — `src/app/api/revalidate/route.ts:25`
24. **Unsafe `lqip as string` cast** — `explore/page.tsx:75` casts potentially undefined to string
25. **`SanityCruise` type missing `lqip` field** — code uses runtime `in` checks as workaround
26. **Contact form non-functional** — (duplicate of UI finding)

---

## MEDIUM / P2

### Brand
27. **Contact form description scoped to cruises** — "help you find the perfect cruise" excludes tours
28. **About page "Local Knowledge" fallback** — says "Our team lives in Ha Long" (contradicts Hanoi)

### UX
29. **About page stats conflict with homepage stats** — 15,000 vs 500 happy travelers
30. **Tour detail: no gallery** — only single hero image vs cruise multi-image gallery
31. **Explore featured products: no empty state** — blank section if Sanity returns nothing
32. **Footer cruise/tour columns are single-item lists** — wasted IA space
33. **Homepage hero alt text hardcoded English** — not locale-aware
34. **Cruise detail: booking icons mapped by array index** — no semantic relationship

### UI
35. **Hero CTA outline button white on dark hero** — `bg-background` on hover breaks transparent aesthetic
36. **Homepage uses inline cards instead of ProductCard** — inconsistent CTA button variants
37. **Cruise/tour detail sticky sidebar offset inconsistent** — `top-20` vs `top-24`
38. **TripAdvisor icon maps to MapPin** — wrong icon in footer
39. **Blog cards no consistent height** — missing `h-full flex flex-col`
40. **Cruise filters sort select extra `ml-6`** — uneven spacing
41. **Tour detail price duplicated** — hero and sidebar both show `text-3xl` price
42. **About page team placeholders** — show literal "photo" text instead of initials
43. **Testimonial cards missing top padding** — `CardContent` has no `pt-*`
44. **No empty state for blog page** — blank grid when Sanity returns 0 posts
45. **Explore CTA section padding inconsistent** — `p-8` vs `py-16` elsewhere

### Performance
46. **Cruise detail fetches same query twice** — `generateMetadata` and page body both call `CRUISE_BY_SLUG_QUERY`
47. **`StaggerGridItem` ignores `prefers-reduced-motion`** — hardcoded animation
48. **`ProductCard` is client component unnecessarily** — only for `useTranslations`

### SEO
49. **Layout missing title template** — bare titles have no "| GetGo Travel" suffix
50. **Tour 404 branch has no `noindex`** — exposes "Tour Not Found" to Google
51. **`TouristTrip` schema missing `location`** — no `TouristDestination` for Ha Long Bay
52. **No FAQ schema on any page** — missed rich result opportunity
53. **Breadcrumb JSON-LD last item URL always = homepage** — wrong canonical in schema
54. **"Watch Our Story" misleading anchor text** — implies video, links to text page
55. **No cross-links between blog posts** — isolated posts pass no link equity
56. **About stats section has no heading** — breaks heading hierarchy
57. **Sitemap uses build time, not Sanity `_updatedAt`** — stale `lastModified`

### Code
58. **Array index used as `key`** — image-gallery, tours/cruises includes/excludes lists
59. **`useSearchParams` outside Suspense boundary** — cruise filters may need wrapping
60. **`buildPageMetadata` calls `setRequestLocale`** — side-effectful utility function
61. **Contact page JSON-LD email differs from displayed email** — `info@getgotravel.com` vs `info.getgotravel@gmail.com`
62. **`not-found.tsx` imports from `next/link`** — convention violation

---

## LOW (not listed individually — see agent output files for details)

- Stats section `aria-labelledby` missing
- Hero text drop-shadow too heavy for editorial aesthetic
- ProductCard image scale hover missing `motion-safe:` prefix
- `fill-current` vs `fill-golden-hour` inconsistency on star icons
- Mobile nav hover state barely perceptible
- About page missing top padding behind fixed header
- Hardcoded fallback date in blog post
- `aggregateRating.ratingCount` hardcoded to "500"
- Unused `Counter` component in animation chunk
- Header scroll handler re-renders every tick
- Sidebar CSS variables defined but unused
- `amber-50/50` raw color on contact page "prefer to chat" card

---

*Full agent transcripts available in task output files.*
*Consume with `/gsd:plan-phase` to create executable fix plans.*
