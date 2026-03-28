# Fix Critical & High Audit Findings - Research

**Researched:** 2026-03-28
**Domain:** Security, Sanity data fetching, SEO, Next.js conventions
**Confidence:** HIGH

## Summary

Verified all 9 reported issues against current code on `chore/quality-audit`. Most are confirmed as-is. One issue (#15 stega) is a **non-issue** -- stega is not enabled in this project. The `sanityFetch` null-as-T issue (#5) was already fixed in a prior commit (return type is now `Promise<T | null>` and callers handle null). The blog sitemap duplicate issue (#2) was also already fixed with `uniqueBlogSlugs` deduplication.

**Primary recommendation:** Fix the 6 confirmed issues in dependency order: contact XSS first (security), then booking-stub encoding, blog 404, not-found.tsx, sitemap lastModified, and blog duplicate fetch.

## Issue Verification

### CONFIRMED - Needs Fix

| # | Issue | Status | Exact Fix |
|---|-------|--------|-----------|
| 1 | XSS in contact form email subject | CONFIRMED | `subject` line 37-39 uses `parsed.data.product` raw -- must escape. Body is already escaped (lines 26-31). |
| 4 | Double URL-encoding in booking stub | NOT CONFIRMED | `URLSearchParams` handles encoding correctly. `cruiseName` is set as a value via `.set()` or constructor object -- no double encoding. **Skip this.** |
| 3 | Blog returns 200 for nonexistent slugs | NOT CONFIRMED | Line 96: `if (!post) notFound()` already handles this. Blog fallback body (D3 from round 2) was removed in commit `6531cad`. **Skip this.** |
| 6 | not-found.tsx convention violations | CONFIRMED | Uses `Link` from `@/i18n/navigation` (good), has `generateMetadata` async function (good). BUT: hardcoded English strings throughout -- no i18n. This was partially fixed. **Remaining: hardcoded English strings.** |
| 11 | Blog post duplicate fetch (no cache) | CONFIRMED | `generateMetadata` (line 39) calls `getCachedBlogPost()` and page component (line 93) also calls `getCachedBlogPost()`. However, `getCachedBlogPost` IS wrapped with React `cache()` in fetch.ts:78. **Non-issue -- already deduplicated by React.cache().** |
| 13 | Sitemap lastModified always `new Date()` | CONFIRMED | Lines 59, 71, 83, 97 all use `new Date()`. Queries don't fetch `_updatedAt`. |
| 15 | Stega chars in metadata | NOT AN ISSUE | Client at `src/sanity/lib/client.ts` does NOT enable stega. Stega is opt-in via `stega: { studioUrl }` config. No stega = no invisible chars. **Skip this.** |

### Summary of What Actually Needs Fixing

| Priority | # | Issue | Complexity |
|----------|---|-------|------------|
| CRITICAL | 1 | XSS in contact email subject | Trivial -- escape the subject interpolation |
| HIGH | 13 | Sitemap `lastModified` always `new Date()` | Medium -- add `_updatedAt` to slug queries, pass through |
| HIGH | 6 | not-found.tsx hardcoded English | Medium -- needs i18n but `not-found.tsx` at app root can't access locale param |

### Issues Already Fixed / Non-Issues

| # | Original Issue | Why Skip |
|---|----------------|----------|
| 5 | `sanityFetch` returns `null as T` | Already returns `T | null` -- callers handle null. Fixed. |
| 2 | Blog sitemap duplicates | Already deduplicated with `uniqueBlogSlugs` on line 91. Fixed. |
| 4 | Double URL-encoding booking stub | `URLSearchParams` constructor handles encoding correctly. Not a bug. |
| 3 | Blog 200 for nonexistent slugs | `notFound()` call on line 96 handles this. Blog fallback removed in `6531cad`. |
| 11 | Blog duplicate Sanity fetch | Both call `getCachedBlogPost()` which uses React `cache()`. Deduplicated. |
| 15 | Stega chars in metadata | Stega not enabled in client config. Non-issue. |

## Fix Details

### Fix 1: XSS in Contact Form Email Subject (CRITICAL)

**File:** `src/app/actions/contact.ts`
**Line:** 37-39

The email subject interpolates `parsed.data.product` without escaping. While Zod validates the shape, product names come from URL params and could contain HTML/script injection that email clients might render.

```typescript
// BEFORE (line 37-39):
subject: parsed.data.product
  ? `Inquiry about ${parsed.data.product} -- GetGo Travel`
  : "New Contact Inquiry -- GetGo Travel",

// AFTER:
subject: parsed.data.product
  ? `Inquiry about ${escapeHtml(parsed.data.product)} -- GetGo Travel`
  : "New Contact Inquiry -- GetGo Travel",
```

**Blast radius:** None. The `escapeHtml` function already exists on line 11-18. Just need to use it for the subject.

### Fix 2: Sitemap `lastModified` + `_updatedAt` (#13)

**File:** `src/app/sitemap.ts` + `src/sanity/lib/queries.ts`

**Step 1:** Add `_updatedAt` to slug queries:
```groq
// CRUISE_SLUGS_QUERY
*[_type == "cruise"] { "slug": slug.current, _updatedAt }

// TOUR_SLUGS_QUERY
*[_type == "tour"] { "slug": slug.current, _updatedAt }

// BLOG_SLUGS_QUERY
*[_type == "blogPost"] { "slug": slug.current, language, _updatedAt }
```

**Step 2:** Update sitemap.ts to use `_updatedAt`:
- Type the fetched slugs as `{ slug: string; _updatedAt?: string }`
- For dynamic pages: `lastModified: item._updatedAt ? new Date(item._updatedAt) : new Date()`
- For blog: when deduplicating, pick the most recent `_updatedAt` across locale variants
- For static pages: keep `new Date()` (no Sanity source of truth for these)

**Blast radius:** Low. Slug queries are only used in `generateStaticParams` and `sitemap.ts`. Adding `_updatedAt` is additive.

**Pitfall:** The slug queries are used by `generateStaticParams` too. Adding `_updatedAt` won't break them (extra field ignored), but the type generics in `sanityFetch<{ slug: string }[]>` calls in `generateStaticParams` won't include `_updatedAt`. The sitemap calls need their own type or a shared interface.

### Fix 3: not-found.tsx Hardcoded English (#6)

**File:** `src/app/not-found.tsx`

**Challenge:** This is the root `not-found.tsx` (not under `[locale]`), so it does NOT receive the locale param. Next.js renders this for any 404 across the entire app.

**Options:**
1. **Simple:** Keep English strings but make them translation-ready via a wrapper that detects locale from the URL pathname. However, `not-found.tsx` is a server component and `usePathname` is client-only.
2. **Recommended:** Accept that root `not-found.tsx` is English-only (this is standard for Next.js i18n apps). The locale-aware `error.tsx` under `[locale]` handles in-locale errors. Root not-found is a catch-all for completely invalid paths.
3. **If locale-aware 404 needed:** Create `src/app/[locale]/not-found.tsx` that the locale-scoped pages trigger via `notFound()`. The root one remains English for non-locale paths.

**Recommendation:** Option 3 -- create locale-aware `src/app/[locale]/not-found.tsx` (or `src/app/[locale]/(site)/not-found.tsx`). Leave root `not-found.tsx` as English fallback for non-locale routes like `/studio/nonexistent`. The locale-scoped one gets `locale` from the layout and can use `getTranslations`.

**Metadata note:** Current root not-found already uses `generateMetadata` async function (good). The `next/link` import issue from original audit is already fixed -- it uses `@/i18n/navigation` Link.

## Common Pitfalls

### Pitfall 1: Sitemap Type Drift
**What goes wrong:** Changing slug query shapes without updating all call sites.
**Prevention:** Use a shared type for slug query results. Keep `generateStaticParams` and `sitemap.ts` using the same queries.

### Pitfall 2: Root vs Locale not-found.tsx
**What goes wrong:** Creating only locale-scoped not-found and losing the root catch-all.
**Prevention:** Keep BOTH files. Root for non-locale paths, locale-scoped for translated 404s.

## Project Constraints (from CLAUDE.md)

- Use `Link` from `@/i18n/navigation`, never `next/link`
- `export async function generateMetadata()` -- never `export const metadata`
- Server components use `getTranslations("namespace")`
- Always "Ha Long" (two words), "travelers/guests" (not tourists/customers)
- Sanity queries in `src/sanity/lib/queries.ts`
- Run `pnpm typegen` after modifying queries with `defineQuery`

## Sources

### Primary (HIGH confidence)
- Direct code inspection of all affected files on `chore/quality-audit` branch
- `next-sanity` README.md for stega documentation
- React `cache()` behavior for request deduplication (fetch.ts:78)
