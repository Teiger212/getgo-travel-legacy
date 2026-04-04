# Phase 22: Real Social Proof - Context

**Gathered:** 2026-04-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Replace hardcoded/curated testimonials on the homepage with real external reviews from TripAdvisor and Google, displayed with platform attribution and badges. Homepage only — no product-page reviews in this phase.

</domain>

<decisions>
## Implementation Decisions

### Review Sources
- **D-01:** TripAdvisor + Google Reviews as dual sources. The potential JV agency partner already has many TripAdvisor reviews.
- **D-02:** Manual import into Sanity — staff copies reviews with platform attribution. No automation, no API integrations, no scraping.
- **D-03:** No Reviewshake, Birdeye, or other paid aggregation tools. No Apify scrapers. Keep it simple.

### Display Strategy
- **D-04:** Homepage only — upgrade existing TestimonialsSection with real reviews + platform badges (TripAdvisor owl, Google G logo).
- **D-05:** No dedicated reviews page. No per-product reviews on cruise/tour detail pages (defer to future phase).
- **D-06:** Show aggregate score with platform badges (e.g., "4.8 on Google · 4.9 on TripAdvisor") in the testimonials section header.

### Data Pipeline
- **D-07:** Reviews stored in Sanity — extend existing testimonial schema (or create new `externalReview` type) with fields for: platform source, reviewer name, rating, review text, review date, platform URL.
- **D-08:** No cron jobs, no API sync, no client-side widgets. Staff manually adds reviews to Sanity CMS.
- **D-09:** Reviews are SEO-indexable server-rendered content (not iframes or widgets).

### Content Curation
- **D-10:** Auto-filter 4+ stars only. Reviews below 4 stars are not imported.
- **D-11:** Platform attribution required on every review — show source platform icon/name alongside review.

### Claude's Discretion
- Sanity schema design (extend existing `testimonial` or new `externalReview` type)
- TestimonialsSection component refactor to support platform badges
- Aggregate score display design
- Platform logo/icon implementation (SVG badges)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Existing Components
- `src/components/home/testimonials-section.tsx` — Current testimonials component. Will be refactored to display external reviews with platform badges.
- `src/sanity/schemas/testimonial.ts` — Current testimonial schema (internalName, location, rating, featured, order).
- `src/sanity/schemas/testimonial-translation.ts` — Translation child schema (name, text).
- `src/sanity/lib/queries.ts` — FEATURED_TESTIMONIALS_QUERY fetches testimonials with coalesce translation pattern.

### Design
- `docs/DESIGN.md` — Editorial + organic aesthetic, warm-sand testimonial backgrounds, anti-AI-slop checklist.

No external specs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `TestimonialsSection` — client component with StaggerChildren animation, AnimatedStars, SectionHeader. Large featured quote + stacked supporting cards layout.
- `testimonial` + `testimonialTranslation` Sanity schemas — parent+child pattern with rating, location, featured, order fields.
- `FEATURED_TESTIMONIALS_QUERY` — fetches featured testimonials with coalesce language fallback.
- `AnimatedStars` component — renders star ratings, reusable for external review ratings.

### Established Patterns
- Parent+child translation pattern for all content types
- `SectionHeader` for consistent section titles
- `StaggerChildren` + `StaggerItem` for list animations
- `Card` / `CardContent` / `CardFooter` from shadcn/ui

### Integration Points
- Homepage (`src/app/[locale]/(site)/page.tsx`) passes testimonials to TestimonialsSection
- Sanity Studio will need UI for staff to input external reviews (platform, URL, etc.)

</code_context>

<specifics>
## Specific Ideas

- The potential JV partner agency in Hanoi already has many TripAdvisor reviews — these are the primary source for initial content
- Platform badges (TripAdvisor owl, Google G) should be prominent — they're instant trust anchors for scam-anxious travelers
- Aggregate score display in section header gives at-a-glance credibility before reading individual reviews

</specifics>

<deferred>
## Deferred Ideas

- **Per-product reviews on cruise/tour detail pages** — show cruise-specific or tour-specific reviews. Separate phase.
- **Automated review sync** — Reviewshake ($29/mo) or Apify cron for hands-free import. Add when review volume justifies automation.
- **Instagram UGC** — tagged travel photos from real travelers. API landscape unstable (deprecating Nov 2025). Revisit later.
- **Review response display** — show agency responses to reviews (proven trust-builder). Add when there are enough reviews to warrant it.
- **TripAdvisor Content API** — official access if partnership materializes. Blocks on formal approval process.

</deferred>

---

*Phase: 22-real-social-proof*
*Context gathered: 2026-04-04*
