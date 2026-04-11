# Pre-Launch Architecture Notes

## Tour Pagination + Server-Side Filtering

**Context:** TourGrid currently loads ALL tours as client props. At 150 tours (6-month target), this is ~75KB inline JSON — too heavy for 60% mobile audience.

**Decision needed:** Move to server-side filtering. The paginated server action (`fetchTours`) already exists but only supports region filtering. Needs extending to all filter types (bestFor, tourType, price range, etc.).

**Approach:** Option 1 (server-side filtering) — filter changes trigger server action with GROQ params, returns paginated results. Sanity CDN is fast enough for this. Debounce filter changes for snappy UX.

**When:** Before launch, after tour catalog exceeds ~50 items.

---

## Verify 7 "luxury 5-star" cruise `durationNights` defaults

**Context:** During the cruise/tour shape alignment refactor (branch `refactor/cruise-tour-shape-alignment`, 2026-04-10), the pre-migration audit (`scripts/audit-duration-strings.ts`) found 8 cruise parent docs with null `durationNights`. The fix script (`scripts/fix-cruise-duration-nights.ts`) auto-resolved 1 (the obvious day trip) and defaulted the remaining 7 to `durationNights = 1` (standard Ha Long Bay overnight cruise) without verifying against the actual itinerary on each product.

**The 7 cruises defaulted to `durationNights = 1`:**
- `imported-cruise-indochina-aqua-of-the-sea-cruise-luxury-5-star-in-lan-ha-bay` — Aqua Of The Sea Cruise: Luxury 5-Star in Lan Ha Bay
- `imported-cruise-indochina-aquamarine-halong-bay-luxury-5-star-cruises` — Aquamarine Ha Long Bay Luxury 5-Star Cruises
- `imported-cruise-indochina-halong-bay-4-star-cruise` — Ha Long Bay 4-Star Cruise – Experience Mid-Range Luxury
- `imported-cruise-indochina-heritage-cruise-luxury-5-star-in-lan-ha-bay` — Heritage Cruise: Luxury 5-Star in Lan Ha Bay
- `imported-cruise-indochina-la-casta-cruise-luxury-5-star-in-lan-ha-bay` — La Casta Cruise: Luxury 5-Star in Lan Ha Bay
- `imported-cruise-indochina-rita-5-star-cruise-in-lan-ha-bay` — Rita 5 Star Cruise in Lan Ha Bay
- `imported-cruise-indochina-victory-star-cruise-luxury-5-star-in-halong-bay` — Victory Star Cruise: Luxury 5-Star in Ha Long Bay

**What to verify for each:**
1. Open the cruise in Sanity Studio (staging dataset)
2. Check the English `cruiseTranslation` doc's `itinerary[]`, `cabinTypes[]`, and any narrative fields for real duration (e.g. "2 nights / 3 days" in the fullDescription)
3. Cross-reference the original source page on indochinatodaytravel.com if needed (e.g. via Jina Reader: `curl https://r.jina.ai/https://indochinatodaytravel.com/...`)
4. If the actual duration is ≠ 1 night, update `durationNights` on the parent cruise doc in Studio

**Likely reality:** most Ha Long Bay 5-star luxury cruises in the market are 1-night (2D/1N) or 2-night (3D/2N). The default of 1 is probably correct for ~70% but wrong for the 2-night ones.

**Impact if left as-is:** filter bucket on cruise listings may show these cruises as "overnight" (1 night) when they're actually "multi" (2+ nights). Display label on cards shows "2 Days / 1 Night" via the formatter when it should be "3 Days / 2 Nights". Not broken, just wrong metadata.

**When:** Next data quality pass, before launch OR during the first post-launch audit. Not a launch blocker.

**Owner:** TBD (editorial)

---

## Verify 24+ cruises with implausible `durationDays` (>= 5 days)

**Context:** During the cruise/tour shape refactor migration dry-run on 2026-04-10, the cruise `durationDays` distribution revealed an additional cluster of data quality issues NOT caught by `scripts/audit-duration-strings.ts` (because the parent and translation values are internally consistent — both are wrong together).

**Distribution on staging after the migration:**
```
1 day:       11 cruises  (day trips — correct)
2 days:      24 cruises  (overnight 1N — typical)
3 days:      43 cruises  (2N — common)
4 days:       1 cruise   (3N — plausible)
5 days:      15 cruises  SUSPECT
6 days:       1 cruise   SUSPECT
7 days:       3 cruises  SUSPECT
8 days:       3 cruises  SUSPECT
9 days:       3 cruises  SUSPECT
10+ days:    ~9 cruises  SUSPECT
```

**Reality check:** typical Ha Long Bay and Mekong Delta cruises are 1-3 days (0-2 nights). Luxury cruises occasionally run 4 days / 3 nights. Anything >= 5 days is almost certainly a data entry error where the import pipeline captured the wrong value as `durationNights` (possibly confused with something like number of cabins, deck count, or page-view metadata).

**Impact if left as-is:** these ~33 cruises show as multi-week trips in filter buckets and card metadata. Not broken, just implausible and would damage credibility if a traveler compared against industry norms.

**What to verify for each:**
1. Open the cruise in Sanity Studio
2. Check `cruiseTranslation.itinerary[]` — a 16-day cruise should have 16 day entries, a 2-day cruise should have 2
3. Cross-reference the source page on indochinatodaytravel.com via Jina Reader
4. Update `durationNights` on the parent cruise doc in Studio to the correct value (usually 0, 1, 2, or 3)
5. Re-run `scripts/audit-duration-strings.ts` to verify everything still passes

**Owner:** TBD (editorial). Same data quality pass as the 7 "luxury 5-star" note above — these two concerns belong together.

**When:** Next data quality pass. Before launch is ideal; post-launch is acceptable because the wrong values don't break anything, just look implausible.

---

## siteSettings doc ID convention is unenforced (audit I3 — deferred)

**Context:** During the deep schema audit on PR #82 (2026-04-10), the `siteSettings` doc type was flagged as inconsistent with the rest of the codebase. Most content types use the parent+child translation pattern (cruise + cruiseTranslation, tour + tourTranslation, etc.) but `siteSettings` uses a different pattern: **fixed-ID singletons per locale** (`siteSettings-en`, `siteSettings-vi`, etc.) referenced directly by ID in `SITE_SETTINGS_QUERY`.

**Git history (commits `07dac13` and `01d6fde`):** the original i18n approach was "one document per locale" with locale-aware queries. A later commit migrated cruise, teamMember, and testimonial to the parent+child pattern but explicitly skipped siteSettings — likely because all siteSettings fields are localizable (heroHeadline, heroSubheadline, contactEmail, etc.), so there's no clean parent/child split. A "parent" siteSettings with no fields would be structurally weird.

**Current state on staging:** 2 docs exist (`siteSettings-en`, `siteSettings-vi`), both correctly named. 3 locales (zh, ko, ja) are missing — visitors fall back to English via the coalesce in `SITE_SETTINGS_QUERY`.

**The risk:** nothing in the schema enforces the `siteSettings-{language}` ID convention. If an editor creates a new siteSettings doc in Studio, Sanity assigns an auto-generated UUID. The query won't find it (looks for the exact ID pattern) and silently falls through to English. Mode-specific failure modes:
- Mode A — silent fallback: editor creates Vietnamese settings with auto-ID; Vietnamese visitors silently get English content
- Mode B — duplicate docs: editor creates two docs both with `language: "vi"` (one with auto-ID, one with `siteSettings-vi`); only the correctly-named one is found
- Mode C — generic legacy fallback: editor creates a doc with ID just `siteSettings`; ALL locales get the same doc regardless of language
- Mode D — wrong locale code: editor types `siteSettings-vietnamese` instead of `siteSettings-vi`; never found

**Three valid fix paths (decide before implementing):**

1. **Schema-level validation** (~15 min) — add a custom `validation` rule in `site-settings.ts` that checks `_id` matches `siteSettings-{language}`. Catches the wrong-ID mistake at save time. Doesn't prevent creation with wrong ID, but prevents publishing it. Lowest cost, accepts the inconsistency with the rest of the codebase.

2. **Migrate to parent+child** (~60 min + data migration) — create `siteSettings` parent (almost empty) + `siteSettingsTranslation` children. Matches the codebase's main pattern. Big change for marginal gain. Structurally awkward because there's no shared metadata to live on the parent. Probably not worth it.

3. **Studio singleton structure builder** (~30 min) — best editorial UX. Use Sanity's structure builder in `sanity.config.ts` to expose siteSettings as a fixed list of 5 singletons ("Site Settings — English", "Site Settings — Vietnamese", etc.), each opening at the predetermined ID. The "Create" button is replaced by direct edit links. Editors literally cannot create with the wrong ID. **Belongs in a broader "Studio singletons" PR** that bundles other singleton-shaped content (homepage hero, about page, footer, etc.) — those should probably get the same treatment.

**Recommended:** Option 3 (structure builder), bundled with a broader Studio singletons cleanup. Open a separate PR titled something like `chore(studio): convert siteSettings + other singletons to structure builder`. This is the long-term right answer.

**Acceptable interim:** Option 1 (validation) if you want a cheap defense before the bigger Studio cleanup happens.

**Not recommended:** Option 2 (parent+child migration). The pattern doesn't fit the data shape, and the cost is high for no real architectural win.

**Owner:** TBD. Not a launch blocker — current state works correctly because both existing docs follow the convention. Risk only manifests if someone adds a new locale's siteSettings doc without knowing the convention.

---

## Homepage featured products section missing (follow-up branch)

**Context:** Discovered on 2026-04-10 during the cruise/tour shape refactor (`refactor/cruise-tour-shape-alignment`, PR #82). The data layer fully supports featured products — `FEATURED_CRUISES_QUERY` and `FEATURED_TOURS_QUERY` both exist in `src/sanity/lib/queries.ts`, filter on `featured == true`, and limit to 3 results each. Real editorial data exists on staging:
- **5 cruises** marked `featured: true`: Ha Long Bay 5 Star, Heritage (Lan Ha), La Casta (Lan Ha), La Regina Grand (Lan Ha), Apollo Premium
- **3 tours** marked `featured: true`: Ho Chi Minh + Cu Chi Tunnels, Ninh Binh Full Day with Hang Mua Peak, Northern Soul of Vietnam (5 Day)

**The gap:** the homepage (`src/app/[locale]/(site)/page.tsx`) doesn't render any products. It has Hero → WhyChoose → Testimonials → CTA, and that's it. The only consumer of the FEATURED queries is `src/app/[locale]/(site)/explore/page.tsx`, which is a side route with lower traffic than the homepage. Result: editorial work marking products as featured is invisible to most visitors.

**Historical note:** homepage featured products WERE on a previous version of the homepage — see `src/app/[locale]/(site)/page.main-backup.bak` (commit `911fe36`, 2026-03-30, "chore: restore phase 7 homepage, save main homepage as backup"). The swap back to phase 7 was intentional, but the plan was always to re-introduce featured products later.

**What to do:**
1. Add `FeaturedCruisesSection` + `FeaturedToursSection` to the homepage above Testimonials
2. Wire up `FEATURED_CRUISES_QUERY` + `FEATURED_TOURS_QUERY` in `page.tsx`'s `Promise.all`
3. Map results via existing `mapCruiseToCard` / `mapTourToCard` (no new mapper code needed — the refactor's mapper is already correct)
4. Reuse existing `ProductCard` component for rendering
5. Crib layout patterns from `page.main-backup.bak` but don't restore the whole file — just the featured section blocks

**Why it matters:** this is also the real-world end-to-end test of the cruise/tour shape refactor. Right now the new schema shape is only rendered on `/explore` (side route) and `/cruises` + `/tours` listing pages. Homepage rendering would validate the full stack on the most-visited surface and catch any drift between the refactored shape and the consuming components.

**When:** Follow-up PR, separate branch (e.g. `feat/homepage-featured-products`). Not a launch blocker but should land before launch — the homepage is the primary discovery surface and should showcase the curated inventory.

**Scope:** small. ~80 lines in `page.tsx`, ~30 lines per section wrapper, 2 new translation keys in `messages/*.json`. No new data layer, no new components beyond thin wrappers.

**Field naming:** the boolean field on cruise + tour parent docs is `isFeatured` (renamed from `featured` in commit `55e2a9d` for boolean naming convention). The GROQ query filter is `isFeatured == true`. Blog, testimonial, and externalReview kept the older `featured` field name since they're different concepts with different lifecycles.

**Three-signal editorial model (PR #85):** when this follow-up lands, it must respect the three-signal model codified in `.planning/EDITORIAL-POLICY.md` — specifically the guardrail that **the word "featured" never appears in user-visible copy**. The section headers on the homepage should use "Handpicked" / "Top" / "Our picks" framing, NOT "Featured Cruises" / "Featured Tours". The new `badge` enum (cruise/tour parent, 8 values: `bestSeller, topRated, newArrival, limitedTime, familyOwned, smallGroup, authenticExperience, ecoFriendly`) and the parent-level `bestFor` tags are both available on the products — the homepage cards will naturally render them via `ProductCard` once populated. See `.planning/EDITORIAL-POLICY.md` for the canonical rules and enum values.

**Related: Hero Featured Card deliberation** (exists on the parallel `feat/decision-engine` branch as a pre-launch-notes entry added in commit `9e556b1`). When that branch merges, its "Hero Featured Card component — needs deliberation before wiring" section should be RESOLVED and removed — the three-signal model answers all 6 of its open questions:
1. "What does the hero card do that ProductCard doesn't?" → Hero variant for a single editorially-curated product; picks via `isFeatured` candidate pool
2. "Where does it live?" → Homepage above WhyChoose AND optionally above listing grids (use the same component)
3. "One placement or multiple?" → Bundled with this homepage featured products work
4. "Multiple featured products?" → Hero renders the first `isFeatured` product that matches the active `bestFor` filter (segment-aware); fallback to first `isFeatured` overall with no filter
5. "Badge collision?" → Hero eyebrow reads from `badge` enum if set (e.g. "BEST SELLER"), falls back to soft-voice like "HANDPICKED" if no badge
6. "Relationship to homepage featured products follow-up?" → Bundle them. This entry IS the home for the hero card work.

The hero card component should probably land as part of this same follow-up PR, not as a separate branch — the two concepts are the same shape of work.

---

## Catalogue Grid — Islands Architecture Refactor

**Context:** `cruise-grid.tsx` and `tour-grid.tsx` are both `"use client"` components that render the entire catalogue (up to 24+ product cards) inside a single client boundary. The `ProductCard` itself is a plain function component, but because it renders inside a client-boundary parent, every card hydrates on mount. That hydration is the dominant cost on the catalogue pages — *not* image loading, not DOM size, not framer-motion stagger.

**Evidence (measured in PR #83, chrome-devtools traces, prod build, localhost):**

| Page | LCP | Render-delay share | CLS | DOMSize insight |
|---|---|---|---|---|
| `/cruises` | 1060 ms | 992 ms (94%) | 0.04 | ✅ fired |
| `/tours` | 1809 ms | 1649 ms (91%) | 0.05 | ✅ fired |

All three Core Web Vitals are still inside "Good" thresholds, but render-delay-dominated LCP + DOMSize insight pattern is a classic "large client boundary hydrating rich markup" signal. LCP will degrade as the catalogue grows.

**What's already shipped (PR #83, the cheap win):** `priority={index < 3}` on the first row of product cards in each grid. Marks the first three images as `loading="eager"` + `fetchpriority="high"` so the browser preloader starts fetching the LCP image from the initial HTML parse, instead of waiting for lazy React hydration. Realistic win: ~100–400 ms off LCP, depending on how much of the render-delay was image wait vs React work. Does not help CLS or DOMSize.

**What this note is about (not shipped):** The structural fix. Refactor catalogue grids into islands:

1. **Extract the filter UI into a tiny client island.** `cruise-filters.tsx` / `FilterBar` already exist — the goal is to make *only* the filter UI a client component. It owns useState + URL sync (`useRouter`, `usePathname`, `useSearchParams`, `useFilterState`).
2. **Make the grid itself a server component.** A new `cruise-grid.server.tsx` / `tour-grid.server.tsx` (or just inline in the page) reads `searchParams`, filters server-side (reuse `matchTourDuration`, `matchTourPrice`, etc. in `src/lib/tour-filter-helpers.ts` — pure functions, already isomorphic), and renders `<ProductCard>` as server HTML. No hydration cost per card.
3. **Keep framer-motion stagger if desired** via a thin client wrapper (`<StaggerGrid>`) that wraps each card's entry animation but doesn't re-render the card's inner JSX. Or drop the stagger entirely and replace with CSS `animation-delay: calc(var(--i) * 40ms)` — zero JS.
4. **Files to touch:**
   - `src/components/cruise/cruise-grid.tsx` → split into `cruise-grid.tsx` (server, renders cards) + `cruise-filters.tsx` (client, already exists, just needs to stand alone)
   - `src/components/tour/tour-grid.tsx` → same split
   - `src/hooks/use-filtered-cruises.ts`, `src/hooks/use-filter-state.ts` → verify their read paths work server-side, or move filter logic to a pure function called from the server grid
   - `src/lib/tour-filter-helpers.ts` → already pure, reusable as-is
   - `src/components/shared/product-card.tsx` → already safe to render from a server parent (no hooks, no browser APIs)
   - `src/app/[locale]/(site)/cruises/page.tsx` / `.../tours/page.tsx` → pass `searchParams` into the new server grid

**Interaction with the existing "Tour Pagination + Server-Side Filtering" note above:** this refactor is a prerequisite. Once the grid is a server component, it becomes trivial to paginate + filter server-side via GROQ because the page-level `searchParams` flow straight into the server action. Doing them together in one chore branch makes sense.

**When:** Before launch OR when `/tours` LCP crosses 2500 ms on prod (whichever comes first). Measure first via chrome-devtools MCP `performance_start_trace` against the live site.

**Verification plan:**
- Baseline: chrome-devtools trace on `/cruises` and `/tours`, record LCP / CLS / render-delay / DOMSize insight.
- After refactor: same trace, expect LCP render-delay to drop by 50–70% (the hydration cost is gone). CLS should stay flat or improve. DOMSize insight may still fire (node count is the same) but matters less when most of those nodes are server-rendered.
- Regression check: filters still work, URL state still syncs, locale switching still works, empty-state CTA still fires.

---

## Derive a unified `Product` type from TypeGen (replaces hand-written `BaseProductFields`)

**Context:** Discovered on 2026-04-11 during Phase 2 of the three-signal editorial model work (PRD #84). After the cruise/tour shape alignment refactor merged (PR #82) and the `bestFor` + `badge` moves landed (phases 1 + 2 of the current PR #85), cruise and tour parent docs share **~80% of their fields** (24 shared / 30 cruise total / 27 tour total):

- **Shared (24):** `_id, slug, name, description, mainImage, lqip, gallery, internalName, regions, durationDays, durationNights, rating, reviewCount, isFeatured, badge, bestFor, price, groupSize, highlights, fullDescription, includes, excludes, seo` + `itinerary` (name only — shapes differ, see below)
- **Cruise-only (6):** `cruiseArea, launchYear, cabinCount, bookingFeatures, amenities, cabinTypes`
- **Tour-only (3):** `countries, tourType, priceNote`

### The current state is broken

The hand-written `BaseProductFields` / `CruiseProduct` / `TourProduct` / `BaseProduct` discriminated union in `src/sanity/types.ts` is:

1. **Stale by construction.** It duplicates a subset of fields that already exist in `types.generated.ts` (auto-generated from GROQ queries). `badge?: string | null` is hand-typed as a plain string even though TypeGen knows it's the 8-value enum. Every schema change requires manual sync of a type nobody reads.
2. **Consumed only by dead code.** `product-mappers.ts` (`sanityCruiseToProduct` / `sanityTourToProduct`) uses `BaseProduct` as its return type, but `product-mappers.ts` is only imported by its own test file (`product-mappers.test.ts`). Zero production consumers. Whole chain is dead code still type-checking.
3. **Incomplete.** The `CruiseProduct` / `TourProduct` variants only list 1-2 extension fields each, missing `launchYear`, `cabinCount`, `cabinTypes`, `bookingFeatures`, `amenities`, `countries`, `tourType`, `priceNote`, plus the `itinerary` shape divergence (cruise itinerary has `activities: [{ time, activity }]`, tour itinerary has `dayNumber, meals, accommodation`).

### What "correct" looks like

Derive a `Product` discriminated union from the GROQ-generated types using TypeScript utility types. Never hand-write the field list:

```ts
// src/sanity/types.ts — REPLACE BaseProductFields + BaseProduct
type ProductBase = Pick<
  SanityCruise,
  | "_id" | "slug" | "name" | "description" | "mainImage" | "lqip"
  | "regions" | "durationDays" | "durationNights" | "rating" | "reviewCount"
  | "isFeatured" | "badge" | "bestFor" | "price" | "groupSize"
  | "highlights" | "fullDescription" | "includes" | "excludes" | "seo"
>

type CruiseExt = ProductBase & {
  type: "cruise"
  cruiseArea: SanityCruise["cruiseArea"]
  launchYear: SanityCruise["launchYear"]
  cabinCount: SanityCruise["cabinCount"]
  bookingFeatures: SanityCruise["bookingFeatures"]
  amenities: SanityCruise["amenities"]
  cabinTypes: SanityCruise["cabinTypes"]
  itinerary: SanityCruise["itinerary"]  // timed-activities shape
}

type TourExt = ProductBase & {
  type: "tour"
  countries: SanityTour["countries"]
  tourType: SanityTour["tourType"]
  priceNote: SanityTour["priceNote"]
  itinerary: SanityTour["itinerary"]  // meals + accommodation shape
}

export type Product = CruiseExt | TourExt
```

**Why this is strictly better:**
- Auto-derived via `Pick<>` — updates automatically when GROQ queries change
- Handles `itinerary` shape divergence honestly (each variant has its own correctly-typed itinerary)
- Discriminated via `type: "cruise" | "tour"` — narrows cleanly for type-specific access
- Captures ALL extension fields, not just a couple

### Concrete consumers driving this work (imminent)

1. **Hero card component (next PR).** A featured hero card that picks one editorially-curated product regardless of type. Should render a cruise or a tour with the same component. `Product` type makes this a single-component-one-prop shape instead of two parallel components.

2. **`<RelatedProducts>` mixing cruise + tour.** Current implementation at `src/components/shared/related-products.tsx` (64 lines) takes a `type: "cruise" | "tour"` prop and fetches ONLY same-type suggestions via `RELATED_CRUISES_QUERY` or `RELATED_TOURS_QUERY`. Desired behavior: a cruise detail page shows some related cruises AND some related tours (e.g., "if you're interested in this Ha Long cruise, you might also like these Ha Long bay tours"). Needs a mixed-type result set, which requires either (a) a combined query with tagged results, or (b) two queries merged at the render layer. Both approaches benefit from a unified `Product` type to render the mixed list uniformly.

3. **Cruises on `/explore` region pages.** Currently `src/data/regions.ts` has every region's `href` pointing at `/tours?region=X`. Clicking Ha Long on the map takes the user to filtered tours only — cruises are nowhere on the explore path even though Ha Long Bay is primarily a cruise destination. Desired: the Ha Long region page (or `/explore` experience for Ha Long specifically) shows both cruises AND tours for that region. UX for the mix is TBD, but the data layer needs to support fetching both types by region and rendering them uniformly. Again benefits from `Product`.

### Delete list

Once `Product` lands with a real consumer, delete:

- `BaseProductFields`, `CruiseProduct`, `TourProduct`, `BaseProduct` interfaces in `src/sanity/types.ts`
- `src/lib/product-mappers.ts` (`sanityCruiseToProduct`, `sanityTourToProduct`) — dead code
- `src/lib/__tests__/product-mappers.test.ts` — only exists to test the dead code
- `export type { BaseProduct }` re-export in `src/components/shared/product-card.tsx` — ghost import

### When to do it

**Bundled with the first concrete consumer PR.** Likely the hero card component PR — that's the natural home for introducing `Product`. Alternative triggers: mixed related products or `/explore` cruise integration. Whichever lands first becomes the driver.

**Not in this PR (#85).** Scope discipline — this PR is about the three-signal editorial model, not type architecture. Doing both muddies the review surface and delays shipping Phase 3+4 for a refactor that has no current consumer.

### Scope estimate

~1-2 hours for the type work itself:
- 30 min: derive `Product` type from TypeGen, verify it compiles against all existing `SanityCruise` / `SanityTour` usages (29 call sites)
- 15 min: delete dead code (`BaseProductFields` + `product-mappers.ts` + test + re-export)
- 30 min: update `<RelatedProducts>` or first hero card consumer to use `Product`
- 15 min: run full verification (tsc, tests, build, CI)

Plus whatever the genuine new feature work is (hero card, mixed related, explore cruises — those are the real cost drivers).

### Related reading

- Post-refactor shared field count: verified 2026-04-11 via field-by-field comparison of `CRUISE_BY_SLUG_QUERY_RESULT` vs `TOUR_BY_SLUG_QUERY_RESULT` in `src/sanity/types.generated.ts`
- Current `BaseProductFields` + dead code: `src/sanity/types.ts:54-89`, `src/lib/product-mappers.ts`, `src/components/shared/product-card.tsx:14` (ghost re-export)

---

## Editorial population backlog — `bestFor` and `badge` on products

**Context:** PR #85 (the three-signal editorial model work) landed the schema, queries, mapping, and render path for `bestFor` (audience segment tags) and `badge` (single editorial claim) on cruise and tour parent docs. Both are fully wired and rendering end-to-end. **But neither has any editorial data yet.** Staging shows:

- `count(*[_type == "cruise" && defined(bestFor)])` = **0** (out of 112 cruises)
- `count(*[_type == "tour" && defined(bestFor)])` = **0** (out of 286 tours)
- `count(*[_type == "cruise" && defined(badge)])` = **0**
- `count(*[_type == "tour" && defined(badge)])` = **0**

The filter sidebar on `/cruises` and `/tours` has a "Best For" checkbox section that lists all 10 bestFor values, but every tag filters to zero results today because no product is tagged. Similarly, card corners never show badge pills because no product has a badge set.

**What needs to happen:** editorial team (currently: founder) tags a **small initial batch of 30-50 products, then reacts to what happens before deciding whether to expand**. This is intentional — full-catalog tagging is NOT the goal. The smart move is a small experiment that surfaces unknowns early (taxonomy gaps, inconsistent judgment calls, unclear tag semantics) before committing to the 398-product sweep.

**First batch target: 30-50 products total** across cruise + tour. Approximate effort for the batch:

- **`bestFor`**: 1-3 tags per product × 30-50 products = ~60-150 tagging operations. Each one requires reading the product description and making a judgment call. Estimate: ~1-2 hours of focused editorial work.
- **`badge`**: optional, conservative. Probably ~5-15 products in the first batch get a badge — the ones with obviously verifiable claims ("Top Rated" for products with `rating >= 4.8`, "New Arrival" for recent imports). ~30 min.

**When:** after launch OR late pre-launch, not immediately. The site works without editorial data — cards just don't show segment pills or corner badges. The filter UX is degraded (selecting "honeymoon" shows no results) but not broken. **The homepage featured products follow-up should NOT block on this work** — featured is driven by `isFeatured` which already has 5+3 products marked.

**Process:**

1. **Start with the 8 already-isFeatured products** (5 cruises + 3 tours). They're the highest-visibility products — shown on `/explore` and (post-homepage-featured-PR) the homepage, and they're the hero card candidate pool for any future hero component. Tag these first so the segment-targeted hero card has real data to work against. ~20 tagging operations total.

2. **Add another 20-40 products** chosen by whatever feels natural — products with obvious segment fit, flagship Ha Long cruises, or just the ones the founder has strong opinions about. No need to be systematic.

3. **Stop. Look at the data. React.** Questions to answer before deciding whether to continue:
   - Did any tag feel forced? (sign the taxonomy needs adjustment)
   - Did a category consistently miss a tag the founder wanted to express? (sign a new enum value is needed)
   - Did the filter UX on `/cruises?bestFor=honeymoon` actually return useful results for users who landed there?
   - Did editors find the tagging cognitively expensive? (sign the UX in Sanity Studio needs tuning)

4. **Decide what to do with the remaining ~350 products** based on what the first batch teaches. Options range from "keep adding gradually as time permits" to "the first batch was enough, stop" to "the taxonomy needs a rethink before we continue."

**Editorial guidelines (to be drafted):** there should be a short written doc in `.planning/` with examples of how to tag — e.g., "a luxury Ha Long Bay overnight cruise aimed at couples should tag `[couples, luxury, honeymoon]`, not all 10 tags. Be selective. If everything is tagged 'luxury', nothing is luxury." Drafting this doc is a by-product of the first batch — write it after tagging the first ~10 products, when the patterns become clear.

**Editorial guidelines (to be drafted):** there should be a short written doc in `docs/` with examples of how to tag — e.g., "a luxury Ha Long Bay overnight cruise aimed at couples should tag `[couples, luxury, honeymoon]`, not all 10 tags. Be selective. If everything is tagged 'luxury', nothing is luxury."

**Owner:** founder, for launch period. Once delegated, can split — content editor tags bestFor, commercial/ops person sets badges that require verification (bestSeller needs booking data, topRated needs rating threshold).

---

## vi conversational polish pass

**Context:** PR #85 introduced the `badge.*` i18n namespace and the `explore.handpicked*` rename. Vietnamese translations for these (and inherited translations from prior work including `guidedSelector`, `decisionShortcuts`, `durationFormat`, `bestFor_*`, etc.) are **functional but stiff**. They read like a professional non-native speaker's drafts — grammatically correct, technically accurate, but missing the natural/conversational register that marketing copy needs.

**Examples of the stiffness:**
- Badge: `bestSeller → "Bán chạy nhất"` (literal "best-selling most") — correct but reads formal/commercial, not warm
- Guided selector: `"Chưa biết bắt đầu từ đâu?"` (literally "don't know where to start?") — grammatically fine but rigid phrasing
- Decision shortcuts: `"Du thuyền Vịnh Hạ Long"` (literal "Ha Long Bay Cruises") — no brand warmth, just product category

**Who should fix this:** a native Vietnamese speaker with marketing copy instincts — ideally someone on the GetGo team who understands the "local friend" voice the brand wants (warm, conversational, knowledgeable, not corporate). A native translator without marketing sensibility would improve grammar but not necessarily land the voice.

**Scope:** every namespace in `messages/vi.json`, not just the new ones from PR #85. The whole file needs a pass. Particularly high-leverage namespaces:
- `home` (hero, section headers, CTAs)
- `cruises` + `tours` (listing headers, filter labels)
- `decisionShortcuts` (homepage landing surface)
- `guidedSelector` (explore page landing surface)
- `badge` (card eyebrow claims — these are seen on every card)
- `bestFor_*` (traveler segment names — user-selected filter labels)
- `contact` (form labels, confirmation messaging)

**When:** post-launch or late-stage pre-launch. Shippable as-is — vi is functional and Vietnamese users can navigate the site without confusion. The polish pass is about quality, not correctness.

**Shippable baseline:** current state.

**Target:** warm, natural Vietnamese that reads like the copy was written by a Vietnamese marketing writer, not translated from English. The test: show a sample page to a native Vietnamese speaker with marketing experience and ask "does this feel like it was written for you, or like it was translated into your language?" The current state fails the test politely.

**Owner:** TBD — external freelancer or a Vietnamese-speaking team member. Not a developer task.

---

## zh / ko / ja quality translation pass

**Context:** PR #85 added new `badge.*` i18n keys with machine-translated placeholders for Chinese, Korean, and Japanese. These 3 locales are **not exposed in the language switcher** (launch plan is en + vi only — the language switcher at `src/components/layout/language-switcher.tsx` only lists those two). The zh/ko/ja routes still exist (`/zh/...`, `/ko/...`, `/ja/...`) and next-intl needs keys present in all 5 locale files to avoid missing-key errors during SSR, but users cannot reach them from the UI. Edge-case visitors arrive via direct URL or search engine indexing.

**Current state of the zh/ko/ja locale files:**
- All keys are present (required — next-intl throws on missing keys)
- Values are a mix of: (a) placeholder English strings, (b) machine-translated drafts (the new `badge.*` namespace in PR #85 uses this tier, flagged with a `__badgeComment` TODO marker), (c) some founder-drafted strings in earlier namespaces that were not native-speaker-reviewed
- Quality is inconsistent across namespaces — some are OK, others are rough

**Why it matters:** SEO indexing. Google indexes the zh/ko/ja URLs whether or not the language switcher exposes them. Search traffic from Chinese / Korean / Japanese queries will hit these pages and see the rough translations. This damages trust at first impression for markets where GetGo might eventually want to grow.

**What needs to happen:** native-speaker translation quality pass for all namespaces in `messages/zh.json`, `messages/ko.json`, `messages/ja.json`. Unlike the vi pass (which is polish on functional translations), this is closer to translation-from-scratch for some namespaces.

**Two paths (not mutually exclusive):**

1. **Commission native-speaker translation for all 3 locales now.** Cost: freelancer rates × 3 languages × ~500 keys per locale. Could be $500-$2000 depending on quality tier. Timeline: 1-4 weeks depending on the translator.

2. **Wait until you're ready to LAUNCH those locales,** then do the translation work as part of the market expansion project (per PMF-GTM Section 2.4 Phase D — "Market Expansion" 3-6 months post-launch). Until then, accept the rough placeholders for edge-case visitors and SEO.

**Recommendation:** Path 2 — defer. The cost of native translation work for markets you're not actively pursuing at launch isn't justified. The rough placeholders don't hurt you if nobody is actively marketing the site in those markets, and the SEO damage is limited if there's no inbound search traffic yet. When you decide to launch Chinese market (Phase D per PMF-GTM roadmap), that's the moment to commission the translation work.

**Quick win available now:** the `__badgeComment` TODO markers in `messages/zh.json`, `messages/ko.json`, `messages/ja.json` should be removed once translations are reviewed. They're currently just metadata reminders — harmless at runtime (next-intl ignores unknown top-level keys starting with `__`) but clutter the file.

**Owner:** TBD. Post-launch or Phase D expansion trigger.
