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

---

## `isTopPick` field is a ghost — render it or delete it

**Context:** Discovered on 2026-04-10 while investigating why featured products aren't showing on the homepage. The `isTopPick: boolean` field is present throughout the stack but never rendered.

**What's plumbed:**
- `src/sanity/schemas/fields/product.ts` — field declared in `sharedProductFields` factory (added during the cruise/tour shape refactor, re-introduced from the closed PR #79 "TopPickCard" feature)
- `src/sanity/schemas/cruise.ts` + `tour.ts` — both parent docs have the field via the factory
- `src/sanity/lib/queries.ts` — all cruise and tour queries project `isTopPick`
- `src/sanity/types.generated.ts` — typed through TypeGen on all query result types
- `src/lib/sanity-mappers.ts` — mapped into `ProductCardData.isTopPick`
- `src/lib/product-mappers.ts` — also maps it
- `src/components/shared/product-card.tsx` — `ProductCardData.isTopPick?: boolean` field declared

**What renders it:** nothing. Zero components read `item.isTopPick` anywhere in `src/`. The field travels the entire stack from CMS to card type and then dead-ends.

**Staging editorial data:** zero cruises and zero tours have `isTopPick == true`. Editors haven't used it because there's nothing to see when they toggle it.

**Two valid paths:**

1. **Implement the visual treatment** — add a "Top Pick" badge, ribbon, or highlight to `ProductCard` that renders when `item.isTopPick === true`. Requires a design decision (what does "Top Pick" look like vs the existing `badge` field and `featured` flag?). Once visible, editors can start marking real products and the data-to-UI cycle closes.

2. **Delete the field entirely** — remove from `sharedProductFields`, all queries, mappers, and types. Stop carrying dead code. If someone later designs a visual treatment, the schema addition is cheap (~15 min with `sharedProductFields`). This is the "don't pay for what you don't use" path.

**Recommended:** **Option 2 (delete)** unless there's a concrete design for the visual treatment in the next sprint. Carrying zombie schema creates drift risk — mappers, queries, and types all have to stay in sync for a field with no consumers, and any refactor touching them has to reason about a behavior that doesn't exist. Delete now, re-add with the real feature later.

**The counterargument:** `isTopPick` differs from `featured` in a meaningful way — `featured` is "show this prominently" while `isTopPick` would be "our editorial top choice, stronger than featured." That distinction IS useful for a travel agency positioning itself on curation. But intent without implementation is just schema pollution.

**When:** Decide during the homepage featured products follow-up. If the design pass for featured sections also produces a "Top Pick" visual, keep and implement. Otherwise delete.

**Owner:** TBD. Not a launch blocker either way.
