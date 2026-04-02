# Phase 13: Page Polish: Blog - Research

**Researched:** 2026-04-02
**Domain:** Blog listing + article reading experience, editorial typography, Sanity PortableText
**Confidence:** HIGH

## Summary

Phase 13 polishes `/blog` and `/blog/[slug]` from functional to editorial quality. Both pages already exist and work — BLOG-01 through BLOG-06 requirements from Phase 8 are already implemented (filter pills, reading time, JSON-LD, empty states). This is a pure polish pass: no new features, no schema changes, no new requirements to satisfy.

The listing page (`blog-grid.tsx`) has a solid foundation: category + region filter pills, stagger animation, LQIP, responsive grid with featured-first span. The detail page (`/blog/[slug]/page.tsx`) has the article structure, author bio, portable text, and CTA. What's missing is editorial quality — the reading experience doesn't feel like a travel magazine yet. Typography in `portable-text.tsx` is functional but not editorial. The hero image on detail pages is undersized. The listing grid has no visual hierarchy variation (only size distinction for featured post). The author block is plain and underdeveloped.

**Primary recommendation:** Focus on two areas: (1) article typography — line-height, measure, drop caps or pull quotes to feel editorial; (2) listing card refresh — featured post should feel like a magazine cover story, not just a wider card.

## Project Constraints (from CLAUDE.md)

- Next.js 16, React 19, TypeScript 5, Tailwind CSS 4, shadcn/ui
- No dark mode — light only
- Plus Jakarta Sans (headings/body) + Lora serif (hero headlines only — from memory notes)
- i18n: 5 locales, `getTranslations` / `useTranslations`, `Link` from `@/i18n/navigation`
- `setRequestLocale(locale)` in every page component
- `export async function generateMetadata()` — never `export const metadata`
- No `next/link` or `next/navigation` imports
- Biome linter — `biome check --write` only (safe fixes)
- "Ha Long" (two words); "travelers/guests"
- Light mode only — no `dark:` variants

## Standard Stack

### Core (already in project)
| Library | Version | Purpose |
|---------|---------|---------|
| @portabletext/react | 6.0.3 | Renders Sanity block content |
| framer-motion | 12.36.0 | FadeIn, StaggerChildren animations |
| next/image | bundled | Optimized images with LQIP |
| lucide-react | 0.577.0 | Icons (Clock, Calendar, User, ArrowRight) |
| shadcn/ui Badge, Card, Separator | bundled | UI primitives |

No new dependencies needed for this phase. All polish is CSS/JSX.

## Architecture Patterns

### Current Component Structure
```
src/
├── app/[locale]/(site)/blog/
│   ├── page.tsx              # Server component, fetches posts, renders BlogGrid
│   └── [slug]/page.tsx       # Server component, article detail
├── components/blog/
│   └── blog-grid.tsx         # "use client" — filter state, StaggerChildren grid
├── components/shared/
│   └── portable-text.tsx     # PortableText renderer for article body
├── lib/
│   └── reading-time.ts       # computeReadingTime(text): number
└── sanity/lib/
    ├── queries.ts             # BLOG_POSTS_QUERY, BLOG_POST_BY_SLUG_QUERY
    └── fetch.ts               # getCachedBlogPostStatic, getCachedBlogPostMetaStatic
```

### Pattern 1: Featured Post Hero Card
The listing grid uses `index === 0` to give the first post `sm:col-span-2 lg:col-span-2`. Currently this only changes the column span — image, typography, and content remain identical to smaller cards. For editorial quality the featured card should use a horizontal layout at sm+ breakpoints (image left, content right) with larger typography.

```tsx
// Featured card (index === 0) — horizontal layout pattern
<Card className={cn(
  "h-full flex flex-col overflow-hidden",
  index === 0 && "sm:flex-row"
)}>
  <div className={cn("aspect-video relative overflow-hidden", index === 0 && "sm:aspect-auto sm:w-1/2 sm:flex-shrink-0")}>
    {/* image */}
  </div>
  <div className="flex flex-col flex-1">
    {/* larger title: text-2xl instead of text-lg */}
    {/* excerpt visible at full width */}
  </div>
</Card>
```

### Pattern 2: Article Typography (portable-text.tsx)
Current state is functional but lacks editorial spacing and line length control. Travel magazine reading experience requires:
- Max column width ~65ch for comfortable reading
- `text-lg leading-8` body paragraphs (not default `leading-relaxed`)
- Larger h2/h3 with better spacing rhythm
- Drop cap on first paragraph (optional, high impact)
- Pull quote style for blockquote

```tsx
// Improved body paragraph
normal: ({ children }) => (
  <p className="text-lg leading-8 text-foreground mb-6 [&:first-of-type]:first-letter:text-5xl [&:first-of-type]:first-letter:font-bold [&:first-of-type]:first-letter:float-left [&:first-of-type]:first-letter:mr-2 [&:first-of-type]:first-letter:leading-none">
    {children}
  </p>
),
```

Note: Drop cap via CSS `::first-letter` — zero JS, no hydration risk. Optional enhancement.

### Pattern 3: Article Hero Image
Current: `aspect-video` (16:9) at `max-w-3xl`. For editorial feel, wide hero images should be allowed to bleed slightly wider than the text column — standard magazine pattern.

```tsx
// Break out of prose container for hero image
<div className="-mx-4 sm:-mx-6 lg:-mx-8 mt-8 aspect-video relative overflow-hidden rounded-xl">
  <Image ... />
</div>
```

### Pattern 4: Reading Time on Detail Page
Currently `readTime` comes from Sanity (manually entered string like "8 min read"). The listing grid also computes reading time from excerpt with `computeReadingTime()`. Detail page shows `typedPost.readTime` from Sanity. No computed fallback on detail page — if readTime is null, it's hidden.

**Recommended:** Add computed fallback from word count (already computed as `wordCount` in the detail page):
```tsx
const computedReadMinutes = wordCount ? Math.max(1, Math.round(wordCount / 200)) : null
const displayReadTime = readTime ?? (computedReadMinutes ? `${computedReadMinutes} min read` : null)
```

### Pattern 5: Related Products Section
`BLOG_POST_BY_SLUG_QUERY` already fetches `relatedProducts[]` from Sanity (cruises and tours). The detail page does not render them. This is a natural polish addition — show 2-3 related cruise/tour cards at the bottom of the article (before the CTA).

The `relatedProducts` type in the query resolves both cruise and tour `_type`, slug, mainImage, and name. ProductCard already handles both types — just map to `ProductCardData`.

### Pattern 6: Progress Bar / Read Progress
Optional but high-impact for engagement: a thin emerald-bay progress bar fixed to the top of the viewport that fills as user scrolls through the article. Pure CSS + small client component.

```tsx
// ReadingProgress client component
"use client"
import { useEffect, useState } from "react"
export function ReadingProgress() {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      setProgress(docHeight > 0 ? (scrollTop / docHeight) * 100 : 0)
    }
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])
  return (
    <div
      className="fixed top-0 left-0 h-1 bg-primary z-50 transition-none"
      style={{ width: `${progress}%` }}
      role="progressbar"
      aria-valuenow={Math.round(progress)}
    />
  )
}
```

### Anti-Patterns to Avoid
- **Identical card sizes with no visual variation:** The current grid has no hierarchy beyond column span. Featured post needs more differentiation.
- **Body text too small for reading:** `leading-relaxed` without explicit `text-base/lg` and line-length control feels cramped on large screens.
- **readTime from excerpt only:** `computeReadingTime(post.excerpt)` is highly inaccurate for short excerpts. Detail page should derive from body word count.
- **No related content:** Sanity already supports relatedProducts but the detail page doesn't render them — missed conversion opportunity.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| CSS drop cap | JS solution | CSS `::first-letter` Tailwind arbitrary |
| Reading progress | Third-party library | 20-line client component with scroll listener |
| Related posts | Custom query | `relatedProducts[]->` already in BLOG_POST_BY_SLUG_QUERY |
| Article layout | New shared component | Extend existing page with prose container classes |

## Common Pitfalls

### Pitfall 1: Portable Text Drop Cap Breaking Hydration
**What goes wrong:** Using `::first-letter` CSS on server-rendered PortableText can cause style mismatches if the component mounts differently client/server.
**Why it happens:** Tailwind arbitrary selectors with `[&:first-of-type]:first-letter:*` work only when the element actually exists at hydration time.
**How to avoid:** Test against real post content. Don't target `::first-letter` on elements that may conditionally render.

### Pitfall 2: Featured Card Layout Breaking at Mobile
**What goes wrong:** `sm:flex-row` on the featured card needs the image to have a constrained height, otherwise it stretches.
**Why it happens:** `aspect-video` class only works when width is defined.
**How to avoid:** Use `sm:aspect-auto sm:h-full sm:w-1/2` on the image wrapper, not aspect ratio.

### Pitfall 3: relatedProducts GROQ Coalesce Order
**What goes wrong:** The coalesce pattern in `BLOG_POST_BY_SLUG_QUERY` tries cruise translation first, then tour translation. For tour-type products the cruise fallback returns `{ "name": internalName }` — not actually empty but gets the internal name.
**Why it happens:** GROQ coalesce picks the first non-null result. Since cruiseTranslation subquery for a tour document returns null (no matching doc), it falls through correctly.
**How to avoid:** Test with both cruise and tour relatedProducts to verify name resolves correctly.

### Pitfall 4: Reading Time Accuracy
**What goes wrong:** `computeReadingTime(post.excerpt ?? "")` in blog-grid gives a 1-2 min read for almost every post since excerpts are 2-3 sentences.
**Why it happens:** `computeReadingTime` divides word count by 200 WPM. Short excerpts = artificially low numbers.
**How to avoid:** On the listing card, show Sanity `readTime` if set, fall back to computed. On detail page, compute from full body word count.

### Pitfall 5: useTranslations for Category Labels in Server Component
**What goes wrong:** The category label lookup in detail page uses a try/catch `t()` pattern — this works but suppresses type errors.
**Why it happens:** TypeScript doesn't know the dynamic key exists in the translation namespace.
**How to avoid:** Keep the pattern — it's established in the codebase. Don't refactor unless causing actual bugs.

## Code Examples

### Improved reading time display (detail page)
```tsx
// In blog/[slug]/page.tsx — add computed fallback
const computedReadMinutes = wordCount ? Math.max(1, Math.round(wordCount / 200)) : null
const displayReadTime = readTime ?? (computedReadMinutes ? `${computedReadMinutes} min read` : null)
// Then use displayReadTime instead of readTime in JSX
```

### Related products rendering
```tsx
// After author block, before Separator → CtaSection
{typedPost.relatedProducts && typedPost.relatedProducts.length > 0 && (
  <section className="mt-10">
    <h2 className="text-xl font-semibold mb-4">{t("relatedExperiences")}</h2>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {typedPost.relatedProducts.slice(0, 3).map((product) => (
        <ProductCard key={product._id} item={productToCardData(product)} ... />
      ))}
    </div>
  </section>
)}
```

### Hero image bleed (detail page)
```tsx
// Replace current aspect-video div
<div className="-mx-4 sm:-mx-6 lg:-mx-8 mt-8 aspect-[21/9] sm:aspect-video relative rounded-xl overflow-hidden">
  <Image ... />
</div>
```

### Editorial prose wrapper
The detail page already uses `max-w-3xl` on the `article` element — this is correct. Prose enhancements go in `portable-text.tsx`:
```tsx
// portable-text.tsx — improved paragraph
normal: ({ children }) => (
  <p className="text-base sm:text-lg leading-[1.8] text-foreground mb-6">{children}</p>
),
// improved h2
h2: ({ children }) => (
  <h2 className="text-2xl font-semibold text-foreground mt-10 mb-4 leading-snug">{children}</h2>
),
// improved blockquote — pull quote style
blockquote: ({ children }) => (
  <blockquote className="border-l-4 border-emerald-bay pl-6 py-1 italic text-xl text-muted-foreground my-8 leading-relaxed">
    {children}
  </blockquote>
),
```

## State of the Art

| Old Approach | Current Approach | Impact for This Phase |
|---|---|---|
| Generic blog card grid | Featured-first spanning card | Already implemented — enhance with horizontal layout |
| Reading time manual only | Sanity `readTime` field | Add computed fallback from body word count |
| No related content | relatedProducts in GROQ | Wire up to UI on detail page |
| Basic PortableText | Functional rendering | Elevate to editorial typography |

## Open Questions

1. **Drop cap: yes or no?**
   - What we know: CSS-only, zero JS overhead, high editorial impact
   - What's unclear: User hasn't specified; might feel too formal
   - Recommendation: Include as enhancement, easy to remove

2. **Reading progress bar: yes or no?**
   - What we know: Adds engagement, minimal code
   - What's unclear: Might feel over-designed for current stage
   - Recommendation: Include — it's a single component, easy to cut

3. **relatedProducts: include in this phase?**
   - What we know: GROQ already fetches them; detail page ignores them
   - What's unclear: Whether any posts actually have relatedProducts set in Sanity
   - Recommendation: Render the section with graceful empty handling — if no related products, section is hidden

## Environment Availability

Step 2.6: SKIPPED — pure CSS/JSX polish, no external dependencies.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Playwright 1.58.2 |
| Config file | playwright.config.ts |
| Quick run command | `pnpm exec playwright test --grep blog` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map

This is a polish pass with no new v1 requirements. Existing blog E2E tests in the baseline cover smoke-level correctness. Polish changes (typography, layout) are visual and require human QA rather than automated test assertions.

| Behavior | Test Type | Automated? |
|----------|-----------|-----------|
| Blog listing renders cards | smoke | Existing E2E |
| Category filter pills work | functional | Existing E2E |
| Blog detail renders article content | smoke | Existing E2E |
| Featured card horizontal layout | visual | Manual QA |
| Editorial typography spacing | visual | Manual QA |
| Related products render | smoke | Manual QA (no existing test) |
| Reading progress bar | functional | Manual QA |

### Wave 0 Gaps
None — existing test infrastructure covers smoke-level correctness. Polish changes are visual-only and require human verification, not new automated tests.

## Sources

### Primary (HIGH confidence)
- Direct code audit: `src/components/blog/blog-grid.tsx`, `src/app/[locale]/(site)/blog/[slug]/page.tsx`, `src/components/shared/portable-text.tsx`
- Direct schema audit: `src/sanity/schemas/blog-post.ts`, `src/sanity/schemas/blog-post-translation.ts`
- Direct query audit: `src/sanity/lib/queries.ts` BLOG_POSTS_QUERY, BLOG_POST_BY_SLUG_QUERY
- Project CLAUDE.md and DESIGN.md — conventions, constraints, aesthetic direction

### Secondary (MEDIUM confidence)
- Phase 10/11/12 patterns for consistent polish approach across product pages
- REQUIREMENTS.md — confirms BLOG-01 through BLOG-06 are Phase 8 scope (already done or pending Phase 8), this phase is polish-only

## Metadata

**Confidence breakdown:**
- Current page state: HIGH — full code audit
- Polish recommendations: HIGH — grounded in actual code gaps
- Architecture patterns: HIGH — established project conventions

**Research date:** 2026-04-02
**Valid until:** 2026-05-02 (stable stack)
