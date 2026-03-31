# Phase 8: Blog Infrastructure - Context

**Gathered:** 2026-03-31
**Status:** Ready for planning

<domain>
## Phase Boundary

Blog feature completeness: categories, region filtering, reading time, JSON-LD structured data, empty states, and rendering fixes. Builds on the parent+child blog schema from Phase 5+6.

</domain>

<decisions>
## Implementation Decisions

### Content Status
- **D-01:** No blog posts exist in Sanity yet — schema is in place but empty
- **D-02:** Create a seed script to generate 5-10 sample blog posts with categories, regions, and authors for development/testing

### Category & Region Filtering
- **D-03:** Horizontal pill tabs for filtering — categories as primary row, region as optional secondary row
- **D-04:** Travel-focused category set: Destinations, Travel Tips, Food & Culture, Cruise Guides, Itineraries
- **D-05:** Region filter links from explore map should route to `/blog?region=X`

### Blog Card Metadata
- **D-06:** Rich editorial cards: featured image, category badge, title, excerpt, author name + avatar, date, reading time
- **D-07:** Reading time computed at render time (word count / 200, rounded) — not stored in CMS

### Claude's Discretion
- Blog card grid layout (2-col, 3-col, responsive) — follow existing tour/cruise grid patterns
- Empty state messaging and illustration
- Reading time display format (e.g., "5 min read")
- JSON-LD field mapping for BlogPosting schema

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Blog Schema
- `src/sanity/schemas/blog-post.ts` — Parent blog post schema
- `src/sanity/schemas/blog-post-translation.ts` — Translation child schema
- `src/sanity/schemas/blog-author.ts` — Author schema

### Blog Pages
- `src/app/[locale]/(site)/blog/page.tsx` — Blog listing page
- `src/app/[locale]/(site)/blog/[slug]/page.tsx` — Blog detail page

### Queries & Data
- `src/sanity/lib/queries.ts` — BLOG_POSTS_QUERY, BLOG_POST_BY_SLUG_QUERY, BLOG_SLUGS_QUERY

### Patterns to Reuse
- `src/components/shared/listing-page-layout.tsx` — Shared listing layout
- `src/components/tour/tour-grid.tsx` — Region filter pattern (pill tabs)
- `src/lib/structured-data.ts` — `generateArticleJsonLd()` already exists

### Design
- `docs/DESIGN.md` — Editorial + Organic aesthetic, brand personality

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ListingPageLayout` — shared listing page wrapper with breadcrumbs + header
- `EmptyState` component — already wired into cruise/tour grids
- `generateArticleJsonLd()` — Article JSON-LD generator in structured-data.ts (tested)
- `ProductCard` / `StaggerGrid` — card patterns for grid display
- Tour region filter pattern — horizontal pill tabs in tour-grid.tsx

### Established Patterns
- Sanity parent+child translation schema (coalesce fallback in GROQ)
- `sanityFetch` with tags for ISR revalidation
- `generateStaticParams` cross-product locales x slugs

### Integration Points
- Explore map region deep-links → `/blog?region=X`
- Nav already has Blog link
- ISR webhook revalidation via `/api/revalidate?tag=blog`

</code_context>

<specifics>
## Specific Ideas

- Categories: Destinations, Travel Tips, Food & Culture, Cruise Guides, Itineraries
- Seed script should create posts across multiple categories and regions for testing
- Rich cards should have an editorial magazine feel (per DESIGN.md aesthetic)

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 08-blog-infrastructure*
*Context gathered: 2026-03-31*
