# Phase 13 Scope Research: Contextual Catalog Links on Blog Posts

## What blog post data is available

**blogPost schema** (`src/sanity/schemas/blog-post.ts`):
- `category` — string enum: `travel-tips`, `destination-guides`, `cruise-reviews`, `culture-history`, `food-drink`, `planning-logistics`
- `regions` — string array, same 11 region values as tours (`halong`, `hanoi`, `sapa`, `northeast`, `ninhbinh`, `hue`, `hoian`, `centralHighlands`, `southCoast`, `hochiminh`, `mekong`)
- `relatedProducts` — array of references to `tour` or `cruise` documents (already in schema, already fetched in `BLOG_POST_BY_SLUG_QUERY` with `_type`, `slug`, `name`, `description`)

**What the query returns** (`BLOG_POST_BY_SLUG_QUERY`):
- `category`, `regions` (from list query only — **not currently in detail query**)
- `relatedProducts[]->{ _type, slug, mainImage, lqip, name, description }` — resolved with translations

**Current blog detail page** (`blog/[slug]/page.tsx`):
- Uses `category` for badge display
- Does NOT use `regions` (fetched in list query but not detail query)
- Does NOT render `relatedProducts` at all
- Ends with a generic `CtaSection` hardcoded to `/cruises` + `/contact`

## What filter params catalog pages accept

**Tours** (`/tours`) — URL params via `useFilterState`:
- `region` — comma-separated region values (e.g., `?region=halong,sapa`)
- `duration` — `day`, `short`, `medium`, `long`
- `price` — `under100`, `100to300`, `300plus`
- `bestFor` — `couples`, `families`, `solo`, etc.
- `sort` — `rating`, `price-asc`, `price-desc`, `duration`, `name`

**Cruises** (`/cruises`) — URL params via `useFilterState`:
- `duration` — `day`, `overnight`, `multi`
- `price` — `under100`, `100to300`, `300plus`
- `location` — `halong`, `lanha`, `baitulong`
- `rating` — `4plus`, `4.5plus`
- `bestFor` — same as tours

## Implementation approaches

### A. Use existing Sanity fields (recommended)
Derive the CTA from `category` + `regions` already on the blogPost:
- `category === "cruise-reviews"` → link to `/cruises`
- `regions` present → link to `/tours?region={regions[0]}`
- Both → show both links
- Neither → fall back to current generic CTA

Pros: No schema changes, no Sanity Studio work needed. Ship today.
Cons: Category is coarse (only 6 values, only one is cruise-specific). Region links are straightforward but cruise links lack useful filters.

### B. Add a `catalogLink` structured field to blogPost schema
New Sanity field — object with `{ type: "tours"|"cruises"|"both", region?: string, cruiseFilter?: object, label?: string }`.
Editors can set exactly where the post should link.

Pros: Full editorial control, can set custom labels.
Cons: Requires schema migration, Studio training, and every existing post needs backfill.

### C. Hybrid — auto-derive + optional override
Use approach A as default, but add an optional `catalogLink` override field. If set, it wins; otherwise, auto-derive from category/regions.

Pros: Best of both worlds — works immediately, allows editorial refinement later.
Cons: Slightly more complex logic, schema change still needed for override.

## Open questions

1. **Cruise filter specificity** — For cruise-related posts, what filter makes sense? `category=cruise-reviews` could link to `/cruises` unfiltered (there are only ~10 cruises). Or we could use `bestFor` if a post is about luxury cruises, budget cruises, etc. Is unfiltered `/cruises` acceptable?

2. **Multiple regions** — If a post covers multiple regions (e.g., "Best of Northern Vietnam" with `regions: [halong, sapa, hanoi]`), should we link to all three separately, just the first, or not filter at all?

3. **Editorial tone** — Should the CTA feel like an inline editorial recommendation ("Explore more tours in Ha Long Bay") or a styled callout box? Current `CtaSection` is a boxed callout — should we keep that pattern or go more editorial?

4. **relatedProducts** — The schema already supports linking specific tours/cruises. Should we also render those as individual product cards below the article body, or just use them to determine the catalog link?

5. **Scope of "regions" in detail query** — `regions` is fetched in the blog list query but NOT in the detail query. Need to add it to `BLOG_POST_BY_SLUG_QUERY`. Trivial fix.
