# Rendering Strategy Audit — GetGo Travel

**Date**: 2026-03-22
**Scope**: All page routes under `src/app/[locale]/(site)/`
**Current baseline**: Every page exports `revalidate = 60` (ISR with 60-second TTL)

---

## Executive Summary

The site uses a blanket `revalidate = 60` on every page, which is a reasonable starting point but leaves significant performance and cost improvements on the table. The critical insight is that **Sanity already has a revalidation webhook wired at `/api/revalidate`**, but it uses `revalidatePath()` instead of `revalidateTag()`. Combined with the `sanityFetch` wrapper already passing cache `tags` on every query, the site is one small refactor away from **on-demand ISR** — eliminating the 60-second polling entirely while getting instant updates when editors publish.

### Key findings

1. **All pages are CMS-driven editorial content** — none require per-request SSR.
2. **The revalidation webhook exists but is suboptimal** — it calls `revalidatePath()` instead of `revalidateTag()`, missing the tag-based cache the `sanityFetch` wrapper already sets up.
3. **60-second revalidation is too aggressive** for content that changes a few times per week, generating unnecessary origin hits.
4. **No page uses Suspense boundaries or streaming** — the homepage and explore page fetch 3+ parallel queries and could benefit from progressive rendering.
5. **`generateStaticParams` correctly cross-products locales x slugs** on detail pages, which is the right approach for a 5-locale SEO-heavy site.

---

## Recommendation Table

| Page | Current Strategy | Recommended Strategy | Rationale |
|------|-----------------|---------------------|-----------|
| **Homepage** `/` | ISR 60s | **On-demand ISR** (`revalidate = false` + tags) | Fetches featured cruises, testimonials, site settings. Changes only when editors publish. On-demand revalidation via Sanity webhook gives instant updates with zero unnecessary rebuilds. |
| **Cruises listing** `/cruises` | ISR 60s | **On-demand ISR** (`revalidate = false` + tags) | Full cruise catalog from CMS. Changes when cruises are added/edited. Tag `"cruise"` already passed to `sanityFetch`. |
| **Cruise detail** `/cruises/[slug]` | ISR 60s + `generateStaticParams` | **On-demand ISR** (`revalidate = false` + tags) | Individual cruise pages. Already pre-renders all locale x slug combos. Content changes only on editorial publish. |
| **Tours listing** `/tours` | ISR 60s | **On-demand ISR** (`revalidate = false` + tags) | Uses server action for pagination. Initial page load is CMS-driven. |
| **Tour detail** `/tours/[slug]` | ISR 60s + `generateStaticParams` | **On-demand ISR** (`revalidate = false` + tags) | Same pattern as cruise detail. Tag `"tour"` already in use. |
| **Blog listing** `/blog` | ISR 60s | **On-demand ISR** (`revalidate = false` + tags) | Blog posts change infrequently. Tag `"blogPost"` already passed. |
| **Blog detail** `/blog/[slug]` | ISR 60s + `generateStaticParams` | **On-demand ISR** (`revalidate = false` + tags) | Published articles rarely change post-publish. |
| **Explore** `/explore` | ISR 60s | **On-demand ISR** (`revalidate = false` + tags) | Fetches featured cruises + tours. Same CMS-driven pattern. |
| **About** `/about` | ISR 60s | **On-demand ISR** (`revalidate = false` + tags) | Team members and site settings. Changes very rarely. |
| **Contact** `/contact` | ISR 60s | **On-demand ISR** (`revalidate = false` + tags) | Contact info from site settings. Almost never changes. Could even be fully static with fallback values, but on-demand ISR keeps it consistent with the rest. |

---

## Detailed Analysis by Route

### 1. Homepage — `src/app/[locale]/(site)/page.tsx`

**Current**: ISR 60s. Three parallel `sanityFetch` calls (featured cruises, testimonials, site settings), all tagged.

**Data characteristics**: Editorial CMS content. Changes when the team updates featured cruises, adds testimonials, or edits hero copy. Frequency: a few times per month at most.

**Issues**:
- 60-second revalidation means the homepage is rebuilt ~1,440 times/day per locale (7,200/day across 5 locales) for content that changes a few times per month.
- No Suspense boundaries — all three data fetches must complete before any HTML streams to the client.

**Recommendations**:
1. Switch to `revalidate = false` and rely on tag-based on-demand revalidation.
2. Add Suspense boundaries around the testimonials and stats sections (below the fold) so the hero + featured cruises can stream first.

**Streaming opportunity**: The homepage has clear above/below-fold sections. Wrapping testimonials and stats in Suspense would let the hero and featured cruises render immediately while the rest loads.

```tsx
// Potential streaming structure
<Suspense fallback={<TestimonialsSkeleton />}>
  <TestimonialsSection locale={locale} />
</Suspense>
```

### 2. Cruises Listing — `src/app/[locale]/(site)/cruises/page.tsx`

**Current**: ISR 60s. Single `sanityFetch` call tagged `"cruise"`.

**Data characteristics**: Full cruise catalog. Changes when a new cruise is added or an existing one is edited. Frequency: weekly at most.

**Recommendation**: On-demand ISR. The `"cruise"` tag is already passed — just set `revalidate = false` and fix the webhook.

### 3. Cruise Detail — `src/app/[locale]/(site)/cruises/[slug]/page.tsx`

**Current**: ISR 60s + `generateStaticParams` pre-renders all locales x slugs.

**Data characteristics**: Individual cruise content including itinerary, cabin types, gallery. Changes on editorial updates. Has extensive fallback data (400+ lines of hardcoded cruise data).

**Issues**:
- The fallback data is massive (6 complete cruise objects). This was useful during initial development but inflates the source file. Consider moving fallbacks to a separate module.
- `generateStaticParams` correctly cross-products all locales x slugs. With ~6 cruises x 5 locales = 30 pages, pre-rendering all is correct.

**Recommendation**: On-demand ISR. These pages should live indefinitely in the cache until a Sanity webhook invalidates them.

### 4. Tours Listing — `src/app/[locale]/(site)/tours/page.tsx`

**Current**: ISR 60s. Uses a server action (`fetchTours`) for initial data load + client-side pagination.

**Data characteristics**: Initial page data from CMS. Paginated via server action.

**Server action analysis** (see `actions.ts` below): The server action pattern for pagination is appropriate — it avoids exposing a public API endpoint and keeps the Sanity query logic server-side. However, the action itself calls `sanityFetch` with the default `revalidate = 60`, meaning paginated results are also cached for 60 seconds. For paginated content that does not change between requests, this is fine — but the cache tag `"tour"` should trigger revalidation when tours are updated.

**Recommendation**: On-demand ISR for the page. The server action should also use `revalidate = false` with tags so paginated responses are cached until invalidated.

### 5. Tour Detail — `src/app/[locale]/(site)/tours/[slug]/page.tsx`

**Current**: ISR 60s + `generateStaticParams`.

**Data characteristics**: Individual tour content. With ~50+ tours x 5 locales = 250+ pages. All pre-rendered at build time.

**Note on `generateStaticParams`**: The tour page queries only English slugs (`language: "en"`) then cross-products with all locales. This is correct per the project convention (5 docs per slug, one per locale, only research English versions). The cruise page queries without a language filter which may return duplicates — worth verifying.

**Recommendation**: On-demand ISR. With 250+ pages, reducing unnecessary revalidation is even more impactful.

### 6. Blog Listing — `src/app/[locale]/(site)/blog/page.tsx`

**Current**: ISR 60s. Tagged `"blogPost"`.

**Data characteristics**: Blog post index. Changes when a new post is published. Frequency: weekly or less.

**Recommendation**: On-demand ISR.

### 7. Blog Detail — `src/app/[locale]/(site)/blog/[slug]/page.tsx`

**Current**: ISR 60s + `generateStaticParams`. Tagged `"blogPost"`.

**Data characteristics**: Individual blog articles with Portable Text body. Once published, articles change rarely (typo fixes).

**Recommendation**: On-demand ISR. Blog articles are the ideal candidate — publish once, cache forever, invalidate only on edit.

### 8. Explore — `src/app/[locale]/(site)/explore/page.tsx`

**Current**: ISR 60s. Two parallel fetches (featured cruises, tours) tagged appropriately.

**Data characteristics**: Aggregation page showing highlights from cruises and tours. Changes when either catalog is updated.

**Recommendation**: On-demand ISR with both `"cruise"` and `"tour"` tags. The webhook should revalidate this page when either type changes.

### 9. About — `src/app/[locale]/(site)/about/page.tsx`

**Current**: ISR 60s. Two parallel fetches (team members, site settings).

**Data characteristics**: Company info, team bios, values. Changes very rarely — maybe once a quarter when a team member joins.

**Recommendation**: On-demand ISR. This page is the most egregious case of over-revalidation — 1,440 rebuilds/day for content that changes quarterly.

### 10. Contact — `src/app/[locale]/(site)/contact/page.tsx`

**Current**: ISR 60s. Single fetch for site settings.

**Data characteristics**: Contact info (email, phone, address, hours). Almost never changes.

**Note**: The contact form is currently a static HTML form with no `action` — it does not actually submit anywhere. This is a separate issue but worth flagging.

**Recommendation**: On-demand ISR.

---

## Server Action Analysis: `tours/actions.ts`

**Pattern**: `"use server"` action called from `TourGrid` client component for pagination (load more / filter by region).

**Assessment**: This is the correct pattern for this use case. Alternatives considered:

| Approach | Pros | Cons |
|----------|------|------|
| **Server Action (current)** | No public API surface, server-side Sanity queries, automatic code splitting | Cannot be cached at CDN edge, runs on every invocation |
| **API Route** | Can be cached at CDN, shareable endpoint | Exposes API surface, duplicates query logic |
| **Client-side fetch to Sanity** | Direct CDN, fastest for repeat requests | Exposes Sanity project ID/dataset, no server-side processing |

The server action is the right choice given that pagination requests are user-initiated and relatively infrequent. The `sanityFetch` wrapper inside the action still applies Next.js fetch caching with tags, so repeated identical pagination requests are served from cache.

**One improvement**: The action should accept an explicit `revalidate` parameter or have its own cache strategy. Currently it inherits the default `revalidate = 60` from `sanityFetch`. With on-demand ISR, it should use `revalidate = false` with tags.

---

## Revalidation Webhook: Critical Fix Needed

### Current Implementation (`/api/revalidate/route.ts`)

```ts
// Current: uses revalidatePath()
const paths = typeToPath[type] || ["/"]
for (const path of paths) {
  revalidatePath(path)
}
```

### Problem

The webhook uses `revalidatePath()` which purges the entire route cache for that path — but the `sanityFetch` wrapper tags every fetch with content-type tags (`"cruise"`, `"tour"`, `"blogPost"`, etc.). The right approach is `revalidateTag()`, which surgically invalidates only the cached fetches with that tag, across all pages that use them.

### Recommended Implementation

```ts
import { revalidateTag } from "next/cache"
import { type NextRequest, NextResponse } from "next/server"

const typeToTag: Record<string, string[]> = {
  cruise: ["cruise"],
  blogPost: ["blogPost"],
  teamMember: ["teamMember"],
  testimonial: ["testimonial"],
  tour: ["tour"],
  siteSettings: ["siteSettings"],
}

export async function POST(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const secret = searchParams.get("secret")

  if (secret !== process.env.SANITY_REVALIDATE_SECRET) {
    return NextResponse.json({ message: "Invalid secret" }, { status: 401 })
  }

  const body = await request.json()
  const type = body?._type as string

  if (type) {
    const tags = typeToTag[type] || []
    for (const tag of tags) {
      revalidateTag(tag)
    }
    return NextResponse.json({ revalidated: true, tags })
  }

  return NextResponse.json({ revalidated: false })
}
```

### Impact

- `revalidateTag("cruise")` invalidates cached data on the homepage (featured cruises), cruises listing, all cruise detail pages, and the explore page — all in one call.
- No need to maintain a `typeToPath` mapping that can drift out of sync.
- Works correctly with `revalidate = false` on all pages.

---

## `sanityFetch` Wrapper: Required Change

### Current

```ts
export async function sanityFetch<T>({
  query,
  params = {},
  revalidate = 60,  // <-- default 60s
  tags = [],
}: { ... })
```

### Recommended

```ts
export async function sanityFetch<T>({
  query,
  params = {},
  revalidate = false,  // <-- change default to false (on-demand only)
  tags = [],
}: { ... })
```

This single change propagates to every `sanityFetch` call across the entire codebase, switching all data fetching to on-demand revalidation. No individual page changes needed for the revalidation value.

---

## `generateStaticParams` Strategy

### Current approach: Pre-render ALL locale x slug combinations

| Route | Estimated pages | Pre-render all? |
|-------|----------------|-----------------|
| `/cruises/[slug]` | ~6 slugs x 5 locales = 30 | Yes (correct) |
| `/tours/[slug]` | ~50 slugs x 5 locales = 250 | Yes (correct) |
| `/blog/[slug]` | ~10 slugs x 5 locales = 50 | Yes (correct) |

**Assessment**: At ~330 total pages, pre-rendering all combinations is correct. This is well within the range where full pre-rendering provides faster TTFB for all pages without build time concerns. The threshold where partial pre-rendering (popular pages only + on-demand for the rest) becomes worthwhile is typically 5,000+ pages.

**If the tour catalog grows significantly** (500+ tours = 2,500+ pages), consider returning only English slugs from `generateStaticParams` and letting other locales render on first request. But this is not needed at current scale.

---

## Streaming / Suspense Opportunities

### Homepage (high impact)

The homepage fetches 3 datasets. The hero section (above the fold) depends on `siteSettings` for the hero image and headline. Featured cruises and testimonials are below the fold.

**Recommendation**: Extract the testimonials section and stats into separate async Server Components wrapped in Suspense. This lets the hero + featured cruises stream to the browser first, improving LCP.

### Cruise Detail (medium impact)

The cruise detail page renders a gallery, description, itinerary, cabin types, and a booking sidebar. The gallery images are the heaviest part. The itinerary and cabin types could be wrapped in Suspense to prioritize the hero image and pricing info.

### Other pages (low impact)

Most other pages have a single data fetch and render in one pass. Suspense would add complexity without meaningful LCP improvement.

---

## Specific Code Changes Needed

### Priority 1: Switch to on-demand revalidation (high impact, low effort)

**File**: `src/sanity/lib/fetch.ts`
- Change `revalidate = 60` default to `revalidate = false`

**File**: `src/app/api/revalidate/route.ts`
- Replace `revalidatePath()` with `revalidateTag()`
- Update the type-to-tag mapping

**All page files** (10 files):
- Remove `export const revalidate = 60` — no longer needed since `sanityFetch` controls caching via `next.revalidate` on individual fetch calls

### Priority 2: Add safety net revalidation (medium impact, low effort)

With pure on-demand revalidation, if the webhook fails or Sanity has an outage, pages could serve stale content indefinitely. Add a long TTL as a safety net.

**File**: `src/sanity/lib/fetch.ts`
```ts
revalidate = 3600, // 1-hour safety net; webhook handles real-time
```

This means: pages revalidate at most every hour even if the webhook never fires, but under normal operation the webhook keeps them fresh.

### Priority 3: Homepage streaming (medium impact, medium effort)

- Extract `TestimonialsSection` and `StatsSection` into separate async Server Components
- Wrap in `<Suspense fallback={<Skeleton />}>` in the homepage

### Priority 4: Explore page streaming (low impact, medium effort)

- The explore page fetches cruises and tours in parallel. The map section is static. Wrap the product cards in Suspense.

---

## Performance Impact Assessment

### Current cost of `revalidate = 60`

- 10 page routes x 5 locales = 50 cached pages
- Each revalidates every 60 seconds = ~72,000 revalidations/day
- Plus ~280 detail pages (cruises + tours + blog) x 5 locales = ~1,400 cached pages
- Total: ~1,450 pages revalidating every 60 seconds = ~2 million+ origin hits/day

### After on-demand ISR with 1-hour safety net

- Under normal operation: webhook fires only on content changes = ~5-20 revalidations/day
- Safety net: 1,450 pages / 3600s = ~35,000 origin hits/day (97% reduction)
- Best case: 99.99% reduction in unnecessary origin hits

### TTFB Impact

- No change for cached pages (served from CDN same as before)
- Slight improvement: no more 60-second stale windows where an editor's change is not yet visible
- With streaming on homepage: LCP improves by allowing hero content to arrive before testimonials data resolves

### Build Time Impact

- No change — `generateStaticParams` pre-renders the same pages regardless of revalidation strategy

---

## Summary of Recommendations

1. **Change `sanityFetch` default revalidate from `60` to `3600`** (1-hour safety net)
2. **Refactor `/api/revalidate` webhook to use `revalidateTag()` instead of `revalidatePath()`**
3. **Remove `export const revalidate = 60` from all 10 page files** — let `sanityFetch` control caching per-fetch
4. **Add Suspense boundaries to the homepage** for testimonials and stats sections
5. **Keep `generateStaticParams` pre-rendering all locale x slug combos** — current catalog size does not warrant partial pre-rendering
6. **Keep the server action pattern for tour pagination** — it is the correct approach
7. **Monitor with `next build` output** — verify that pages show as "SSG" (static) or "ISR" in the build summary

These changes can be implemented in a single focused session with minimal risk, since the on-demand revalidation infrastructure (Sanity webhook + fetch tags) is already 90% wired up.
