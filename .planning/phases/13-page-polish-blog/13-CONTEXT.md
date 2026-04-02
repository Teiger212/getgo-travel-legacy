# Phase 13: Page Polish: Blog - Context

**Gathered:** 2026-04-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Full blog page polish: reading experience, typography, content presentation, contextual catalog links, blog card differentiation, mobile optimization. Covers `/blog` (listing) and `/blog/[slug]` (detail). Elevates from generic blog template to editorial travel magazine feel.

</domain>

<decisions>
## Implementation Decisions

### Contextual Catalog Links (CTA)
- **D-01:** Replace generic hardcoded `CtaSection` at end of blog posts with contextual editorial CTA based on `category` + `regions`
- **D-02:** Cruise posts (`category === "cruise-reviews"`) → link to `/cruises` (unfiltered)
- **D-03:** Tour/region posts (`regions` present) → link to `/tours?region={regions.join(",")}`  (multi-region supported)
- **D-04:** Both category + regions → show both links
- **D-05:** No product cards — catalog links only, no individual `relatedProducts` rendering
- **D-06:** Add `regions` to `BLOG_POST_BY_SLUG_QUERY` projection (currently missing from detail query)
- **D-07:** Warm editorial tone — category-templated copy that feels like a friend's recommendation, not a button. One template per category, not per post.
- **D-08:** Inline editorial visual treatment — no box, no SectionHeader. Sentence-form copy with underlined links, flush in article column like a magazine sign-off.
- **D-09:** Fallback (no category/region match) → `/tours` + `/contact` (not `/cruises`)

### PortableText Typography
- **D-10:** Body text: `text-lg` (18px, semantic Tailwind class) with `leading-[1.8]`, `mb-6`. No magic numbers like `text-[17px]`.
- **D-11:** Prose width: `max-w-[65ch]` constraint for optimal reading line-length
- **D-12:** Heading hierarchy: editorial scale — `3xl/2xl`, `font-bold`, `tracking-tight`, generous top margins (`mt-12`/`mt-8`)
- **D-13:** Blockquotes: pull-quote style with subtle emerald-bay left border (thin, 2px not 4px) + large italic text (`text-xl`). No golden-hour accent — avoids kitsch.
- **D-14:** Inline images: full-bleed breakout with negative margins for editorial rhythm
- **D-15:** No drop-cap — breaks on CJK locales (zh, ko, ja)

### Blog Card Differentiation
- **D-16:** Hero-first pattern: first/featured post gets cinematic hero treatment — flush full-bleed image, overlay title, wide col-span, distinct aspect ratio. The grid already stubs `col-span-2` on index 0 — upgrade it visually.
- **D-17:** Remaining cards stay as clean uniform cards (no category color accents needed)

### Mobile Reading Experience
- **D-18:** Prose width: `max-w-2xl` (42rem) for body text on tablet/desktop, with image breakout to wider
- **D-19:** Responsive font: `text-base` (16px) mobile, `text-lg` (18px) on `sm:` breakpoint
- **D-20:** Hero image: full-bleed on mobile (`-mx-4 sm:mx-0`)
- **D-21:** Reading progress bar: thin sticky bar at top of viewport for scroll progress — new client component
- **D-22:** No back-to-top button — native scroll gestures, content over chrome

### Article Header Layout
- **D-23:** Hero image first (full-width above fold), then metadata below
- **D-24:** Category badge above title — sets context before headline
- **D-25:** Author: block layout (avatar + name + credentials), not inline
- **D-26:** Reading time format: "5 min read" (industry standard, scannable)
- **D-27:** Date format: absolute ("March 28, 2026") — travel content ages, relative misleads returning visitors

### Claude's Discretion
- Editorial CTA copy per category (exact wording)
- Hero card aspect ratio (3:1 cinematic or similar)
- Progress bar color and thickness
- Image breakout margins on different breakpoints
- Author credentials display (full bio snippet vs short credential line)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Blog Pages
- `src/app/[locale]/(site)/blog/page.tsx` — Blog listing page
- `src/app/[locale]/(site)/blog/[slug]/page.tsx` — Blog detail page

### Blog Components
- `src/components/shared/cta-section.tsx` — Current CTA component (being replaced with inline editorial)
- `src/components/portable-text.tsx` — PortableText renderer (typography upgrade target)

### Queries & Schema
- `src/sanity/lib/queries.ts` — `BLOG_POST_BY_SLUG_QUERY` (needs `regions` added), `BLOG_POSTS_QUERY`
- `src/sanity/schemas/blog-post.ts` — Blog post schema with `category`, `regions`, `relatedProducts`

### Prior Phase Context
- `.planning/phases/13-page-polish-blog/13-DECISIONS.md` — Original narrower scope decisions (contextual CTAs only)
- `.planning/phases/13-page-polish-blog/13-SCOPE-RESEARCH.md` — Research on available fields and filter params
- `.planning/phases/08-blog-infrastructure/08-CONTEXT.md` — Blog infrastructure decisions (Phase 8)

### Design
- `docs/DESIGN.md` — Editorial + Organic aesthetic, anti-AI-slop checklist, brand personality

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `CtaSection` component — props-driven, can be reused for fallback but inline editorial replaces it for contextual CTAs
- `StaggerGrid` — existing grid wrapper for blog listing
- Blog grid already stubs `col-span-2` on first card — upgrade to cinematic hero
- `SectionHeader` — used by current CTA, not needed for inline editorial approach

### Established Patterns
- Sanity parent+child translation schema with `coalesce()` fallback
- `sanityFetch` with tags for ISR revalidation
- `generateStaticParams` cross-product locales x slugs
- Tour grid filter pattern (horizontal pill tabs) — blog listing already uses this

### Integration Points
- `BLOG_POST_BY_SLUG_QUERY` needs `regions` added to projection
- Blog detail page currently imports `CtaSection` — replace with new inline editorial component
- New reading progress bar component needs to be a client component (scroll listener)
- Translation strings needed for category-templated CTA copy (5 locales)

</code_context>

<specifics>
## Specific Ideas

- CTA copy should feel like a friend's recommendation, not a sales push — matches "knowledgeable local friend" brand
- Blockquote accent must be subtle (thin emerald border, not golden-hour) — user flagged golden-hour as kitsch
- Use semantic Tailwind classes (`text-lg`) not arbitrary values (`text-[17px]`) for typography
- Progress bar adds value for longer articles — user wants it despite "content over chrome" principle
- Hero-first blog card should feel cinematic and distinct, not just wider

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 13-page-polish-blog*
*Context gathered: 2026-04-02*
