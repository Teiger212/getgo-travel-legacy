# Blog Static-to-Dynamic Runtime Error - Research

**Researched:** 2026-03-23
**Domain:** Next.js App Router static/dynamic rendering with draftMode()
**Confidence:** HIGH

## Summary

The error "Page changed from static to dynamic at runtime, reason: headers" occurs because the blog detail page (`/[locale]/blog/[slug]`) is prerendered as SSG via `generateStaticParams`, but at runtime the page function calls `sanityFetch()` which unconditionally calls `draftMode()` from `next/headers`. The `draftMode()` function reads request headers, which is incompatible with serving a statically-generated page.

The root cause is in `src/sanity/lib/fetch.ts`: `draftMode()` is called on every invocation of `sanityFetch()`, regardless of whether draft mode is actually needed. This makes every page that uses `sanityFetch` dynamic -- **except** the blog `[slug]` page, which happens to be the only SSG page where this conflict manifests at runtime.

**Primary recommendation:** Split `sanityFetch` into two functions -- a static-safe version (no `draftMode()` call) for use in SSG pages and `generateStaticParams`, and the existing version for dynamic pages. Alternatively, make the blog page explicitly dynamic with `export const dynamic = 'force-dynamic'`.

## Why Blog Is SSG But Cruises Is Dynamic

Build output shows:
- `● /[locale]/blog/[slug]` -- SSG (prerendered via generateStaticParams)
- `f /[locale]/cruises/[slug]` -- Dynamic (server-rendered on demand)

Both pages call `sanityFetch()` with `draftMode()`. Both have `generateStaticParams`. The difference: during build-time static generation, `draftMode()` apparently succeeds without opting into dynamic rendering (it returns `isEnabled: false` in the build context). But some other factor in the cruises page (possibly the `notFound()` call after the Sanity fetch, or the way `routing.locales.flatMap()` generates params) causes Next.js to classify it as dynamic.

The blog page successfully builds as SSG, but then at runtime (when serving the pre-rendered HTML or during ISR revalidation), `sanityFetch` calls `draftMode()` which reads headers -- triggering the static-to-dynamic conflict.

## Fix Options (Ranked)

### Option 1: Create a static-safe fetch function (RECOMMENDED)

Create a `sanityFetchStatic` that does not call `draftMode()`. Use it in `generateStaticParams` and in SSG page components.

```typescript
// src/sanity/lib/fetch.ts

// For static pages and generateStaticParams -- no draftMode() call
export async function sanityFetchStatic<T>({
  query,
  params = {},
  revalidate = false,
  tags = [],
}: {
  query: string
  params?: Record<string, unknown>
  revalidate?: number | false
  tags?: string[]
}): Promise<T> {
  if (!isSanityConfigured || !client) {
    return null as T
  }

  return client.fetch<T>(query, params, {
    next: { revalidate, tags },
  })
}

// Existing sanityFetch unchanged -- for dynamic pages
export async function sanityFetch<T>({ ... }): Promise<T> {
  // ... existing code with draftMode() ...
}
```

Then in the blog `[slug]` page, replace `sanityFetch` with `sanityFetchStatic`:

```typescript
import { sanityFetchStatic } from "@/sanity/lib/fetch"

export async function generateStaticParams() {
  const posts = await sanityFetchStatic<{ slug: string; language?: string }[]>({
    query: BLOG_SLUGS_QUERY,
    tags: ["blogPost"],
  })
  // ...
}

export default async function BlogPostPage({ params }) {
  // ...
  const post = await sanityFetchStatic<SanityBlogPost | null>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["blogPost"],
  })
  // ...
}
```

**Trade-off:** Draft mode preview will not work on the blog detail page. To preview drafts, you would need a separate preview route or switch the page to dynamic when draft mode is active (see Option 3).

**Why this is best:** It is the most precise fix. The blog page gets the full SSG performance benefit. Draft mode on blog posts is likely not used in production (it is a development/editorial tool).

### Option 2: Make blog page dynamic

Add `export const dynamic = 'force-dynamic'` to the blog `[slug]` page.

```typescript
export const dynamic = 'force-dynamic'
```

**Trade-off:** The blog page loses SSG benefits -- every request hits the server. For a travel blog with infrequent updates, this is unnecessary overhead. However, it is the simplest one-line fix and matches how all other pages already behave.

### Option 3: Conditional draftMode with connection() (ADVANCED)

Next.js 15+ introduced `connection()` from `next/server` as a way to signal dynamic rendering intent. The pattern from the Next.js discussion (#50399) suggests that `draftMode()` called conditionally should not break static pages -- but this relies on Next.js detecting the conditional at build time, which does not work when `draftMode()` is buried inside a utility function like `sanityFetch`.

An alternative is to check draft mode at the page level and pass it down:

```typescript
// In the page component:
import { draftMode } from "next/headers"

export default async function BlogPostPage({ params }) {
  // This call at page level lets Next.js see the dependency
  const { isEnabled: isDraft } = await draftMode()

  const post = await sanityFetchStatic<SanityBlogPost | null>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["blogPost"],
    isDraft, // pass through
  })
}
```

**Trade-off:** This is more complex and may still trigger the static-to-dynamic error since `draftMode()` reads headers regardless of whether draft mode is enabled. The Next.js team indicated this pattern should work (the framework should be smart enough to keep the page static when `draftMode().isEnabled` is false), but it is not reliably working in all versions, especially when the call is inside a helper function.

### Option 4: Use Sanity client directly in generateStaticParams

Following the Sanity agent toolkit recommendation, use the Sanity client directly (bypassing `sanityFetch`) in `generateStaticParams`:

```typescript
import { client } from "@/sanity/lib/client"

export async function generateStaticParams() {
  const posts = await client
    .withConfig({ useCdn: false })
    .fetch<{ slug: string; language?: string }[]>(BLOG_SLUGS_QUERY)
  // ...
}
```

This only fixes `generateStaticParams` -- the page component itself still needs one of the other solutions.

## Recommended Approach

**Use Option 1 (sanityFetchStatic) for both `generateStaticParams` and the page component, combined with Option 4 for generateStaticParams specifically.**

Implementation:
1. Add `sanityFetchStatic` to `src/sanity/lib/fetch.ts`
2. In `blog/[slug]/page.tsx`: use `sanityFetchStatic` for the page component and `generateMetadata`
3. In `blog/[slug]/page.tsx`: use `client.fetch` directly in `generateStaticParams` (Sanity best practice)
4. Keep existing `sanityFetch` for all dynamic pages (no changes needed there)

If draft mode preview on blog posts is needed later, add a parallel route or switch the blog page to dynamic at that point.

## Common Pitfalls

### Pitfall 1: Try-catch does not prevent dynamic opt-in
The existing `try/catch` around `draftMode()` in `sanityFetch` catches the error when called outside request scope (like in `generateStaticParams` during build). But at runtime, when serving an SSG page, `draftMode()` succeeds (it can read headers) -- and that success is exactly what triggers the static-to-dynamic conflict.

### Pitfall 2: Assuming all pages with generateStaticParams are SSG
Pages with `generateStaticParams` can still be dynamic if they call dynamic functions. The blog page is SSG only because Next.js determined at build time that it could be statically rendered. Other pages with `generateStaticParams` (like cruises) ended up dynamic for other reasons.

### Pitfall 3: export const dynamic = 'force-static' with draftMode
Using `force-static` would suppress the error but would also make `draftMode()` always return `isEnabled: false`, completely breaking draft preview. Only use this if you never need draft mode on that page.

## Sources

### Primary (HIGH confidence)
- [Next.js: Resolving app/ Static to Dynamic Error](https://nextjs.org/docs/messages/app-static-to-dynamic-error) - Official error documentation
- [Next.js: draftMode API Reference](https://nextjs.org/docs/app/api-reference/functions/draft-mode) - Confirms draftMode is async and reads headers
- [Next.js Discussion #50399](https://github.com/vercel/next.js/discussions/50399) - "Support dynamic functions in Draft Mode in otherwise statically rendered pages"

### Secondary (MEDIUM confidence)
- [Sanity Agent Toolkit: Next.js reference](https://github.com/sanity-io/agent-toolkit/blob/main/skills/sanity-best-practices/references/nextjs.md) - Recommends client.fetch directly in generateStaticParams
- [next-sanity README](https://github.com/sanity-io/next-sanity/blob/main/packages/next-sanity/README.md) - Official Sanity + Next.js patterns
