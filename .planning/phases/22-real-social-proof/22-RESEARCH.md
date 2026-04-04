# Phase 22: Real Social Proof - Research

**Researched:** 2026-04-04
**Domain:** Sanity CMS schema design, testimonial component refactor, platform badge display
**Confidence:** HIGH

## Summary

This phase replaces the existing `testimonial` + `testimonialTranslation` parent+child schema with a new `externalReview` document type that adds platform source, review date, and platform URL. Reviews are manually entered by staff in Sanity Studio — no API integrations, no scraping. The `TestimonialsSection` client component is upgraded to display platform badges (TripAdvisor, Google) alongside each review card and an aggregate score summary in the section header.

The core decision is **extend vs. new type**. Given that external reviews are structurally different from internal testimonials (they have a platform source, a review date, a canonical URL, and are not translated), a new `externalReview` document type is cleaner. The existing `testimonial` schema and query remain intact as a fallback or for future internal quotes.

The component migration is straightforward: `TestimonialsSection` is currently a pure display component receiving data as props — swapping the data source requires no structural changes to the homepage `page.tsx` server component pattern.

**Primary recommendation:** Create a new `externalReview` Sanity document type (not parent+child — reviews are not translated). Add `platform`, `reviewDate`, `platformUrl` fields. Update GROQ query. Refactor `TestimonialsSection` to accept the new shape and render platform badges inline on each card. Add aggregate score display to the section header.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** TripAdvisor + Google Reviews as dual sources. The potential JV agency partner already has many TripAdvisor reviews.
- **D-02:** Manual import into Sanity — staff copies reviews with platform attribution. No automation, no API integrations, no scraping.
- **D-03:** No Reviewshake, Birdeye, or other paid aggregation tools. No Apify scrapers. Keep it simple.
- **D-04:** Homepage only — upgrade existing TestimonialsSection with real reviews + platform badges (TripAdvisor owl, Google G logo).
- **D-05:** No dedicated reviews page. No per-product reviews on cruise/tour detail pages (defer to future phase).
- **D-06:** Show aggregate score with platform badges (e.g., "4.8 on Google · 4.9 on TripAdvisor") in the testimonials section header.
- **D-07:** Reviews stored in Sanity — extend existing testimonial schema (or create new `externalReview` type) with fields for: platform source, reviewer name, rating, review text, review date, platform URL.
- **D-08:** No cron jobs, no API sync, no client-side widgets. Staff manually adds reviews to Sanity CMS.
- **D-09:** Reviews are SEO-indexable server-rendered content (not iframes or widgets).
- **D-10:** Auto-filter 4+ stars only. Reviews below 4 stars are not imported.
- **D-11:** Platform attribution required on every review — show source platform icon/name alongside review.

### Claude's Discretion
- Sanity schema design (extend existing `testimonial` or new `externalReview` type)
- TestimonialsSection component refactor to support platform badges
- Aggregate score display design
- Platform logo/icon implementation (SVG badges)

### Deferred Ideas (OUT OF SCOPE)
- Per-product reviews on cruise/tour detail pages — show cruise-specific or tour-specific reviews. Separate phase.
- Automated review sync — Reviewshake ($29/mo) or Apify cron for hands-free import. Add when review volume justifies automation.
- Instagram UGC — tagged travel photos from real travelers. API landscape unstable. Revisit later.
- Review response display — show agency responses to reviews. Add when there are enough reviews.
- TripAdvisor Content API — official access if partnership materializes. Blocks on formal approval process.
</user_constraints>

## Standard Stack

### Core (no new dependencies needed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Sanity v3 | 5.16.0 | CMS schema + Studio | Already installed |
| next-intl | 4.8.3 | i18n for UI strings in section header | Already installed |
| lucide-react | 0.577.0 | Star icon for ratings | Already installed |
| Tailwind CSS v4 | installed | Styling platform badges | Already installed |

### No New Dependencies
Platform badges (TripAdvisor owl, Google G) are static SVG assets inlined as React components — no icon library needed. External review data is plain text stored in Sanity — no SDK or widget library required.

**Installation:** None required.

## Architecture Patterns

### Recommended: New `externalReview` Document Type (Not Parent+Child)

External reviews are **not translated** — the reviewer's words are in the language they wrote them, and staff imports them as-is. Using the parent+child pattern (which exists to support 5-locale translations) would add unnecessary complexity for content that will always display in its original language.

The existing `testimonial` + `testimonialTranslation` schema stays untouched as a separate content type, giving editorial flexibility to keep curated internal quotes alongside real external reviews in future phases.

### Recommended Schema: `externalReview`

```typescript
// src/sanity/schemas/external-review.ts
import { defineField, defineType } from "sanity"

export default defineType({
  name: "externalReview",
  title: "External Review",
  type: "document",
  fields: [
    defineField({
      name: "platform",
      title: "Platform",
      type: "string",
      options: {
        list: [
          { title: "Google", value: "google" },
          { title: "TripAdvisor", value: "tripadvisor" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "reviewerName",
      title: "Reviewer Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "reviewerLocation",
      title: "Reviewer Location",
      type: "string",
      description: 'e.g. "Sydney, Australia" — optional, copy from platform if provided',
    }),
    defineField({
      name: "rating",
      title: "Rating",
      type: "number",
      description: "Must be 4 or 5 (only 4+ star reviews are imported)",
      validation: (rule) => rule.required().min(4).max(5),
    }),
    defineField({
      name: "text",
      title: "Review Text",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "reviewDate",
      title: "Review Date",
      type: "date",
      description: "Date the review was posted on the platform",
      options: { dateFormat: "YYYY-MM-DD" },
    }),
    defineField({
      name: "platformUrl",
      title: "Platform URL",
      type: "url",
      description: "Link to the original review on TripAdvisor or Google",
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      description: "Featured reviews appear in the homepage section",
      initialValue: false,
    }),
    defineField({
      name: "order",
      title: "Display Order",
      type: "number",
      description: "Lower numbers appear first",
    }),
  ],
  preview: {
    select: {
      title: "reviewerName",
      subtitle: "platform",
      rating: "rating",
    },
    prepare({ title, subtitle, rating }) {
      const stars = "★".repeat(rating ?? 0)
      return {
        title: title || "(untitled)",
        subtitle: `${subtitle?.toUpperCase() ?? ""} ${stars}`,
      }
    },
  },
})
```

### GROQ Query Pattern

```typescript
// src/sanity/lib/queries.ts — add after FEATURED_TESTIMONIALS_QUERY
export const FEATURED_EXTERNAL_REVIEWS_QUERY =
  defineQuery(`*[_type == "externalReview" && featured == true] | order(order asc, reviewerName asc) {
  _id, platform, reviewerName, reviewerLocation, rating, text, reviewDate, platformUrl
}`)

// For aggregate scores in header — separate query to keep main query simple
export const EXTERNAL_REVIEW_AGGREGATES_QUERY =
  defineQuery(`{
  "google": {
    "count": count(*[_type == "externalReview" && platform == "google" && featured == true]),
    "avg": math::avg(*[_type == "externalReview" && platform == "google" && featured == true].rating)
  },
  "tripadvisor": {
    "count": count(*[_type == "externalReview" && platform == "tripadvisor" && featured == true]),
    "avg": math::avg(*[_type == "externalReview" && platform == "tripadvisor" && featured == true].rating)
  }
}`)
```

**Note on aggregate query:** Sanity GROQ supports `math::avg()` and `count()` — this is a single round-trip. Alternatively, compute averages client-side from the reviews array (simpler, no second query). Recommendation: pass the full reviews array to the component and compute averages in the server component before passing a pre-computed aggregate summary.

### Recommended Project Structure Changes

```
src/
├── sanity/
│   ├── schemas/
│   │   └── external-review.ts          # NEW — externalReview document type
│   │   └── index.ts                    # EDIT — register externalReview
│   └── lib/
│       └── queries.ts                  # EDIT — add FEATURED_EXTERNAL_REVIEWS_QUERY
├── components/
│   ├── home/
│   │   └── testimonials-section.tsx    # EDIT — platform badges, aggregate header
│   └── shared/
│       └── platform-badge.tsx          # NEW — TripAdvisor/Google SVG badge component
├── app/[locale]/(site)/
│   └── page.tsx                        # EDIT — fetch externalReviews, pass to section
├── sanity/
│   └── types.ts                        # EDIT — add SanityExternalReview alias
└── messages/
    └── {en,vi,zh,ko,ja}.json           # EDIT — add testimonials.onPlatform etc.
```

### Component Pattern: `TestimonialsSection` Refactor

The component currently receives `testimonials: Testimonial[]` as props. The refactor:

1. Change prop type to `reviews: SanityExternalReview[]` (rename, same prop-passing pattern)
2. Add `PlatformBadge` inline on each card (bottom of `CardFooter`)
3. Replace `SectionHeader` subtitle with aggregate score line if reviews exist
4. Keep the featured/stacked layout exactly as-is — only the data shape and badge additions change

```typescript
// The section header aggregate line pattern
// e.g.: "4.8 ★ on Google  ·  4.9 ★ on TripAdvisor"
// Computed server-side, passed as a prop or computed from reviews array
```

### Platform Badge SVG Strategy

Platform logos (TripAdvisor owl, Google G) must be:
- **Self-hosted SVG** — no external image requests, no CDN dependency, no trademark API keys
- **Inline React component** — clean, typed, works with Tailwind sizing
- **Not fetched at runtime** — baked into the JS bundle as SVG JSX

Both logos are widely used and their SVG paths are freely available for attribution display. This is standard practice for "reviewed on X" attribution badges across the web.

```typescript
// src/components/shared/platform-badge.tsx
// Two named exports: <GoogleBadge /> and <TripAdvisorBadge />
// Renders: [SVG logo] + platform name text
// Size: fixed small (e.g., h-4 w-4 for icon, text-xs for name)
```

### Anti-Patterns to Avoid
- **Translation child docs for externalReview:** Reviews are not translated — don't use parent+child pattern here.
- **Embedding third-party widgets (e.g., Elfsight, Tagembed):** Violates D-09 (must be server-rendered for SEO).
- **Fetching platform SVGs from CDN at runtime:** Use self-hosted inline SVGs.
- **Putting aggregate score in `siteSettings`:** It should be computed from the reviews themselves, not manually maintained.
- **Using `"use client"` unnecessarily:** The aggregate computation belongs in the server component (homepage page.tsx), passed as a pre-computed value to the client component.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Star rating display | Custom star component | `AnimatedStars` (already exists) | Reuse existing component |
| Section title | Custom heading | `SectionHeader` (already exists) | Consistent spacing/style |
| Card layout | Custom div structure | `Card/CardContent/CardFooter` from shadcn/ui | Already used in TestimonialsSection |
| Staggered animation | Custom CSS | `StaggerChildren/StaggerItem` (already exists) | Same pattern as current section |
| Date formatting | Custom formatter | `date-fns` format() — already installed | Handles locale-aware date display |

## Common Pitfalls

### Pitfall 1: Using Parent+Child for ExternalReview
**What goes wrong:** Applying the `testimonialTranslation` child pattern to external reviews, requiring 5 child docs per review and a coalesce query.
**Why it happens:** Every other content type in this project uses parent+child for localization.
**How to avoid:** External reviews are source-language content — the reviewer's text is not translated. A flat single-document type is correct.
**Warning signs:** If you see `externalReviewTranslation` in the schema, it's wrong.

### Pitfall 2: `math::avg()` Returning null on Empty Sets
**What goes wrong:** GROQ's `math::avg()` returns `null` when the array is empty, causing aggregate display to break before any reviews are entered.
**Why it happens:** First-run state with no published featured reviews.
**How to avoid:** Null-check the aggregate values in the component. Alternatively, compute averages from the reviews array in TypeScript (simpler, handles empty gracefully with standard JS logic).

### Pitfall 3: TestimonialsSection is "use client" — Server Data Must Be Pre-Fetched
**What goes wrong:** Trying to fetch reviews inside the client component or passing a server action.
**Why it happens:** `TestimonialsSection` is a client component (uses `useTranslations`).
**How to avoid:** All Sanity fetching stays in the server component (`page.tsx`). Pass data as props, same as the current testimonials pattern. Aggregate computation also happens server-side before passing.

### Pitfall 4: Platform Badge SVG Trademark Risk
**What goes wrong:** Reproducing the TripAdvisor or Google logo exactly at large size, mistaken for official partnership.
**Why it happens:** Trust badges are designed to look official.
**How to avoid:** Keep badges small (16–20px), use simple recognizable marks (Google "G" wordmark path, TripAdvisor owl head silhouette), pair with plain text ("Google" / "TripAdvisor"). This is standard practice for "as seen on" attribution on travel sites.

### Pitfall 5: Forgetting `pnpm typegen` After Schema Change
**What goes wrong:** `src/sanity/types.generated.ts` gets out of sync, breaking `SanityExternalReview` type extraction in `types.ts`.
**Why it happens:** Adding a new schema type doesn't auto-regenerate TypeScript types.
**How to avoid:** Run `pnpm typegen` after registering `externalReview` in `schemas/index.ts`. Add as final step in schema task.

### Pitfall 6: Sanity Studio Structure Not Updated
**What goes wrong:** The new `externalReview` type is registered in schema but not in the `sanity.config.ts` structure tool, so staff can't navigate to it.
**Why it happens:** `sanity.config.ts` uses a custom `parentChildStructure` helper + manual `S.listItem()` config — new types must be explicitly added.
**How to avoid:** Add a direct `S.listItem()` for `externalReview` in `sanity.config.ts` (it's flat, not parent+child, so use `S.documentTypeList("externalReview")`).

## Code Examples

### Pattern: Flat Document Type (No Parent+Child)
From `src/sanity/schemas/blog-author.ts` pattern — single document, no translation child. The `externalReview` schema follows this simpler pattern, not the parent+child pattern used by cruises/tours/testimonials.

### Pattern: Coalesce Query (NOT needed for externalReview)
```groq
// DON'T DO THIS for externalReview — reviews are not translated
*[_type == "externalReview" && featured == true] | order(order asc) {
  _id, platform, reviewerName, reviewerLocation, rating, text, reviewDate, platformUrl
}
```

### Pattern: Computing Aggregates in Server Component
```typescript
// In page.tsx — compute before passing to client component
const reviewsByPlatform = reviews.reduce(
  (acc, r) => {
    const p = r.platform as "google" | "tripadvisor"
    if (!acc[p]) acc[p] = { sum: 0, count: 0 }
    acc[p].sum += r.rating ?? 0
    acc[p].count++
    return acc
  },
  {} as Record<string, { sum: number; count: number }>,
)
const aggregates = {
  google: reviewsByPlatform.google
    ? Math.round((reviewsByPlatform.google.sum / reviewsByPlatform.google.count) * 10) / 10
    : null,
  tripadvisor: reviewsByPlatform.tripadvisor
    ? Math.round((reviewsByPlatform.tripadvisor.sum / reviewsByPlatform.tripadvisor.count) * 10) / 10
    : null,
}
```

### Pattern: Registering Flat Type in Sanity Studio Structure
```typescript
// In sanity.config.ts — inside S.list().items([...])
S.listItem()
  .title("⭐ External Reviews")
  .id("externalReview")
  .child(S.documentTypeList("externalReview").title("External Reviews")),
```

### Pattern: i18n Keys for Platform Names (server component string)
Platform names ("Google", "TripAdvisor") are proper nouns — do not translate. The surrounding UI strings (e.g., "Reviews from our travelers on") belong in translation files.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Widget embeds (Elfsight, etc.) | Self-hosted CMS + server-rendered | N/A (design decision) | Full SEO indexability, no external JS |
| Per-locale testimonial docs | Parent+child translation pattern | Phase 1 refactor | externalReview stays flat (no translation) |

## Open Questions

1. **Review text language for non-English reviews**
   - What we know: TripAdvisor has reviews in many languages. The JV partner may have Korean, Chinese, Japanese reviews.
   - What's unclear: Should non-English reviews be shown on all locales, or only on the matching locale?
   - Recommendation: For simplicity, show all featured reviews on all locales — the review is authentic in its original language. Staff can curate which reviews to feature. No per-locale filtering needed.

2. **Should `TestimonialsSection` become a server component?**
   - What we know: It's `"use client"` because of `useTranslations`. The aggregate data could be pre-computed server-side.
   - What's unclear: Converting to server component would require moving `StaggerChildren`/`AnimatedStars` animations to a child client component.
   - Recommendation: Keep as client component, pass pre-computed aggregate as a prop from the server. Minimal friction, consistent with existing pattern.

3. **Review count vs. displayed count**
   - What we know: D-06 says show aggregate score in header. Current layout shows 1 featured + N stacked.
   - What's unclear: Should the aggregate count reflect all platform reviews (not just those in Sanity) or only imported ones?
   - Recommendation: Show only what's in Sanity — staff can set the aggregate counts manually as a `siteSettings` field if they want "4.8 based on 312 reviews" phrasing. For MVP, derive from imported reviews only.

## Environment Availability

Step 2.6: SKIPPED (no external dependencies — all work is schema + component changes within the existing stack)

## Validation Architecture

nyquist_validation not explicitly set in config.json — treat as enabled.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Playwright 1.58.2 |
| Config file | playwright.config.ts |
| Quick run command | `pnpm exec playwright test --grep "testimonial\|review"` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| — | TestimonialsSection renders with platform badges | E2E smoke | `pnpm exec playwright test --grep "social proof"` | ❌ Wave 0 |
| — | Platform badges display correct logo + name | E2E visual | `pnpm exec playwright test --grep "platform badge"` | ❌ Wave 0 |
| — | Aggregate score line renders in section header | E2E smoke | `pnpm exec playwright test --grep "aggregate"` | ❌ Wave 0 |
| — | Empty state: section hides when no reviews | E2E smoke | (covered by existing null guard test) | existing |

### Wave 0 Gaps
- [ ] `tests/homepage-social-proof.spec.ts` — covers platform badge rendering + aggregate score display

*(Existing homepage E2E tests will catch regressions in page structure. Only one new spec file needed for the new section behavior.)*

## Project Constraints (from CLAUDE.md)

| Directive | Impact on This Phase |
|-----------|---------------------|
| `Link` from `@/i18n/navigation` only | N/A — no new navigation links in this phase |
| `setRequestLocale(locale)` in every page | Already present in `page.tsx` — no new pages |
| `export async function generateMetadata()` | N/A — no new pages |
| No dark mode styles | Don't add `dark:` variants to platform badge or card styles |
| `biome check --write` (not `--unsafe`) | Run after all edits |
| `pnpm typegen` after schema changes | Must run after registering `externalReview` |
| Sanity types prefixed `Sanity` | New type alias must be `SanityExternalReview` |
| `import type` for type-only imports | Required — Biome enforces |
| Translation keys in all 5 locale files | New UI strings (section header aggregate line, "on [platform]") need all 5 locales |

## Sources

### Primary (HIGH confidence)
- Direct code inspection: `src/sanity/schemas/testimonial.ts`, `testimonial-translation.ts`, `sanity.config.ts`, `src/components/home/testimonials-section.tsx`, `src/app/[locale]/(site)/page.tsx`, `src/sanity/lib/queries.ts` — all read directly
- `src/sanity/types.ts` — confirmed `SanityTestimonial` extraction pattern for new alias

### Secondary (MEDIUM confidence)
- Sanity GROQ `math::avg()` function — standard GROQ aggregate, confirmed in Sanity documentation patterns; computed-in-TypeScript alternative removes dependency on GROQ math functions entirely

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new dependencies, all existing tools
- Architecture: HIGH — based on direct codebase inspection of all relevant files
- Pitfalls: HIGH — based on observed codebase patterns (parent+child everywhere, typegen requirement, studio structure)

**Research date:** 2026-04-04
**Valid until:** 2026-05-04 (stable stack, no fast-moving dependencies)
