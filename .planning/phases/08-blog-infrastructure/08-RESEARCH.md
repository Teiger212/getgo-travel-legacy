# Phase 8: Blog Infrastructure - Research

**Researched:** 2026-03-31
**Domain:** Next.js App Router blog — category/region filtering, reading time, JSON-LD, seed scripting
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** No blog posts exist in Sanity yet — schema is in place but empty
- **D-02:** Create a seed script to generate 5-10 sample blog posts with categories, regions, and authors for development/testing
- **D-03:** Horizontal pill tabs for filtering — categories as primary row, region as optional secondary row
- **D-04:** Travel-focused category set: Destinations, Travel Tips, Food & Culture, Cruise Guides, Itineraries
- **D-05:** Region filter links from explore map should route to `/blog?region=X`
- **D-06:** Rich editorial cards: featured image, category badge, title, excerpt, author name + avatar, date, reading time
- **D-07:** Reading time computed at render time (word count / 200, rounded) — not stored in CMS

### Claude's Discretion
- Blog card grid layout (2-col, 3-col, responsive) — follow existing tour/cruise grid patterns
- Empty state messaging and illustration
- Reading time display format (e.g., "5 min read")
- JSON-LD field mapping for BlogPosting schema

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

---

## Summary

Phase 8 completes the blog feature surface. The schema (parent `blogPost` + child `blogPostTranslation`) is fully in place from Phase 6. Queries, types, and page components already exist. The work is additive: wire category/region filter UI, compute reading time at render, add JSON-LD to the detail page, fix the static-to-dynamic rendering error (Plan 7.0), and seed sample content for development.

The most important architectural finding: **all the machinery already exists**. `generateArticleJsonLd()` in `structured-data.ts` is already called from `blog/[slug]/page.tsx`. `BLOG_POSTS_QUERY` already fetches `readTime` from the child doc, but D-07 overrides this to compute at render time instead. The blog listing page already renders category badges and shows `readTime` from the query — the task is to add the filter pill UI on top of the existing grid and switch reading time to computed.

The static-to-dynamic rendering error (tracked since Phase 3, `e2e/smoke.spec.ts` skipped test) stems from `draftMode()` being called inside `sanityFetch` when there are zero blog slugs in `generateStaticParams`. This is resolved by making the blog detail page fully dynamic (`export const dynamic = "force-dynamic"`) or by seeding content first so `generateStaticParams` returns at least one slug.

**Primary recommendation:** Execute plans in this order: 7.0 (rendering fix) → seed script → category/region filter UI → reading time computation → JSON-LD wire-up. Each step unblocks the next.

---

## Project Constraints (from CLAUDE.md)

| Constraint | Detail |
|------------|--------|
| i18n imports | Use `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` — never `next/link` / `next/navigation` |
| `setRequestLocale` | Every page component must call it before rendering |
| Metadata export | Must be `export async function generateMetadata()`, never `export const metadata` |
| `generateStaticParams` | Must cross-product locales × slugs |
| Translation keys | Must exist in all 5 locale files (`en`, `vi`, `zh`, `ko`, `ja`) |
| Sanity types | Prefixed with `Sanity` (e.g., `SanityBlogPost`) |
| `import type` | Required for type-only imports (Biome enforces) |
| No dark mode | No `dark:` variants anywhere |
| Content | "Ha Long" (two words), "travelers/guests" not "tourists/customers" |
| Code quality gate | `pnpm exec tsc --noEmit` + `biome check --write` before commit |
| Light mode only | No dark mode classes or `dark:` variants |

---

## Standard Stack

All libraries already installed. No new dependencies required for this phase.

### Core (already in project)

| Library | Version | Purpose | Notes |
|---------|---------|---------|-------|
| next-intl | 4.8.3 | i18n, `useSearchParams` via hook | Filter pill tabs need Suspense boundary |
| Framer Motion | 12.36.0 | StaggerChildren/StaggerItem for grid animations | Already used in blog listing |
| shadcn/ui (Badge, Card, Button) | current | Filter pills, blog cards | Already imported in blog/page.tsx |
| next-seo (JsonLdScript) | 7.2.0 | JSON-LD injection | Already used in blog detail page |
| next-sanity (defineQuery) | current | GROQ TypeGen | Queries already defined |
| tsx | 4.21.0 | Runs seed script | Already used for all scripts/ |
| dotenv | current | Env vars in seed script | Already used in seed-homepage-data.ts |

### No New Dependencies

This phase requires zero new npm installs. All needed libraries are present.

---

## Architecture Patterns

### Existing Blog Component Layout

```
src/
├── app/[locale]/(site)/blog/
│   ├── page.tsx                  — blog listing (server component, already exists)
│   └── [slug]/page.tsx           — blog detail (server component, already exists)
├── components/
│   └── blog/                     — TO CREATE
│       ├── blog-filter-bar.tsx   — "use client", horizontal pill tabs
│       └── blog-grid.tsx         — "use client", filtered grid (Suspense-wrapped)
├── sanity/lib/
│   ├── queries.ts                — ADD: filtered blog queries
│   └── fetch.ts                  — no changes needed
└── scripts/
    └── seed-blog-posts.ts        — TO CREATE
```

### Pattern 1: URL-Driven Filter Tabs (pill tabs)

The tour-grid.tsx pattern is the established project model. Blog filtering is simpler (no sort, no price) — category and optional region. Use `useSearchParams` from `next/navigation` (permitted exception per STATE.md Phase 3 note — `useSearchParams` is not in `@/i18n/navigation`). Wrap in `Suspense` on the page.

**Established pattern for URL-driven filters:**

```typescript
// Source: src/components/tour/tour-grid.tsx (existing)
"use client"
import { useSearchParams } from "next/navigation"
import { useRouter, usePathname } from "@/i18n/navigation"

// Filter reads from URL: ?category=travel-tips&region=hanoi
const searchParams = useSearchParams()
const category = searchParams.get("category")
const region = searchParams.get("region")

// Navigate on pill click — no page reload
router.replace(`${pathname}?category=${value}`, { scroll: false })
```

```typescript
// Suspense wrapper on page.tsx (required — useSearchParams CSR bailout)
// Source: src/app/[locale]/(site)/blog/page.tsx pattern to add
<Suspense fallback={<BlogFilterSkeleton />}>
  <BlogGrid posts={posts} />
</Suspense>
```

**Key difference from tour grid:** Blog filtering happens client-side on already-fetched posts (no server refetch). Tours use server-side paginated queries. Blog grid is small enough to filter in the browser.

### Pattern 2: Reading Time Computation

D-07: computed at render from word count, not CMS-stored. The `blogPostTranslation` schema has a `readTime` field but D-07 overrides it. Two options for implementation:

**Option A — Compute from body (block content word count):**

```typescript
// Utility function (src/lib/reading-time.ts)
function countBlockContentWords(body: PortableTextBlock[]): number {
  return body.reduce((count, block) => {
    if (block._type !== "block" || !block.children) return count
    return count + block.children
      .map((c) => (c.text ?? "").split(/\s+/).filter(Boolean).length)
      .reduce((a, b) => a + b, 0)
  }, 0)
}

export function computeReadingTime(body: PortableTextBlock[]): string {
  const words = countBlockContentWords(body)
  const minutes = Math.max(1, Math.round(words / 200))
  return `${minutes} min read`
}
```

**Option B — Compute from excerpt (for list view only):**

On the listing page, body is not fetched (only `excerpt`). Use excerpt word count as a rough proxy for the card display. On the detail page, compute from full body.

**Recommendation:** Compute from body on detail page, from excerpt on list cards. This matches D-07 (render-time computation) without fetching full body on the listing page.

### Pattern 3: Static-to-Dynamic Rendering Fix (Plan 7.0)

**Root cause:** `sanityFetch` calls `draftMode()` (a dynamic API). When `generateStaticParams` returns 0 slugs (no blog posts), Next.js has no pre-rendered pages. At runtime, when a request comes in, Next.js tries to render a page that was supposed to be static but hits a dynamic API — throwing the "static to dynamic at runtime" error.

**Fix — add `export const dynamic = "force-dynamic"` to blog/[slug]/page.tsx:**

```typescript
// Source: Next.js App Router docs — force-dynamic prevents static generation
export const dynamic = "force-dynamic"
```

This tells Next.js to always SSR the blog detail page. Once blog posts are seeded (and `generateStaticParams` returns slugs), this can be removed in favour of ISR — but for Phase 8, force-dynamic is the clean fix.

**Alternative:** Seed content first, then `generateStaticParams` returns slugs and Next.js pre-renders them — the error goes away without code changes. But the seed script is also part of this phase, and the fix order matters.

**Correct order:** Fix the rendering error first (Plan 7.0), then seed content.

### Pattern 4: Seed Script

Follow the exact pattern from `scripts/seed-homepage-data.ts`:
- `createClient` from `next-sanity` with `dotenv.config({ path: ".env.local" })`
- `client.transaction()` with `createOrReplace()` for all documents
- Parent `blogPost` docs + child `blogPostTranslation` docs (one per locale = 5 translations per post)
- `blogAuthor` parent docs + author content (reuse if team members exist)

**Schema fields to populate:**
- `blogPost`: `_id`, `_type: "blogPost"`, `internalName`, `slug.current`, `author` (ref), `category`, `publishedAt`, `featured`, `featuredImage`
- `blogPostTranslation`: `_id`, `_type: "blogPostTranslation"`, `blogPost` (ref), `language`, `title`, `excerpt`, `body` (blockContent), `readTime` (optional — kept for Studio override use)

**Categories to cover in seed data (D-04):**

Note: D-04 specifies "Destinations, Travel Tips, Food & Culture, Cruise Guides, Itineraries" but the existing Sanity schema uses different slugs:
- `travel-tips`, `destination-guides`, `cruise-reviews`, `culture-history`, `food-drink`, `planning-logistics`

The existing translation keys in `en.json` match the schema slugs. D-04's category names map to:
- "Destinations" → `destination-guides`
- "Travel Tips" → `travel-tips`
- "Food & Culture" → `food-drink` / `culture-history`
- "Cruise Guides" → `cruise-reviews`
- "Itineraries" → `planning-logistics`

**Decision for planner:** Either align the seed with existing schema slugs (no schema change needed) or add new schema values for "itineraries" and "food-culture". The simpler path is using the existing schema — the existing i18n keys already cover all categories.

### Pattern 5: Category/Region Filter Query

To support server-side filtered queries (for potential future use or initial load optimization), add filtered GROQ variants to `queries.ts`. For Phase 8, client-side filtering on pre-fetched posts is simpler and sufficient.

**Blog listing query already fetches all needed fields:**

```groq
// Existing BLOG_POSTS_QUERY already returns: _id, slug, featuredImage, featuredImageLqip,
// publishedAt, category, featured, author{...}, title, excerpt, readTime
// No query changes needed for client-side filtering.
```

**For region filtering via URL (?region=X from explore map):**

The `blogPost` schema does NOT have a `regions` field. Region filtering on blog posts requires either:
1. Add `regions` field to `blogPost` schema (simple string array, mirrors tour schema)
2. Tag posts by region in translations
3. Derive region from `category` (not accurate)

**Recommendation:** Add `regions` field to `blogPost` schema (same pattern as `tour` schema). Client-side filter by `post.regions?.includes(selectedRegion)`.

### Anti-Patterns to Avoid

- **Fetching full body on listing page:** `BLOG_POSTS_QUERY` intentionally omits `body`. Don't add it — increases payload for all posts.
- **Server-side re-query on filter change:** Client-side filtering is correct for blog (small dataset). Don't replicate the tour server-action pattern.
- **Reading time stored in CMS only:** D-07 specifies computed at render. Keep `readTime` field in schema as optional override but compute in code.
- **useSearchParams without Suspense:** CSR bailout crashes static pages. Always wrap the filter component in `<Suspense>`.
- **Missing Suspense on blog/[slug]/page.tsx:** After the `force-dynamic` fix, ensure the page is not accidentally made static again.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| URL state management | Custom URL parser | `useSearchParams` + `router.replace` | Established project pattern (tour-grid.tsx) |
| Reading time | Third-party library | Simple word-count util (6 lines) | No dependency needed for 200wpm formula |
| Block content text extraction | Custom traversal | Simple `_type == "block"` filter | Portable Text structure is shallow — only one level of nesting needed |
| JSON-LD injection | Custom script tag | `JsonLdScript` from next-seo | Already used on blog/[slug]/page.tsx |
| Seed transaction | Individual creates | `client.transaction()` | Atomic — established pattern in seed-homepage-data.ts |

---

## Common Pitfalls

### Pitfall 1: Static-to-Dynamic at Runtime (Plan 7.0)
**What goes wrong:** Blog detail page (`/blog/[slug]`) throws "Error: Route ... used `headers()` or similar ... was statically generated" when no slugs are pre-rendered.
**Why it happens:** `sanityFetch` calls `draftMode()` unconditionally; Next.js marks pages calling dynamic APIs as dynamic, but SSG pages with 0 pre-rendered paths hit this at request time.
**How to avoid:** Add `export const dynamic = "force-dynamic"` to `blog/[slug]/page.tsx` before seeding. Remove after content volume justifies ISR.
**Warning signs:** The skipped test in `e2e/smoke.spec.ts` ("blog post page loads via navigation") — re-enable after this fix.

### Pitfall 2: Category Slug Mismatch Between CONTEXT.md D-04 and Schema
**What goes wrong:** D-04 names categories as "Destinations, Travel Tips, Food & Culture, Cruise Guides, Itineraries" but the `blogPost` schema uses slugs `destination-guides`, `travel-tips`, `food-drink`, `culture-history`, `planning-logistics`.
**Why it happens:** Context was written with user-facing names, schema was built with slug values.
**How to avoid:** Map D-04 labels to existing schema slugs. If "Itineraries" must be a distinct category, add it to the schema (`itineraries` slug) and i18n files. Don't rename existing slugs — that would break existing content.

### Pitfall 3: Missing `regions` Field on blogPost Schema
**What goes wrong:** D-05 says explore map region links route to `/blog?region=X` but `blogPost` has no `regions` field.
**Why it happens:** Feature dependency not visible from the schema alone.
**How to avoid:** Add `regions` field to `blog-post.ts` schema (string array, same validation pattern as tour). Update `BLOG_POSTS_QUERY` to include `regions`. Run `pnpm typegen` after schema change.

### Pitfall 4: `useSearchParams` without Suspense Boundary
**What goes wrong:** Page throws error or becomes fully client-side rendered.
**Why it happens:** `useSearchParams` is a CSR bailout hook — requires Suspense in static routes.
**How to avoid:** Wrap `BlogGrid` (the client component using `useSearchParams`) in `<Suspense>` on the server component `blog/page.tsx`. Already done for tour grid (see `TourGrid` → `TourGridInner` pattern).
**Warning signs:** TypeScript doesn't catch this; only manifests at runtime.

### Pitfall 5: Forgetting TypeGen After Schema Changes
**What goes wrong:** `types.generated.ts` out of sync; TypeScript errors or missing fields on `SanityBlogPost`.
**Why it happens:** Schema changes don't auto-regenerate types.
**How to avoid:** Run `pnpm typegen` immediately after any schema change. Check `types.ts` `SanityBlogPostListItem` type extraction still works.

### Pitfall 6: 5 Locale Files for New i18n Keys
**What goes wrong:** Missing translation keys throw at runtime for non-English locales.
**Why it happens:** Easy to add to `en.json` and forget the other 4.
**How to avoid:** Any new translation namespace keys (category slugs, filter labels, empty state copy) must be added to `en.json`, `vi.json`, `zh.json`, `ko.json`, `ja.json`.

### Pitfall 7: Seed Script Requires SANITY_API_TOKEN Write Permission
**What goes wrong:** Seed script runs but creates 0 documents; silent failure if token is read-only.
**Why it happens:** CDN-read tokens can't write.
**How to avoid:** Use the same `SANITY_API_TOKEN` that other scripts use (`scripts/seed-homepage-data.ts` pattern). Verify token has write access.

---

## Code Examples

### Existing Reading Time Field in Translation Schema

```typescript
// Source: src/sanity/schemas/blog-post-translation.ts (existing, line 42-47)
defineField({
  name: "readTime",
  title: "Read Time",
  type: "string",
  description: 'e.g. "8 min read"',
  group: "content",
}),
```

The field exists but D-07 says compute at render time. Keep the field (Studio editors can override) but compute as fallback.

### Existing BLOG_POSTS_QUERY (already fetches needed fields)

```typescript
// Source: src/sanity/lib/queries.ts (existing, lines 92-105)
export const BLOG_POSTS_QUERY =
  defineQuery(`*[_type == "blogPost"] | order(featured desc, publishedAt desc) {
  _id, "slug": slug.current, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip,
  publishedAt, category, featured,
  "author": author->{ name, "slug": slug.current, photo, "photoLqip": photo.asset->metadata.lqip, "sameAs": socialLinks[].url },
  ...coalesce(
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == $language][0] { title, excerpt, readTime },
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == "en"][0] { title, excerpt, readTime },
    { "title": internalName }
  )
}`)
// Add `regions` to parent fields after schema update
```

### Existing Article JSON-LD (already wired on detail page)

```typescript
// Source: src/app/[locale]/(site)/blog/[slug]/page.tsx (existing, lines 126-146)
<JsonLdScript
  data={buildJsonLdGraph(
    generateArticleJsonLd({
      title: typedPost.title,
      description: typedPost.excerpt ?? undefined,
      url: ...,
      locale,
      datePublished: typedPost.publishedAt ?? undefined,
      dateModified: typedPost._updatedAt,
      authorName: author?.name ?? "GetGo Travel",
      imageUrl: imageUrl ?? undefined,
      articleSection: typedPost.category ?? undefined,
      authorSameAs: (author?.sameAs?.filter(Boolean) as string[]) ?? undefined,
    }),
  )}
  scriptKey="graph"
/>
```

JSON-LD is already implemented on the detail page. Plan 7.2 should verify the output is correct (validate against Google Rich Results Test), not re-implement.

### Seed Script Pattern (replicate from existing)

```typescript
// Source: scripts/seed-homepage-data.ts (existing, lines 9-15)
import { createClient } from "next-sanity"
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN!,
  useCdn: false,
})
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Static blog detail page | Will need `force-dynamic` or seeded content | Phase 8 | Resolves smoke test skip |
| readTime from CMS only | Computed at render (D-07) | Phase 8 | More reliable, always present |
| No blog filtering | Horizontal pill tabs | Phase 8 | Users can find posts by category/region |
| No blog seed data | 5-10 sample posts via seed script | Phase 8 | Enables E2E testing |

---

## Open Questions

1. **Category slug alignment**
   - What we know: D-04 specifies "Destinations, Travel Tips, Food & Culture, Cruise Guides, Itineraries" but schema has different slugs
   - What's unclear: Whether "Itineraries" should be a new schema category or map to `planning-logistics`
   - Recommendation: Add `itineraries` as a new schema option. Map "Food & Culture" to `food-drink` (broader). Keep existing slugs unchanged.

2. **Author for seed posts**
   - What we know: `blogPost.author` references `blogAuthor` docs; no authors exist in Sanity
   - What's unclear: Whether to seed a fake author or reference existing `teamMember` data
   - Recommendation: Seed 1-2 `blogAuthor` documents as part of the seed script (separate from `teamMember`)

3. **Region filter when blog posts have no region data**
   - What we know: Explore map links to `/blog?region=X`; blog schema has no `regions` field yet
   - What's unclear: Should region pills only appear when posts exist for that region?
   - Recommendation: Show all region pills if any posts have regions set; hide the region row entirely if no posts have regions

---

## Environment Availability

Step 2.6: SKIPPED for library/tool dependencies (all already installed). Sanity API credentials are already present — seed script uses the same `.env.local` pattern as all other scripts.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Playwright 1.58.2 |
| Config file | `playwright.config.ts` |
| Quick run command | `pnpm exec playwright test e2e/smoke.spec.ts --project="Desktop Chrome"` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map

| Behavior | Test Type | Automated Command | File Exists? |
|----------|-----------|-------------------|-------------|
| Blog listing page loads without errors | smoke | `pnpm exec playwright test e2e/smoke.spec.ts -g "blog listing"` | ✅ (existing) |
| Blog detail page loads after seed | smoke | Re-enable skipped test in smoke.spec.ts | ✅ (skipped, re-enable) |
| Category filter pill renders and filters grid | E2E | `pnpm exec playwright test e2e/blog-filters.spec.ts` | ❌ Wave 0 |
| Region filter URL (?region=X) pre-selects pill | E2E | `pnpm exec playwright test e2e/blog-filters.spec.ts` | ❌ Wave 0 |
| Reading time shows on blog cards | E2E | `pnpm exec playwright test e2e/blog-filters.spec.ts` | ❌ Wave 0 |
| JSON-LD Article schema present on detail page | E2E | `pnpm exec playwright test e2e/seo.spec.ts` | ✅ (may need extension) |

### Sampling Rate
- **Per task commit:** `pnpm exec playwright test e2e/smoke.spec.ts --project="Desktop Chrome"`
- **Per wave merge:** `pnpm exec playwright test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `e2e/blog-filters.spec.ts` — covers category pill filtering, region pre-select from URL, reading time display, empty state
- [ ] Re-enable skipped test in `e2e/smoke.spec.ts` — "blog post page loads via navigation" (after Plan 7.0 fix + seed)

---

## Sources

### Primary (HIGH confidence)
- `src/sanity/schemas/blog-post.ts` — actual schema fields, category slugs
- `src/sanity/schemas/blog-post-translation.ts` — translation fields including readTime
- `src/sanity/lib/queries.ts` — existing BLOG_POSTS_QUERY, BLOG_POST_BY_SLUG_QUERY
- `src/app/[locale]/(site)/blog/page.tsx` — current listing page implementation
- `src/app/[locale]/(site)/blog/[slug]/page.tsx` — detail page with existing JSON-LD
- `src/lib/structured-data.ts` — generateArticleJsonLd() signature and output
- `src/components/tour/tour-grid.tsx` — URL-driven filter pattern to replicate
- `scripts/seed-homepage-data.ts` — seed pattern to replicate
- `e2e/smoke.spec.ts` — skipped blog test with root cause comment
- `.planning/phases/08-blog-infrastructure/08-CONTEXT.md` — locked decisions

### Secondary (MEDIUM confidence)
- `~/.claude/skills/next-best-practices/suspense-boundaries.md` — useSearchParams Suspense requirement
- `~/.claude/skills/sanity-best-practices/references/groq.md` — defineQuery patterns

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries are already in the project
- Architecture patterns: HIGH — directly derived from existing codebase code
- Pitfalls: HIGH — all identified from actual code inspection and the tracked smoke test skip
- JSON-LD: HIGH — already implemented; phase is verification + potential `wordCount` field addition
- Category slug mapping: MEDIUM — D-04 label names vs schema slugs need explicit planner decision

**Research date:** 2026-03-31
**Valid until:** 2026-04-30 (stable stack, no external dependencies)
