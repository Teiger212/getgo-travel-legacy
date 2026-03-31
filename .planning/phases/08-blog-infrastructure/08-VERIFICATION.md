---
phase: 08-blog-infrastructure
verified: 2026-03-31T12:00:00Z
status: gaps_found
score: 5/6 requirements verified
gaps:
  - truth: "Explore map links to /blog?region=X to pre-select the region filter pill"
    status: partial
    reason: "BlogGrid correctly reads ?region=X from URL and pre-selects the matching pill (receiving side works). However, the explore map components (map-detail-view.tsx, vietnam-map.tsx) contain no links to /blog?region=X. BLOG-03's second clause — 'explore map links to /blog?region=X' — is not implemented."
    artifacts:
      - path: "src/components/explore/map-detail-view.tsx"
        issue: "No links to /blog?region=X anywhere in this file"
      - path: "src/components/explore/vietnam-map.tsx"
        issue: "No links to /blog?region=X anywhere in this file"
    missing:
      - "Add blog region deep-links to map-detail-view.tsx region cards/panels (e.g. 'Read travel tips for this region' → /blog?region={regionId})"
human_verification:
  - test: "Visit /blog?region=halong in browser"
    expected: "Ha Long Bay region pill is highlighted as active; posts filtered to Ha Long Bay region (or all posts shown if no posts have region data set)"
    why_human: "Sanity has no blog posts yet — programmatic verification is a no-op, needs manual confirmation that URL param drives pill state visually"
---

# Phase 8: Blog Infrastructure Verification Report

**Phase Goal:** Blog infrastructure improvements — category filtering, reading time, JSON-LD structured data, empty states, rendering fixes.
**Verified:** 2026-03-31
**Status:** gaps_found (1 gap: explore map → blog region linking missing)
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|---------|
| 1 | Blog detail page renders without static-to-dynamic runtime error | VERIFIED | `sanityFetchStatic()` exported from fetch.ts (line 17), no `draftMode()` call; blog/[slug]/page.tsx uses `getCachedBlogPostStatic` and `getCachedBlogPostMetaStatic`; `generateStaticParams` uses `client.fetch` directly |
| 2 | Category filter pills (exactly 5) filter blog posts by category | VERIFIED | `CATEGORIES` const array in blog-grid.tsx has exactly 5 entries: destination-guides, travel-tips, food-drink, cruise-reviews, planning-logistics; `data-testid="category-pills"` present; `router.replace` with `{ scroll: false }` wired |
| 3 | Region filter pills appear and pre-select from URL (?region=X) | PARTIAL | BlogGrid reads `searchParams.get("region")`, sets `data-active="true"` on matching pill; BUT explore map components have zero `/blog?region=X` links |
| 4 | Reading time displayed on every blog card | VERIFIED | `computeReadingTime()` called per card with `post.excerpt`; rendered as `{t("minRead", { count: readingMinutes })}` with Clock icon |
| 5 | Blog detail page has valid BlogPosting JSON-LD | VERIFIED | `generateArticleJsonLd` outputs `"@type": "BlogPosting"` (line 228 of structured-data.ts); `wordCount` computed from Portable Text body and passed; `generateArticleJsonLd` called in blog/[slug]/page.tsx line 141 |
| 6 | Empty states appear when no posts / no filter match | VERIFIED | Two empty state paths in BlogGrid: `posts.length === 0` → storiesComingSoon state; `filtered.length === 0` → noMatchHeading state; both use `data-testid="empty-state"` |
| 7 | Explore map links to /blog?region=X (BLOG-03 second clause) | FAILED | No links to /blog in map-detail-view.tsx, vietnam-map.tsx, or region-carousel.tsx |

**Score:** 5/6 requirements fully satisfied (BLOG-03 partially satisfied — receiving side works, sending side absent)

---

## Required Artifacts

| Artifact | Expected | Status | Details |
|----------|---------|--------|---------|
| `src/sanity/lib/fetch.ts` | `sanityFetchStatic()` without draftMode | VERIFIED | Lines 17-38: exports `sanityFetchStatic<T>`, no `draftMode` import, static-safe Sanity fetch |
| `src/app/[locale]/(site)/blog/[slug]/page.tsx` | Uses static-safe fetch throughout | VERIFIED | Imports `getCachedBlogPostStatic`, `getCachedBlogPostMetaStatic`; `generateStaticParams` uses `client.fetch` directly |
| `src/lib/reading-time.ts` | `computeReadingTime` utility | VERIFIED | 8 lines; `export function computeReadingTime(text: string): number`; `Math.max(1, Math.round(words / 200))` |
| `src/components/blog/blog-grid.tsx` | Client component with filter pills + reading time | VERIFIED | 353 lines; `"use client"`, `useSearchParams`, 5-item CATEGORIES array, REGIONS array, `computeReadingTime` wired, `EmptyState` wired, all required data-testid attributes |
| `src/app/[locale]/(site)/blog/page.tsx` | Uses BlogGrid via Suspense | VERIFIED | Imports `BlogGrid`, `BlogPostItem`; maps `SanityBlogPostListItem[]` to `BlogPostItem[]`; renders `<Suspense fallback={null}><BlogGrid posts={blogPosts} locale={locale} /></Suspense>` |
| `src/lib/structured-data.ts` | `generateArticleJsonLd` with BlogPosting + wordCount | VERIFIED | `"@type": "BlogPosting"` at line 228; `wordCount?: number` param; `...(wordCount ? { wordCount } : {})` at line 249 |
| `e2e/smoke.spec.ts` | Re-enabled blog post navigation test | VERIFIED | Test at line 116 active (no `test.skip`); handles both empty-Sanity and posts-exist states |
| `e2e/blog-filters.spec.ts` | E2E test stubs for blog filter behavior | VERIFIED | 79 lines; 4 tests covering category pills, region pre-select, reading time, empty state |
| `e2e/seo.spec.ts` | BlogPosting JSON-LD E2E test | VERIFIED | Test "blog detail page has BlogPosting JSON-LD" at line 112; checks `@graph` for `BlogPosting` entity with headline, author, publisher fields |
| `messages/en.json` | Blog filter i18n keys | VERIFIED | `filterAll: "All"`, `minRead: "{count} min read"`, `storiesComingSoon`, `noMatchHeading`, `blog.regions.halong: "Ha Long Bay"` all present |
| `messages/vi.json` | Blog filter i18n keys (Vietnamese) | VERIFIED | `filterAll: "Tất cả"` confirmed |
| `messages/zh.json` | Blog filter i18n keys (Chinese) | VERIFIED | `filterAll: "全部"` confirmed |
| `messages/ko.json` | Blog filter i18n keys (Korean) | VERIFIED | `filterAll: "전체"` confirmed |
| `messages/ja.json` | Blog filter i18n keys (Japanese) | VERIFIED | `filterAll: "すべて"` confirmed |
| `src/components/explore/map-detail-view.tsx` | Links to /blog?region=X | MISSING | File exists but contains zero blog references; no `/blog?region=` links present |

---

## Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `blog/[slug]/page.tsx` | `src/sanity/lib/fetch.ts` | `getCachedBlogPostStatic` import | WIRED | Line 18: `import { getCachedBlogPostMetaStatic, getCachedBlogPostStatic } from "@/sanity/lib/fetch"` |
| `src/app/[locale]/(site)/blog/page.tsx` | `src/components/blog/blog-grid.tsx` | Suspense-wrapped import | WIRED | Lines 5-6: imports `BlogPostItem`, `BlogGrid`; line 127: `<Suspense fallback={null}><BlogGrid posts={blogPosts} locale={locale} /></Suspense>` |
| `src/components/blog/blog-grid.tsx` | `useSearchParams` | URL-driven filter state | WIRED | Line 5: `import { useSearchParams } from "next/navigation"`; line 91: `const searchParams = useSearchParams()` |
| `src/components/blog/blog-grid.tsx` | `src/lib/reading-time.ts` | `computeReadingTime` import | WIRED | Line 22: `import { computeReadingTime } from "@/lib/reading-time"`; line 246: called per card |
| `blog/[slug]/page.tsx` | `src/lib/structured-data.ts` | `generateArticleJsonLd` with wordCount | WIRED | Line 16: import; line 141: called with computed `wordCount` param |
| `explore/map-detail-view.tsx` | `/blog?region=X` | region deep-link | NOT_WIRED | No blog links anywhere in explore map components |

---

## Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|--------------------|--------|
| `blog-grid.tsx` | `posts: BlogPostItem[]` | `BLOG_POSTS_QUERY` via `sanityFetch` in blog/page.tsx; mapped to `BlogPostItem[]` | Yes — GROQ query returns `regions, category, excerpt, publishedAt` from Sanity | FLOWING |
| `blog-grid.tsx` | `filtered` (useMemo) | `posts` filtered by `selectedCategory`, `selectedRegion` from `useSearchParams()` | Yes — derived from real props | FLOWING |
| `blog/[slug]/page.tsx` | `post` (SanityBlogPost) | `getCachedBlogPostStatic` → `sanityFetchStatic` → `BLOG_POST_BY_SLUG_QUERY` | Yes — real Sanity query; `notFound()` on null | FLOWING |
| `blog/[slug]/page.tsx` | `wordCount` | Computed from `typedPost.body` Portable Text blocks | Yes — derived from real post content | FLOWING |

---

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| `sanityFetchStatic` exported | `grep "export.*sanityFetchStatic" src/sanity/lib/fetch.ts` | Line 17: found | PASS |
| `sanityFetchStatic` has no draftMode | `grep "draftMode" src/sanity/lib/fetch.ts` — only in `sanityFetch`, not in `sanityFetchStatic` block | Confirmed — `draftMode` only appears inside `sanityFetch` body (lines 61-65) | PASS |
| CATEGORIES array has exactly 5 entries | `grep -A6 "CATEGORIES" src/components/blog/blog-grid.tsx` | 5 slugs: destination-guides, travel-tips, food-drink, cruise-reviews, planning-logistics | PASS |
| `culture-history` absent from CATEGORIES | grep check | Not found in CATEGORIES array or en.json blog.categories | PASS |
| BlogPosting type in structured-data.ts | grep check | `"@type": "BlogPosting"` at line 228 | PASS |
| All 7 phase commits exist in git | `git cat-file -e` on each hash | 3c136e5, e2bd276, 485d65e, 7b35934, b0abb7a, 1778c16, 35a2993 all confirmed | PASS |
| Explore map → blog links | `grep -rn "/blog" src/components/explore/` | No matches found | FAIL |

---

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|---------|
| BLOG-01 | 08-01 | Blog detail page renders without static-to-dynamic runtime error | SATISFIED | `sanityFetchStatic` in fetch.ts; blog/[slug]/page.tsx fully migrated; E2E test re-enabled |
| BLOG-02 | 08-02 | Category filter pills (5 categories) filter posts correctly | SATISFIED | BlogGrid CATEGORIES array has exactly 5 entries per D-04; URL-driven filtering wired |
| BLOG-03 | 08-02 | Region filter pills; explore map links to /blog?region=X | PARTIAL | Region pills + URL pre-selection implemented; explore map has zero blog links |
| BLOG-04 | 08-02 | Reading time displayed on blog cards | SATISFIED | `computeReadingTime` utility created; wired to every blog card via excerpt |
| BLOG-05 | 08-03 | Blog detail page has valid BlogPosting JSON-LD | SATISFIED | `@type: "BlogPosting"` + `wordCount` in structured-data.ts; wired in blog/[slug]/page.tsx; E2E test added |
| BLOG-06 | 08-01, 08-02 | Empty states when Sanity returns 0 results | SATISFIED | Two empty state paths in BlogGrid (no posts, filter yields 0); blog/[slug]/page.tsx calls `notFound()` on null |

---

## Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|---------|--------|
| `blog-grid.tsx` | 76 | `key={i}` array index as key in skeleton | Info | Skeleton only, no keyed state — not a production data concern |

No blockers or warnings found. The index-as-key in the skeleton (`BlogGridSkeleton`) is informational only — skeletons have no state and the array never reorders.

---

## Human Verification Required

### 1. Region URL Pre-Selection (visual)

**Test:** Visit `/blog?region=halong` in browser
**Expected:** Ha Long Bay region pill appears highlighted/active (blue background, `data-active="true"`) immediately on page load; grid filters to Ha Long Bay posts (if any exist in Sanity)
**Why human:** No blog posts in Sanity at time of verification — automated spot-check confirmed code path is correct but visual rendering cannot be confirmed without seeded content

### 2. Category Filter Interaction

**Test:** Click "Travel Tips" pill on `/blog` in browser
**Expected:** URL updates to `?category=travel-tips`; grid re-filters without page reload; active pill shows primary background color
**Why human:** Requires JavaScript hydration and visual confirmation of active state styling

---

## Gaps Summary

One gap blocking full BLOG-03 satisfaction: the explore map does not link to `/blog?region=X`. The blog listing page correctly reads `?region=X` from the URL and pre-selects the matching region pill (receiving side is fully functional). What is missing is the sending side — the explore map's region panels/cards need links like "Read travel tips for this region → /blog?region={regionId}".

The gap is scoped to explore map components: `src/components/explore/map-detail-view.tsx` is the most likely integration point (it renders per-region content panels). No other requirements are affected — BLOG-01, BLOG-02, BLOG-04, BLOG-05, and BLOG-06 are all fully satisfied.

---

_Verified: 2026-03-31_
_Verifier: Claude (gsd-verifier)_
