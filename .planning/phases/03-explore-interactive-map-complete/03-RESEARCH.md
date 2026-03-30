# Phase 03: Explore / Interactive Map (Complete) — Research

**Researched:** 2026-03-24
**Domain:** Interactive SVG map, URL-driven state, Embla Carousel, Sanity existence queries, Framer Motion accessibility
**Confidence:** HIGH (codebase-sourced, no stale library guesswork)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** No tour/cruise counts displayed anywhere (not on cards, not in sidebar). Keep the UI clean — just region name, description, and image.
- **D-02:** When a region has zero products for a type (e.g., no cruises in Mekong Delta), hide the link entirely. Use a lightweight Sanity query to check existence (boolean), not full counts.
- **D-03:** Region selection state is URL-driven (`/explore?region=haLongBay`). Shareable links, browser back/forward works.
- **D-04:** E2E test the full deep-link flow: click region → navigate to `/tours?region=X` → verify filter is active and cards match region.
- **D-05:** "See tours in [region]" navigates to `/tours?region={regionId}` with the region filter pre-applied. The tour grid must show the filter as active (visible chip/select state) on arrival.
- **D-06:** "See cruises in [region]" navigates to `/cruises?region={regionId}` — same pattern.
- **D-07:** Deep-links must be crawlable `<a href>` elements, not JS-only navigation.
- **D-08:** High polish — Claude's creative direction + impeccable skills (`/impeccable:frontend-design` for map component, `/impeccable:animate` for transitions).
- **D-09:** Subtle gradient fills per region matching the emerald/golden-hour palette. Editorial, magazine-quality feel.
- **D-10:** Labels alongside map in sidebar (current pattern). Not overlaid on SVG.
- **D-11:** Keep existing province hover tooltip (region name, animated motion.div). Optionally enhance during polish pass.
- **D-12:** ARIA labels on interactive SVG path elements (province names). SEO-relevant — screen readers and crawlers benefit.
- **D-13:** Tab-focusable sections (not individual provinces), Enter to select. Basic keyboard nav only.
- **D-14:** `prefers-reduced-motion` fallback for AnimatePresence transitions.
- **D-15:** SVG map hidden below `lg` breakpoint. Replace vertical card grid with horizontal scroll carousel (use existing Embla Carousel).
- **D-16:** Rich region cards: thumbnail image + region name + short description. No tour/cruise counts on cards.
- **D-17:** Cards link to filtered listings (same deep-link pattern as desktop map).

### Claude's Discretion

- Performance optimization approach (lazy loading map SVG, image optimization)
- Carousel pagination indicators and snap behavior
- Map gradient color values and hover state transitions
- SEO structured data for explore page (if needed beyond current implementation)
- Region card aspect ratios and image sizing

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| EXPL-01 | Interactive Vietnam map with region drill-down is complete and functional | URL-driven state via `useSearchParams` + `useRouter.replace`, existing master→detail flow, Framer Motion AnimatePresence |
| EXPL-02 | Clicking a region shows filtered tours AND cruises available in that area | `TourGrid` already reads `?region=` from URL; cruise `?region=` filter must be added; Sanity existence queries needed |
| EXPL-03 | Explore page is accessible — keyboard-navigable, ARIA labels, prefers-reduced-motion fallback | SVG `role="img"` already present; `useReducedMotion` from Framer Motion; tab focus + Enter on section buttons |
</phase_requirements>

---

## Summary

The explore page map infrastructure is substantially built. `VietnamMap` + `MasterView` + `DetailView` components exist; province-to-region mapping, color system, and section viewBoxes are all defined. The gap is not "building the map" — it is wiring URL state, hardening accessibility, upgrading the mobile experience to a carousel, and ensuring both tour and cruise deep-links work end-to-end.

The critical integration gap is the cruise side: `cruise-filters.tsx` has no `?region=` parameter at all (confirmed by code search). Tours already handle `?region=` fully — `useFilteredTours` reads it, `TourGrid` re-fetches on change, and `fetchTours()` accepts an optional `region` arg. The cruise side needs equivalent region awareness added.

D-02 (hide links when no products exist) requires new lightweight Sanity existence queries. The pattern is already established in `queries.ts` using `count(*[...])` — a boolean existence check is a minimal variant of this.

**Primary recommendation:** Three plans map cleanly to the three requirements. Plan 3.1 focuses on URL state + accessibility. Plan 3.2 adds the cruise region filter and deep-link E2E tests. Plan 3.3 upgrades mobile to carousel + SEO hardening.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| framer-motion | 12.36.0 | AnimatePresence master→detail, useReducedMotion | Already in project, used throughout |
| embla-carousel-react | 8.6.0 | Mobile horizontal scroll carousel | Already installed, used in ui/carousel.tsx |
| next-intl | 4.8.3 | `useRouter`, `usePathname`, `useSearchParams` | Project i18n standard |
| @svg-maps/vietnam | 2.0.0 | Province SVG paths | Already in use in DetailView |
| next/image | (Next.js 16) | Region card images with LQIP | Required for LCP + lazy loading |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| next-sanity (GROQ) | (via sanity 5.16) | Existence queries per region | Plan 3.2 — hide links with no products |
| shadcn/ui Carousel | (ui wrapper) | Wraps Embla with prev/next controls | Available but may overkill for simple swipe; use raw Embla if simpler |

**Installation:** No new packages required. All dependencies are already in the project.

---

## Architecture Patterns

### URL-Driven Region State (EXPL-01)

The map must become URL-driven. Current state is local React state (`useState<SectionId | null>`). This must be lifted to URL params.

**Pattern:** `VietnamMap` reads `?region={regionId}` from `useSearchParams()`, plus `?section={north|central|south}` to track drill-down level. Use `router.replace()` on region/section change so back-button works.

**Important:** `useSearchParams` in Next.js App Router requires the component to be wrapped in `<Suspense>` at the page level (or in its own boundary). The existing explore page does NOT have a Suspense boundary around `VietnamMap`. This must be added.

```typescript
// Source: codebase — tour-grid.tsx uses same pattern
const searchParams = useSearchParams()
const router = useRouter()
const pathname = usePathname()

const setParam = (key: string, value: string) => {
  const params = new URLSearchParams(searchParams.toString())
  params.set(key, value)
  router.replace(`${pathname}?${params.toString()}`, { scroll: false })
}
```

### Sanity Existence Queries (D-02)

Check whether any product exists for a region — do not fetch count. Boolean check is cheaper.

```typescript
// Pattern: GROQ count → boolean
// Source: queries.ts — TOURS_COUNT_BY_REGION_QUERY pattern
export const REGION_HAS_TOURS_QUERY = groq`count(*[_type == "tour" && region == $region]) > 0`
export const REGION_HAS_CRUISES_QUERY = groq`count(*[_type == "cruise" && region == $region]) > 0`
```

These run at SSR time on the explore page (or as server data fetched per-section). Keep them cheap — no full document fetch.

**Note:** Cruise documents do not have a `region` field currently (cruises use `location` for Ha Long/Lan Ha/Bai Tu Long sub-areas). This means REGION_HAS_CRUISES_QUERY will return false for all regions except possibly `halong`. The `halong` region special case: `href: "/cruises"` (no region param) is already in `regions.ts`. The planner should validate whether a cruise `region` field exists in the Sanity schema or if only `halong` ever links to `/cruises`.

### Cruise Region Deep-Link (D-06)

The cruise filter bar (`cruise-filters.tsx`) currently has no `?region=` awareness. To support `/cruises?region=halong`:

1. Add `region` to `use-filtered-cruises.ts` hook's read of searchParams
2. Render a visible "Region" filter chip or select in `CruiseFilters` when `?region=` is present
3. Filter the cruise list by region

However, cruises only exist for Ha Long Bay sub-areas — a `region=halong` filter on the cruise page may show all cruises (since all are Ha Long). The active chip should still render to confirm the filter is "applied."

### Embla Carousel for Mobile (D-15)

The existing `ui/carousel.tsx` is a full shadcn wrapper around Embla with prev/next arrow buttons. For a full-width swipe carousel (region cards), raw `useEmblaCarousel` gives more layout control.

**Recommended pattern:**
```typescript
// Source: ui/carousel.tsx wraps this pattern
import useEmblaCarousel from "embla-carousel-react"

const [emblaRef, emblaApi] = useEmblaCarousel({
  align: "start",
  containScroll: "trimSnaps",
  dragFree: false,       // snap to cards
})
```

**Layout:** Horizontal scroll container, each card `w-[calc(80vw-2rem)]` or `w-72` to show partial next card (signals scrollability). Use `overflow-hidden` on wrapper, no scrollbar visible.

**Pagination dots:** Simple dot indicators from `emblaApi.scrollSnapList()` — low complexity, good UX. Use `selectedScrollSnap` listener for active dot.

### Accessibility (EXPL-03)

**Current state from code review:**
- SVG sections in `MasterView` use `<button type="button">` — already keyboard focusable and clickable via Enter/Space. No change needed for master view.
- SVG province `<path>` elements in `DetailView` have click/hover handlers but NO keyboard focus or ARIA label. These must not become focusable (D-13 says focus is on sections, not provinces).
- `role="img"` + `aria-label` already exist on the SVG wrapper per section (from `sectionAriaKey`).
- `useReducedMotion` from Framer Motion is already used in `FadeIn` and `StaggerChildren` (Phase 2 work). Must add to `VietnamMap`'s AnimatePresence transitions.

**Required ARIA additions (D-12):**
- Province `<path>` elements that are clickable (have a `regionId`) should get `role="img"` and `aria-label={t('region_' + regionId)}`. Non-clickable provinces need `aria-hidden="true"`.
- Alternatively (simpler): since provinces are within an SVG with `role="img"`, individual paths do not need explicit ARIA if the parent SVG is labeled. Screen readers treat the SVG as an atomic image. The sidebar `RegionCard` links provide the navigable alternative. This meets WCAG 2.1 AA via "alternative accessible mechanism."

**prefers-reduced-motion:**
```typescript
// Source: src/components/animations/fade-in.tsx — existing pattern
const shouldReduceMotion = useReducedMotion()
// Pass to AnimatePresence or motion.div:
transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
```

### RegionCard Component (sidebar)

Current `RegionCard` in `map-detail-view.tsx` links to `region.href` which is either `/cruises` or `/tours?region=X`. With D-02, the link must conditionally render based on existence check data. The card shows two links: "See tours" and "See cruises" — but only when products exist.

Current `TourismRegion.href` in `regions.ts` is a single href. The schema must evolve to support separate tour/cruise links with conditional rendering. This is a data model change in `regions.ts` and `DetailView`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Horizontal swipe carousel | Custom overflow-scroll + touch handlers | `useEmblaCarousel` | Snap alignment, momentum, accessibility, existing in project |
| URL state management | Custom event bus or context | `useSearchParams` + `router.replace` | Already established pattern in tour-grid.tsx and cruise-filters.tsx |
| LQIP blur-up | Custom blur component | `next/image` with `placeholder="blur"` + `blurDataURL` | Already used throughout (map-section-picker.tsx, region-cards.tsx) |
| Province hover state | Custom tooltip | Existing `AnimatePresence` motion.div tooltip in DetailView | Already built and working |
| Existence checks | Fetching full documents | GROQ `count(...)` boolean | Faster, cheaper on Sanity CDN |

---

## Deep-Link Integration Analysis

### Tour Deep-Link (WORKING — verify only)

`/tours?region=halong` works end-to-end today:
1. `TourGrid` reads `region` from `useSearchParams`
2. `useEffect` re-fetches via `fetchTours(0, end, locale, region)` when `region` changes
3. `TourFilters` renders a `Select` with `value={region}` — shows active state
4. `TOURS_COUNT_BY_REGION_QUERY` and `toursPaginatedByRegionQuery` exist in queries.ts

**Gap:** The `TourFilters` region `Select` does not show an active visual chip — it shows the value in the select trigger. This may or may not be "visible" enough per D-05. Verify with a dev server test.

### Cruise Deep-Link (NOT YET IMPLEMENTED)

`/cruises?region=halong` currently does nothing:
1. `use-filtered-cruises.ts` — no `region` param read (confirmed by grep: no matches)
2. `cruise-filters.tsx` — no region select or chip rendered
3. No visible indication the filter is "active"

**What needs building:**
- Read `location` (not `region`) from URL for cruises — since cruises use `location` not `region`
- OR: Map `?region=halong` → show all cruises (since all cruises are Ha Long Bay)
- The simplest approach: if `?region=halong` arrives, pre-select `location=halong` in cruise filters OR show a read-only "Filtered: Ha Long Bay" badge and clear button

### URL State for VietnamMap (D-03)

Currently `VietnamMap` uses `useState` — no URL sync. The component must:
1. Read `?section={north|central|south}` from URL for drill-down level
2. Read `?region={regionId}` (optional) for direct deep-link to a region
3. Write to URL on user interaction via `router.replace`

This is a client-side only change — no server changes needed.

---

## Common Pitfalls

### Pitfall 1: useSearchParams Suspense Boundary
**What goes wrong:** `useSearchParams()` requires a `<Suspense>` boundary. If `VietnamMap` adds `useSearchParams` without a boundary in `explore/page.tsx`, the build will fail or the page will be forced to dynamic.
**Why it happens:** Next.js App Router requires opt-in Suspense for client-side search param access.
**How to avoid:** Wrap `<VietnamMap />` in `<Suspense fallback={<MapSkeleton />}>` in `explore/page.tsx`.
**Warning signs:** Build output: "useSearchParams() should be wrapped in a suspense boundary"

### Pitfall 2: Cruise Region Field Missing in Sanity
**What goes wrong:** `REGION_HAS_CRUISES_QUERY` with `region == $region` returns 0 for all regions because cruise documents use `location` (halong/lanha/baitulong), not `region`.
**Why it happens:** Cruise schema predates the region system.
**How to avoid:** Before writing existence queries for cruises, verify the Sanity cruise schema has a `region` field. If absent: `halong` is the only cruise-linked region and links directly to `/cruises` (no filter needed). All other regions should hide the cruise link.
**Warning signs:** Sanity query returning false for halong when cruises clearly exist.

### Pitfall 3: TourismRegion.href Single Link vs Two Links
**What goes wrong:** `regions.ts` has a single `href` per region. D-02 requires conditionally showing "See tours" AND "See cruises" links, each dependent on existence. The current data shape cannot express this.
**Why it happens:** The original design assumed one primary link per region.
**How to avoid:** Update `TourismRegion` interface to support `tourHref?: string` and `cruiseHref?: string`, or pass existence booleans as props to `RegionCard`. Existence data is fetched at SSR time and passed down.
**Warning signs:** RegionCard trying to conditionally render but having no data about which links exist.

### Pitfall 4: Embla + Tailwind overflow-hidden on parent
**What goes wrong:** Embla carousel appears broken (won't scroll) because an ancestor has `overflow-hidden` set.
**Why it happens:** Embla's drag/scroll needs the overflow to be on the Embla container specifically.
**How to avoid:** Apply `overflow-hidden` only to the Embla ref element, not parent containers.
**Warning signs:** Carousel renders but dragging/swiping has no effect.

### Pitfall 5: RegionCards lg:hidden not matching VietnamMap lg:block
**What goes wrong:** Both mobile and desktop show content simultaneously, or both hide.
**Why it happens:** Breakpoint inconsistency between components.
**How to avoid:** Verify `VietnamMap` is wrapped in `hidden lg:block`, `RegionCards` root has `lg:hidden` (already in place from Phase 2.3 — `D-40 pre-resolved`).
**Warning signs:** Duplicate regions shown on md breakpoint.

---

## Code Examples

### URL-Driven VietnamMap Shell
```typescript
// Source: Pattern from src/components/tour/tour-grid.tsx
"use client"
import { useSearchParams } from "next/navigation"
import { useRouter, usePathname } from "@/i18n/navigation"

export function VietnamMap({ className }: VietnamMapProps) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const selectedSection = searchParams.get("section") as SectionId | null
  const selectedRegion = searchParams.get("region") ?? null

  const handleSelectSection = (id: SectionId) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("section", id)
    params.delete("region")
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const handleBack = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete("section")
    params.delete("region")
    router.replace(`${pathname}${params.size ? `?${params}` : ""}`, { scroll: false })
  }
  // ...
}
```

### Embla Mobile Carousel Shell
```typescript
// Source: src/components/ui/carousel.tsx wraps this API
import useEmblaCarousel from "embla-carousel-react"

export function RegionCarousel({ regions }: { regions: TourismRegion[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
  })

  return (
    <div className="overflow-hidden" ref={emblaRef}>
      <div className="flex gap-4">
        {regions.map((region) => (
          <div key={region.id} className="flex-[0_0_72vw] sm:flex-[0_0_320px]">
            <RegionCard region={region} />
          </div>
        ))}
      </div>
    </div>
  )
}
```

### Existence Query Pattern
```typescript
// Source: queries.ts — extending existing pattern
export const REGION_HAS_TOURS_QUERY = groq`count(*[_type == "tour" && region == $region]) > 0`
// Returns: boolean (true/false)

// In explore/page.tsx — run in parallel with other queries
const [cruises, tours, regionHasTours] = await Promise.all([
  sanityFetch({ query: FEATURED_CRUISES_QUERY, params: { language: locale } }),
  sanityFetch({ query: FEATURED_TOURS_QUERY, params: { language: locale } }),
  sanityFetch({ query: REGION_HAS_TOURS_QUERY, params: { region: "halong" } }),
])
```

### prefers-reduced-motion in AnimatePresence
```typescript
// Source: Pattern from src/components/animations/fade-in.tsx
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"

export function VietnamMap() {
  const shouldReduceMotion = useReducedMotion()
  const transitionConfig = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.3, ease: "easeInOut" }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        transition={transitionConfig}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* ... */}
      </motion.div>
    </AnimatePresence>
  )
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Local useState for section | URL-driven (to be implemented) | This phase | Enables shareable links, back/forward |
| Single href per region | Separate tour/cruise hrefs | This phase | Enables D-02 hide-if-no-products |
| Static card grid (mobile) | Horizontal Embla carousel | This phase | Swipeable, aspirational feel |

---

## Environment Availability

Step 2.6: SKIPPED — this phase is purely code changes within the existing Next.js project. No new external services, CLIs, or runtimes required.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Playwright 1.58.2 |
| Config file | `playwright.config.ts` (root) |
| Quick run command | `pnpm exec playwright test e2e/navigation.spec.ts --project=chromium` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| EXPL-01 | SVG map visible desktop, section drill-down, back button | e2e | `pnpm exec playwright test e2e/navigation.spec.ts -g "Explore Map"` | Partial (basic visibility test exists) |
| EXPL-01 | URL updates on section select (?section=north) | e2e | Same file, new test needed | Wave 0 |
| EXPL-01 | Browser back returns to overview | e2e | Same file, new test needed | Wave 0 |
| EXPL-02 | Tour deep-link: /tours?region=X shows active filter | e2e | `pnpm exec playwright test e2e/navigation.spec.ts -g "deep-link"` | Wave 0 |
| EXPL-02 | Cruise link hides when no cruises in region | e2e | Same file | Wave 0 |
| EXPL-03 | Reduced motion: no animations when prefers-reduced-motion | manual | N/A — manual emulation in devtools | Manual only |
| EXPL-03 | Carousel swipeable on mobile viewport | e2e | `pnpm exec playwright test e2e/navigation.spec.ts -g "carousel"` | Wave 0 |

### Existing Coverage
- `e2e/navigation.spec.ts` — `"Explore Map"` block: SVG visibility + region card mobile navigation (2 tests)
- These tests pass today and should continue passing after this phase

### Sampling Rate
- **Per task commit:** `pnpm exec playwright test e2e/navigation.spec.ts --project=chromium`
- **Per wave merge:** `pnpm exec playwright test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `e2e/navigation.spec.ts` — add tests for: URL section param, back navigation, tour deep-link filter active state, carousel visibility on mobile
- [ ] No new test files needed — extend existing `"Explore Map"` describe block

*(Note: `e2e/tour-grid.spec.ts` exists and likely covers tour filter active state — review before writing duplicate tests.)*

---

## Open Questions

1. **Does the Sanity cruise schema have a `region` field?**
   - What we know: `cruise-filters.tsx` uses `location` (halong/lanha/baitulong). `CRUISES_QUERY` fetches `location` field.
   - What's unclear: Whether a `region` field exists in Sanity that would match the 11 tourism region IDs.
   - Recommendation: Planner should add a Wave 0 task to read `src/sanity/schemas/cruise.ts` and verify. If no `region` field: treat `halong` as the only cruise-linked region; all other regions hide the cruise link.

2. **Does TourGrid show the region select as visually "active" when arriving via deep-link?**
   - What we know: `TourFilters` renders a `Select` with `value={region}`. If `region=sapa` arrives in URL, the Select will show "Sapa & the Northwest."
   - What's unclear: Whether the visible Select trigger text is sufficient for D-05's "visible chip/select state."
   - Recommendation: Verify in browser. If not prominent enough, add a removable Badge chip similar to how `activeCount > 0` badge already works on the mobile filter trigger.

3. **Existence query architecture: SSR vs client-side?**
   - What we know: Fetching existence at SSR is simplest and avoids client waterfall. But the explore page currently fetches only featured products, not region-level existence.
   - What's unclear: Whether to batch all 11 region existence checks at page load or fetch lazily per section.
   - Recommendation: Fetch for all 11 regions at SSR using `Promise.all`. GROQ `count()` queries are cheap. Pass as a `regionProductMap: Record<string, {hasTours: boolean, hasCruises: boolean}>` prop to `VietnamMap`.

---

## Project Constraints (from CLAUDE.md)

These directives apply to all implementation work in this phase:

- Use `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` — not `next/link` or `next/navigation`
- Every page component must call `setRequestLocale(locale)` before rendering
- Server components use `getTranslations()`; client components use `useTranslations()`
- `export async function generateMetadata()` — never `export const metadata`
- No dark mode styles
- Light mode only
- "Ha Long" (two words) — never "Halong"
- "travelers/guests" — never "tourists/customers"
- Biome formatting: 2 spaces, 100 char line width, double quotes, semicolons asNeeded
- `import type` for type-only imports (Biome enforces)
- All Sanity types prefixed with `Sanity` (e.g., `SanityCruise`)
- Named exports for components; default export only for pages
- kebab-case filenames

---

## Sources

### Primary (HIGH confidence)
- `src/components/explore/vietnam-map.tsx` — VietnamMap component (46 lines), AnimatePresence, useState
- `src/components/explore/map-detail-view.tsx` — DetailView (292 lines), RegionCard, ProvinceShape
- `src/components/explore/map-section-picker.tsx` — MasterView with button-based section selection
- `src/components/explore/map-data.ts` — sectionProvinces, regionColors, sectionViewBox, sectionRegionIds
- `src/components/explore/region-cards.tsx` — RegionCards mobile grid (81 lines) — to become carousel
- `src/data/regions.ts` — 11 TourismRegion definitions with provinceIds and href
- `src/data/map-manifest.ts` — regionSquareImages, mapSegments
- `src/components/tour/tour-grid.tsx` — useSearchParams region pattern, fetchTours, TourFilters
- `src/components/cruise/cruise-filters.tsx` — no region param (confirmed gap)
- `src/sanity/lib/queries.ts` — TOURS_COUNT_BY_REGION_QUERY, toursPaginatedByRegionQuery patterns
- `src/app/[locale]/(site)/explore/page.tsx` — SSR data fetching, VietnamMap + RegionCards usage
- `src/app/[locale]/(site)/tours/page.tsx` — TourGrid with no initial region (client reads URL)
- `src/components/ui/carousel.tsx` — Embla useEmblaCarousel wrapper
- `e2e/navigation.spec.ts` — existing Explore Map test coverage
- `messages/en.json` — all explore namespace translation keys confirmed present

### Secondary (MEDIUM confidence)
- Framer Motion `useReducedMotion` — confirmed usage in `src/components/animations/fade-in.tsx`
- `embla-carousel-react` options — confirmed from ui/carousel.tsx direct usage

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries verified present in package.json and source files
- Architecture: HIGH — patterns sourced directly from existing codebase
- Pitfalls: HIGH — sourced from code gaps found during research (missing Suspense boundary, missing cruise region field)
- Test coverage: HIGH — existing test files reviewed directly

**Research date:** 2026-03-24
**Valid until:** 2026-04-24 (stable stack, low churn risk)
