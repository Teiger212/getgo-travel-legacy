# Phase 11: Page Polish: Tours - Research

**Researched:** 2026-04-01
**Domain:** Tour listing and detail page polish — ImageGallery move, gallery wiring, filter reorder, detail page audit
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**D-01:** Move `ImageGallery` from `src/components/cruise/image-gallery.tsx` to `src/components/shared/image-gallery.tsx`. Update cruise detail import. Zero logic changes to the component.

**D-02:** Wire ImageGallery into tour detail page. Tour hero image becomes the first gallery image. Gallery data already fetched by `TOUR_BY_SLUG_QUERY` (includes `gallery[]` with LQIP). Same grid layout + lightbox with swipe/cross-fade as cruises.

**D-03:** If tour has no gallery images (only mainImage), render the current single hero image layout as fallback — don't show an empty gallery grid.

**D-04 (Claude's Discretion):** Audit and polish section ordering, spacing, highlight presentation, itinerary accordion, description/fullDescription hierarchy. Apply Phase 10 patterns (consistent `mt-X gap-X`, semantic spacing tiers from Phase 9.5).

**D-05:** Keep InquirySidebar as-is (not BookingStub). Tours don't need date picker or guest counter — simpler price + CTA + footnote is correct.

**D-06 (Claude's Discretion):** Typography/spacing parity with BookingStub (e.g., consistent `text-sm` for labels if applicable). Don't add features to InquirySidebar.

**D-07:** Reorder tour filter sections to match Phase 10's cruises pattern: **price first**, then duration, region, bestFor. Currently tours have region first.

**D-08:** No new filter types or quick-filter chips. Keep existing sidebar + mobile sheet pattern.

**D-09 (Claude's Discretion):** Audit card differentiation for tours. Polish within existing ProductCard contract.

**D-10:** No modifications to ListingPageLayout, FilterBar, ProductCard, or other shared components beyond the ImageGallery move.

### Claude's Discretion
- D-04: Detail page section ordering, spacing, highlight presentation, itinerary accordion, description/fullDescription hierarchy
- D-06: Typography/spacing parity with BookingStub for InquirySidebar labels
- D-09: Card differentiation audit for tour diversity (day trips vs multi-week, multiple regions)

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

## Summary

Phase 11 is a tightly scoped polish pass on the tour listing (`/tours`) and detail (`/tours/[slug]`) pages. The most substantive change is adding a photo gallery to tour detail pages — a component move + wire task using an already-complete, already-generic `ImageGallery`. Everything needed exists: the component is fully generic, the Sanity query already fetches `gallery[]` with LQIP metadata, and the i18n keys for gallery labels are already in all 5 locale files. No new schema, no new queries, no new translation keys.

The filter reorder (D-07) is a single-array reorder in `TourFilters` — the `sections` array in `tour-grid.tsx` currently puts `region` first; it needs to become `price → duration → region → bestFor` to match the cruises sidebar order established in Phase 10. This is a 4-line code change.

The detail page polish (D-04) requires reading the current tour detail page layout carefully and applying the Phase 9.5 spacing tiers and Phase 10 typographic standards — specifically: normalizing the two-column grid to `mt-8 gap-8 lg:grid-cols-[1fr_340px]`, auditing section `space-y-*` consistency, and ensuring `font-semibold` (not `font-bold`) is used per the two-weight rule.

**Primary recommendation:** Three discrete tasks — (1) move ImageGallery + update cruise import, (2) wire gallery into tour detail + fallback, (3) filter reorder + detail page spacing/typography polish.

---

## Standard Stack

No new libraries introduced. All work uses the established stack.

### Core (Existing — No Changes)
| Component | Location | Purpose |
|-----------|----------|---------|
| `ImageGallery` | `src/components/cruise/image-gallery.tsx` → moves to `src/components/shared/image-gallery.tsx` | Gallery grid + lightbox with swipe/keyboard nav |
| `TourFilters` | inside `src/components/tour/tour-grid.tsx` | Filter section configuration — filter order changed here |
| Tour detail page | `src/app/[locale]/(site)/tours/[slug]/page.tsx` | Gallery wired here, spacing/layout polished |
| `InquirySidebar` | `src/components/shared/inquiry-sidebar.tsx` | Sidebar kept as-is |
| `getCachedTour` | `src/sanity/lib/fetch.ts` | Already fetches `gallery[]` with LQIP — no query changes |

### No New Dependencies
This phase adds zero new npm packages. No new shadcn components needed. All shadcn blocks already present (Dialog, Button already used by ImageGallery).

---

## Architecture Patterns

### Pattern 1: ImageGallery Move (D-01)

**What:** File move from `src/components/cruise/image-gallery.tsx` to `src/components/shared/image-gallery.tsx`. Zero logic changes.

**What to update after move:**
- `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — import path changes from `@/components/cruise/image-gallery` to `@/components/shared/image-gallery`
- No other consumers exist currently

**Verification:** `grep -r "cruise/image-gallery"` should return 0 results after the move.

### Pattern 2: Tour Gallery Build Array (D-02)

Exact same pattern as cruise detail. Build `galleryImages` array from `tour.mainImage` + `tour.gallery`:

```typescript
// Source: src/app/[locale]/(site)/cruises/[slug]/page.tsx — existing pattern to replicate
const galleryImages: { url: string; alt: string; lqip?: string }[] = []

if (isSanityConfigured && tour.mainImage) {
  galleryImages.push({
    url: urlFor(tour.mainImage).width(1200).height(800).auto("format").quality(85).url(),
    alt: tour.mainImage?.alt || tour.name,
    lqip: getLqip(tour),
  })
}

if (isSanityConfigured && tour.gallery) {
  for (const img of tour.gallery) {
    galleryImages.push({
      url: urlFor(img).width(1200).height(800).auto("format").quality(85).url(),
      alt: img.alt || tour.name,
      lqip: getLqip(img),
    })
  }
}
```

Fallback (D-03): when `galleryImages.length === 0`, render the existing single hero `<Image>` with `aspect-[21/9]` — already in the page, just conditional.

### Pattern 3: Gallery Labels (already exist)

The `common` namespace already has all 7 gallery label keys used by `ImageGallery`:
- `morePhotos`, `viewAllPhotos`, `viewFullGallery`, `closeGallery`, `previousImage`, `nextImage`, `goToImage`

These are in `messages/en.json` under `"common"` at lines 70–76. All 5 locale files confirmed to have these keys (added in Phase 2, session note 2026-03-23). **No new i18n keys needed.**

### Pattern 4: Filter Section Reorder (D-07)

Current `sections` array order in `TourFilters` (line ~115 in `tour-grid.tsx`):
1. `region`
2. `duration`
3. `price`
4. `bestFor`

Target order (matches Phase 10 cruises):
1. `price`
2. `duration`
3. `region`
4. `bestFor`

This is a reorder of the `sections` array elements only. No logic changes to filter matching functions.

### Pattern 5: Detail Page Two-Column Grid Normalization (D-04)

Current tour detail page uses:
```tsx
// src/app/[locale]/(site)/tours/[slug]/page.tsx line 200
<div className="mt-12 grid gap-12 lg:grid-cols-3">
  <div className="lg:col-span-2 space-y-12">
```

Phase 10 UI-SPEC standard (from 10-UI-SPEC.md):
```tsx
// Target: normalize to this (same as cruise detail after Phase 10)
<div className="mt-8 gap-8 lg:grid-cols-[1fr_340px]">
```

**Key difference:** `mt-12 gap-12 lg:grid-cols-3` → `mt-8 gap-8 lg:grid-cols-[1fr_340px]`. The explicit `[1fr_340px]` gives the sidebar a fixed 340px width matching the cruise detail layout rather than a fluid 1/3.

### Pattern 6: Hero Image → Gallery Swap (D-02/D-03)

Current tour detail opens with:
```tsx
<FadeIn direction="up">
  <div className="relative mt-4 aspect-[21/9] overflow-hidden rounded-xl bg-neutral-200">
    <Image ... />
  </div>
</FadeIn>
```

After gallery wiring, this block is replaced by a conditional:
- `galleryImages.length > 0` → render `<ImageGallery images={galleryImages} labels={...} />`
- `galleryImages.length === 0` → render the existing single hero image block as-is (D-03 fallback)

The `<FadeIn>` wrapper stays. The `hero-sentinel` div stays immediately after the image block.

### Anti-Patterns to Avoid
- **Modifying ImageGallery logic during the move** — D-01 is explicit: zero logic changes, file move only
- **Using `font-bold` (700)** — Phase 10 UI-SPEC enforces two weights only: 400 body, 600 semibold. Tour detail currently uses `font-bold` on the H1 (line 156). Replace with `font-semibold`.
- **Adding `text-xs`** — Phase 10 collapsed text-xs into text-sm. InquirySidebar footnote currently uses `text-xs text-muted-foreground` — align to `text-sm text-muted-foreground` per D-06 parity with BookingStub.
- **Modifying shared components** — D-10 prohibits changes to ListingPageLayout, FilterBar, ProductCard, etc.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Gallery lightbox with swipe | Custom dialog + gesture system | Existing `ImageGallery` (moved to shared/) | Already handles keyboard nav, cross-fade, touch gestures, LQIP, reduced-motion |
| Gallery i18n labels | New translation keys | Existing `common.*` keys (morePhotos, viewAllPhotos, etc.) | Already in all 5 locale files |
| Tour Sanity gallery fetch | New GROQ query | Existing `TOUR_BY_SLUG_QUERY` | Already fetches `gallery[]{ ..., "lqip": asset->metadata.lqip }` |
| LQIP extraction | Inline asset dereferencing | `getLqip()` from `@/lib/utils` | Handles the `lqip` field correctly |
| Filter active state / URL | Custom useState | Existing `useFilterState` hook | Already wired with URL params, clear all, active count |

**Key insight:** Every building block for this phase is already in place. The work is assembly and polish, not construction.

---

## Common Pitfalls

### Pitfall 1: TypeScript Type for `tour.gallery`
**What goes wrong:** `tour.gallery` is typed from `TOUR_BY_SLUG_QUERY_RESULT` (auto-generated). The gallery images may include fields beyond `url`/`alt`/`lqip`. Calling `urlFor(img)` requires `img` to be a Sanity image reference type.
**Why it happens:** The generated type for gallery items is `{ asset?: { _ref: string; _type: string } & ...; lqip?: string; alt?: string; ... }` — you need to call `urlFor(img)` (the whole object), not `urlFor(img.url)`.
**How to avoid:** Follow the exact pattern from cruise detail page (line 163–170 of cruise detail). `urlFor(img)` takes the whole gallery item object. `getLqip(img)` handles the LQIP field extraction.

### Pitfall 2: Import Path After Move
**What goes wrong:** After moving `image-gallery.tsx` to `shared/`, the cruise detail page import breaks with module not found.
**Why it happens:** The move must update the cruise detail page import simultaneously.
**How to avoid:** Update both files in the same commit: move the file + update `cruises/[slug]/page.tsx` import from `@/components/cruise/image-gallery` to `@/components/shared/image-gallery`.

### Pitfall 3: `hero-sentinel` Position After Gallery
**What goes wrong:** `StickyMobileCTA` watches `#hero-sentinel` to determine when to show/hide. Moving from a single hero image to the gallery changes where the sentinel should live.
**Why it happens:** The sentinel must be placed *after* the gallery/hero block so the sticky bar appears after the user scrolls past the image.
**How to avoid:** Keep `<div id="hero-sentinel" />` immediately after the gallery/hero conditional block, same position as current.

### Pitfall 4: InquirySidebar `text-xs` footnote
**What goes wrong:** The current InquirySidebar has `text-xs text-muted-foreground` on the footnote (line 59 of inquiry-sidebar.tsx). Phase 10 UI-SPEC abolished `text-xs`.
**Why it happens:** D-06 calls for typography parity with BookingStub without adding features.
**How to avoid:** Change InquirySidebar `text-xs` → `text-sm` on the footnote paragraph. This is a 1-line change in `inquiry-sidebar.tsx`. Verify this does not violate D-10 — `inquiry-sidebar.tsx` is in `shared/` but is NOT listed in the "do NOT modify" list (which covers ListingPageLayout, FilterBar, ProductCard, filter-bar). InquirySidebar is listed in "Shared Components (do NOT modify)" in 11-CONTEXT.md line 69. **Resolve: D-10 says "no modifications to ListingPageLayout, FilterBar, ProductCard, or other shared components beyond the ImageGallery move."** This includes InquirySidebar. The `text-xs` fix must happen *on the tour detail page call site* — not in the component itself. Use a wrapper or override class if needed, or accept `text-xs` as-is.

### Pitfall 5: `mt-12 gap-12` → `mt-8 gap-8` Grid Change
**What goes wrong:** Changing grid spacing may shift the InquirySidebar vertical position relative to content sections.
**Why it happens:** The sidebar uses `sticky top-20` — tighter grid gap means the sidebar top aligns slightly differently.
**How to avoid:** After making the grid change, visually verify the sidebar sticky position still works correctly at both mobile and desktop breakpoints. The `top-20` value (80px) is already normalized and should be unaffected by the grid gap change.

### Pitfall 6: Tour `font-bold` → `font-semibold` on H1
**What goes wrong:** The tour detail H1 uses `font-bold` which violates the Phase 10 two-weight rule (400 body, 600 semibold only).
**Why it happens:** Phase 10 UI-SPEC explicitly states "No `font-bold` (700) in this phase." Tour detail wasn't polished in Phase 10.
**How to avoid:** Change `font-bold` → `font-semibold` on the tour H1 (line 156 of tour detail page). The cruise H1 was already normalized in earlier phases.

---

## Code Examples

### Gallery Integration in Tour Detail Page
```typescript
// Source: pattern from src/app/[locale]/(site)/cruises/[slug]/page.tsx
// Wire into tours/[slug]/page.tsx — add ImageGallery import from shared

import { ImageGallery } from "@/components/shared/image-gallery"
import { getLqip } from "@/lib/utils"

// Build gallery array (same pattern as cruise detail):
const galleryImages: { url: string; alt: string; lqip?: string }[] = []
if (isSanityConfigured && tour.mainImage) {
  galleryImages.push({
    url: urlFor(tour.mainImage).width(1200).height(800).auto("format").quality(85).url(),
    alt: tour.mainImage?.alt || tour.name,
    lqip: getLqip(tour),
  })
}
if (isSanityConfigured && tour.gallery) {
  for (const img of tour.gallery) {
    galleryImages.push({
      url: urlFor(img).width(1200).height(800).auto("format").quality(85).url(),
      alt: img.alt || tour.name,
      lqip: getLqip(img),
    })
  }
}

// In JSX (replacing the single hero image block):
<FadeIn direction="up">
  {galleryImages.length > 0 ? (
    <ImageGallery
      images={galleryImages}
      labels={{
        morePhotos: tc("morePhotos", { count: "{count}" }),
        viewAllPhotos: tc("viewAllPhotos", { count: "{count}" }),
        viewFullGallery: tc("viewFullGallery"),
        closeGallery: tc("closeGallery"),
        previousImage: tc("previousImage"),
        nextImage: tc("nextImage"),
        goToImage: tc("goToImage", { number: "{number}" }),
      }}
    />
  ) : (
    <div className="relative mt-4 aspect-[21/9] overflow-hidden rounded-xl bg-neutral-200">
      <Image src={mainImageUrl} alt={tour.mainImage?.alt || tour.name} fill
        className="object-cover" priority
        sizes="(max-width: 1280px) 100vw, 1280px"
        {...(mainImageLqip ? { placeholder: "blur" as const, blurDataURL: mainImageLqip } : {})}
      />
    </div>
  )}
</FadeIn>
<div id="hero-sentinel" />
```

### Filter Section Reorder in TourFilters
```typescript
// Source: src/components/tour/tour-grid.tsx — reorder sections array
// CURRENT order: region → duration → price → bestFor
// TARGET order:  price → duration → region → bestFor
const sections: FilterSection[] = useMemo(
  () => [
    {
      id: "price",       // MOVED FIRST
      label: tl("priceRange"),
      options: [ ... ],
      activeValues: getParamValues("price"),
      onChange: (value, checked) => handleMultiChange("price", value, checked),
    },
    {
      id: "duration",    // SECOND
      ...
    },
    {
      id: "region",      // THIRD (was first)
      ...
    },
    {
      id: "bestFor",     // FOURTH (unchanged)
      ...
    },
  ],
  [t, tl, tc, getParamValues, handleMultiChange],
)
```

### Two-Column Grid Normalization
```tsx
// Source: Phase 10 UI-SPEC standard + src/app/[locale]/(site)/tours/[slug]/page.tsx line 200
// BEFORE:
<div className="mt-12 grid gap-12 lg:grid-cols-3">
  <div className="lg:col-span-2 space-y-12">

// AFTER (matches cruise detail Phase 10 standard):
<div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
  <div className="space-y-12">  {/* col-span-2 removed — not needed with named columns */}
```

---

## Component Inventory Summary

### Files Changed This Phase

| File | Change Type | Decision |
|------|-------------|---------|
| `src/components/cruise/image-gallery.tsx` | DELETE (moved) | D-01 |
| `src/components/shared/image-gallery.tsx` | CREATE (moved from cruise/) | D-01 |
| `src/app/[locale]/(site)/cruises/[slug]/page.tsx` | UPDATE import path only | D-01 |
| `src/app/[locale]/(site)/tours/[slug]/page.tsx` | Add gallery, normalize grid/typography | D-02, D-03, D-04 |
| `src/components/tour/tour-grid.tsx` | Reorder filter sections array | D-07 |

### Files NOT Changed

Per D-10 — all shared components are off-limits (ListingPageLayout, FilterBar, ProductCard, FilterSidebar, StaggerGrid, ProductGridSkeleton, InquirySidebar). The InquirySidebar `text-xs` issue (Pitfall 4) should be left as-is rather than modify the shared component.

---

## Detail Page Section Ordering Audit (D-04)

Current tour detail content column order:
1. Description (`text-lg leading-relaxed`)
2. Full Description (PortableText prose)
3. Highlights (Check icon list, 2-col grid)
4. Itinerary (Accordion)
5. Includes / Excludes (InclusionsExclusions)

**Assessment:** The current order is reasonable. For a tour, description → expanded description → highlights → itinerary → includes/excludes is a natural narrative flow. No reorder recommended.

**Spacing audit:**
- Main content column uses `space-y-12` — consistent, keep
- H2 sections (`tourHighlights`, `itinerary`) use `text-xl font-semibold` — correct per Phase 10 UI-SPEC
- H1 uses `text-3xl font-bold` — change to `font-semibold` per two-weight rule (D-04 discretion)
- Info bar uses `text-sm text-muted-foreground` — correct
- Accordion uses shadcn defaults — keep

**Grid normalization:** `mt-12 grid gap-12 lg:grid-cols-3` → `mt-8 grid gap-8 lg:grid-cols-[1fr_340px]` per Phase 10 UI-SPEC standard.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Playwright 1.58.2 (E2E) |
| Config file | `playwright.config.ts` |
| Quick run command | `pnpm exec playwright test --grep "tours"` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map

This phase covers no formal v1 requirements (polish pass). Verification is visual/functional:

| Behavior | Test Type | Notes |
|----------|-----------|-------|
| ImageGallery renders on tour detail | Manual visual | Playwright could assert `.grid` exists where gallery is |
| Gallery lightbox opens on image click | Manual | Existing gallery E2E coverage from cruise pages applies pattern |
| Single-image fallback renders correctly | Manual | When `gallery[]` is empty |
| Filter section order: price first | Manual inspection | Check DOM order in tour filter sidebar |
| No TypeScript errors | Automated | `pnpm exec tsc --noEmit` |
| No Biome errors | Automated | `pnpm exec biome check src/` |

### Phase Gate
Type check + Biome must pass before `/gsd:verify-work`:
```bash
pnpm exec tsc --noEmit && pnpm exec biome check src/
```

---

## Environment Availability

Step 2.6: SKIPPED — no external dependencies. This phase is pure code changes: file move, import updates, JSX wiring, array reorder.

---

## Open Questions

1. **InquirySidebar `text-xs` footnote**
   - What we know: D-10 prohibits modifying shared components. InquirySidebar footnote uses `text-xs`. Phase 10 UI-SPEC abolished `text-xs`.
   - What's unclear: Whether this 1-line fix qualifies as "beyond the ImageGallery move" or is a spirit-of-the-law violation.
   - Recommendation: Leave `text-xs` in InquirySidebar unchanged. The tour detail page references it via props — the visual impact is minimal and the constraint is clear.

2. **Tour card differentiation (D-09 discretion)**
   - What we know: Tours have more diversity than cruises (day trips to multi-week, 1 region to 5+ regions). The existing `locationLabel` prop shows only the first region.
   - What's unclear: Whether showing additional metadata (e.g., duration badge, multi-region indicator) meaningfully helps scannability without modifying ProductCard.
   - Recommendation: Audit the current card rendering in TourGrid's `ProductCard` call site. If `durationDays` or multi-region context can be surfaced through existing ProductCard props (e.g., `locationLabel` showing "3 regions" instead of just the first region), make that improvement within the current contract. No new props.

3. **`main` element padding on tour detail**
   - What we know: Current tour detail uses `py-16 pb-20 sm:py-24 lg:pb-24` — this is the same as cruise detail.
   - What's unclear: Phase 9.5 D-14 normalized this "in-place" but it's unclear if the tour detail was updated or only cruise detail.
   - Recommendation: Keep existing `py-16 pb-20 sm:py-24 lg:pb-24` — consistent with cruise detail, no change needed.

---

## Sources

### Primary (HIGH confidence)
- Direct code audit: `src/components/cruise/image-gallery.tsx` — verified component interface, exports, logic
- Direct code audit: `src/components/tour/tour-grid.tsx` — verified current filter section order
- Direct code audit: `src/app/[locale]/(site)/tours/[slug]/page.tsx` — verified current layout structure
- Direct code audit: `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — verified galleryImages build pattern to replicate
- Direct code audit: `src/sanity/lib/queries.ts` — verified `TOUR_BY_SLUG_QUERY` includes `gallery[]` with LQIP
- Direct code audit: `messages/en.json` — verified all 7 gallery i18n keys exist in `common` namespace
- `.planning/phases/11-page-polish-tours/11-CONTEXT.md` — locked decisions D-01 through D-10
- `.planning/phases/10-page-polish-cruises/10-UI-SPEC.md` — typography/spacing/grid standards

### Secondary (MEDIUM confidence)
- `.planning/phases/09.5-cross-page-design-consistency/09.5-CONTEXT.md` — spacing tier system
- `.planning/STATE.md` — session history confirming Phase 10 Plan 01 completion

---

## Metadata

**Confidence breakdown:**
- Component move (D-01): HIGH — file is fully generic, only import path changes
- Gallery wiring (D-02/D-03): HIGH — exact pattern exists in cruise detail, query already fetches gallery data, i18n keys already exist
- Filter reorder (D-07): HIGH — array reorder, no logic changes
- Detail page polish (D-04): HIGH — specific values from Phase 10 UI-SPEC are documented
- InquirySidebar (D-05/D-06): HIGH — keep as-is with minor `text-xs` caveat

**Research date:** 2026-04-01
**Valid until:** 2026-05-01 (stable stack, no fast-moving dependencies)
