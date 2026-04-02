# Phase 12: Page Polish: Explore - Research

**Researched:** 2026-04-02
**Domain:** SVG map interactions, CSS positioning, Embla carousel, Tailwind CSS 4 section layouts
**Confidence:** HIGH

## Summary

This is a pure polish pass on the existing `/explore` page. All infrastructure is complete and working — the task is incremental refinement on 5 concrete decisions: tooltip repositioning, region card scale feedback, sticky map offset, tinted product band, and tours grid differentiation.

The codebase is clean and well-structured. The map components are client-side with Framer Motion AnimatePresence, CSS transitions on SVG paths, and Embla for mobile. All decisions from the CONTEXT.md and UI-SPEC.md are tight and unambiguous. Research focus is: how to extract province centroids from `@svg-maps/vietnam` data for tooltip anchoring (D-02), and the safest way to implement the tinted band wrapper within `ListingPageLayout`'s container (D-07/D-09).

**Primary recommendation:** Implement all decisions as prescribed in the UI-SPEC. The only non-trivial technical question is centroid extraction from SVG path data — use bounding-box midpoint of the path element, not centroid of the path polygon, as it's simpler and sufficient for tooltip positioning.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** CSS transitions only (no Framer Motion layoutId). Incremental polish on existing hover/select behavior.
- **D-02:** Reposition tooltip to anchor near the hovered province centroid rather than fixed at map top.
- **D-03:** Add subtle `scale(1.03)` on highlighted region card to reinforce map↔card link.
- **D-04:** Tighten sticky map offset so SVG stays visible while scrolling region cards in detail view.
- **D-05:** Keep current Embla configuration: center-aligned, loop mode, dot pagination.
- **D-06:** No changes to card sizing (75% mobile, 65% sm) or touch behavior.
- **D-07:** Both featured product sections (cruises + tours) share a single tinted background band.
- **D-08:** Tours section gets a distinct grid layout (not identical 3-col as cruises) for visual differentiation.
- **D-09:** Page rhythm: white (map) → tinted band (featured cruises + tours) → emerald-bay/5 CTA.
- **D-10:** Keep /explore as a standalone page. Homepage map integration deferred.

### Claude's Discretion
- Tinted background color choice for the featured sections band (warm-sand/30, neutral-50/50, emerald-bay/3 — whatever looks best in context)
- Tours grid layout variant (asymmetric, 2-col, 1-large+2-small — whatever creates best visual contrast with cruises 3-col)
- Detail page section ordering and spacing adjustments
- Animation timing for map hover transitions
- Tooltip styling and positioning specifics

### Deferred Ideas (OUT OF SCOPE)
- Homepage map integration — deferred to future phase pending analytics
</user_constraints>

---

## Standard Stack

No new dependencies needed. All required libraries are already installed.

### Core (already installed)
| Library | Version | Purpose | Notes |
|---------|---------|---------|-------|
| `@svg-maps/vietnam` | 2.0.0 | Province path data + metadata | `location.id`, `location.path`, `location.name` |
| `framer-motion` | 12.36.0 | AnimatePresence for master↔detail, tooltip fade | Already used in map-detail-view.tsx |
| `embla-carousel-react` | 8.6.0 | Mobile region carousel | No changes needed |
| `tailwindcss` | 4.x | Utility classes for layout, tinted band | OKLch tokens already defined |

**Installation:** None required.

---

## Architecture Patterns

### Recommended Project Structure (no changes to file tree)
```
src/components/explore/
├── vietnam-map.tsx          # Orchestrator — no changes
├── map-section-picker.tsx   # MasterView — no changes
├── map-detail-view.tsx      # DetailView — tooltip, scale, sticky offset, H3 semibold
├── region-carousel.tsx      # Mobile carousel — no changes
└── map-data.ts              # Data — no changes

src/app/[locale]/(site)/explore/
└── page.tsx                 # Tinted band wrapper, tours grid variant
```

### Pattern 1: Province Centroid for Tooltip Anchoring (D-02)

**What:** The tooltip currently sits at `absolute left-1/2 top-4` (fixed top of map container). It should anchor near the hovered province.

**Approach:** SVG bounding box via `getBBox()` on the path element, or computed from the SVG `viewBox` coordinate space. Since we're rendering in a `<svg>` element with a known viewBox, the simplest approach is to use the SVG coordinate system directly:

1. The SVG container has a known `viewBox` (e.g., `"-10 -10 330 200"` for north).
2. Each province path `d` attribute contains coordinate data. Parse approximate center from the path's bounding area using a `useRef` + `getBBox()` call on `<path>` elements in an SVG `onMouseEnter` handler.
3. Convert SVG coordinates to container-relative `%` positions using: `(svgX - viewBoxX) / viewBoxWidth * 100`.

**Simpler fallback (recommended):** Use `event.currentTarget.getBBox()` in the `onMouseEnter` handler on each `<path>` to get the bounding box in SVG coordinate space, then convert to percentage positions in the container div. Store as `{ cx: number, cy: number }` state in `VietnamMap` (hoisted from `DetailView`) or in `DetailView` directly.

```typescript
// In ProvinceShape — pass bbox coords up via onHoverProvince
const handleMouseEnter = useCallback((e: React.MouseEvent<SVGPathElement>) => {
  const bbox = (e.currentTarget as SVGGeometryElement).getBBox()
  const cx = bbox.x + bbox.width / 2
  const cy = bbox.y + bbox.height / 2
  onHoverProvince(id, { cx, cy })  // extend signature
}, [id, regionId, onHoverProvince, onHoverRegion])
```

Then in DetailView, convert SVG coords to container-relative % for tooltip positioning:
```typescript
// Parse viewBox: "-10 -10 330 200" → { x: -10, y: -10, w: 330, h: 200 }
const [vx, vy, vw, vh] = sectionViewBox[section].split(" ").map(Number)
const tooltipLeft = ((cx - vx) / vw) * 100
const tooltipTop = ((cy - vy) / vh) * 100
// Use style={{ left: `${tooltipLeft}%`, top: `${tooltipTop}%` }}
// translateX(-50%) translateY(-110%) to offset above centroid
```

**Confidence:** HIGH — standard SVG DOM API, works in all browsers.

### Pattern 2: Region Card Scale on Highlight (D-03)

Add `scale-[1.03]` to the `isHighlighted` branch of the region card's className. `transition-all duration-200` is already present.

```typescript
// In RegionCard (map-detail-view.tsx)
className={cn(
  "group flex flex-col ... transition-all duration-200",
  isHighlighted
    ? "border-emerald-bay/30 bg-emerald-bay/5 shadow-md scale-[1.03]"
    : "border-neutral-200 ..."
)}
```

**Confidence:** HIGH — trivial Tailwind addition.

### Pattern 3: Sticky Map Offset (D-04)

Current: `md:sticky md:top-24` (96px). Header is solid at ~64px (`h-16`). A `top-20` (80px) gives 16px breathing room. The UI-SPEC says to verify against actual header height.

```typescript
// map-detail-view.tsx — the SVG sticky panel
className="relative flex-shrink-0 md:sticky md:top-20 md:w-[280px] md:self-start lg:w-[380px]"
```

**Confidence:** HIGH.

### Pattern 4: Tinted Product Band (D-07, D-09)

The `ListingPageLayout` uses `max-w-7xl px-4 sm:px-6 lg:px-8` container. The tinted band needs to span the full container width while the content inside stays contained.

**Option A — Contained rounded card (recommended by UI-SPEC):**
```tsx
// In explore/page.tsx — wrap both featured sections in a single div
{(featuredCruises.length > 0 || featuredTours.length > 0) && (
  <div className="mt-16 rounded-2xl bg-warm-sand/20 px-6 py-12 sm:mt-20 sm:px-8 sm:py-16">
    {/* Featured Cruises */}
    {featuredCruises.length > 0 && (
      <section>...</section>
    )}
    {/* Featured Tours */}
    {featuredTours.length > 0 && (
      <section className="mt-16 sm:mt-20">...</section>
    )}
  </div>
)}
```

**Option B — Full-bleed (requires negative margins):**
Requires `-mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8` to escape `ListingPageLayout`'s container. More fragile — if container padding changes, this breaks. Not recommended.

**Decision:** Use Option A (contained rounded card) — consistent with Phase 09.5 D-07 ("max 2 tinted sections per page") and the existing CTA section which also uses `rounded-2xl` contained approach.

**Confidence:** HIGH.

### Pattern 5: Tours Grid Differentiation (D-08)

Current tours grid: `grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8` — identical to cruises.

**Recommended variant:** 2-col at lg breakpoint (no third column), creating visual contrast:
```tsx
// Tours section grid — 2-col max to differ from cruises 3-col
<div className="mt-8 grid gap-6 sm:grid-cols-2 lg:gap-8">
```

This is the simplest diff (remove `lg:grid-cols-3`) and creates clear asymmetry. An alternative is a 1-large + 2-small layout but that requires `ProductCard` layout variants, which are explicitly locked as "no changes" (shared component constraint from Phase 10 D-02).

**Confidence:** HIGH.

### Pattern 6: H3 font-semibold (UI-SPEC two-weight rule)

In `map-detail-view.tsx` line 88:
```tsx
// Current
<h3 className="mb-6 text-2xl font-bold text-foreground">

// Fixed (UI-SPEC, Phase 10/11 two-weight rule)
<h3 className="mb-6 text-2xl font-semibold text-foreground">
```

**Confidence:** HIGH.

### Anti-Patterns to Avoid
- **getBBox() in server context:** SVG `getBBox()` only works client-side. `ProvinceShape` is already a client component inside a `"use client"` file — safe to call in event handlers.
- **Modifying ProductCard:** The shared product card must not be touched (Phase 10 D-02, CONTEXT.md canonical refs).
- **Modifying ListingPageLayout:** Changing this affects 5 pages. The tinted band must be implemented in `explore/page.tsx` only, not in the shared layout.
- **Full-bleed negative margin escaping:** Fragile approach — use contained rounded card instead.
- **Adding Framer Motion to hover:** D-01 is explicit — CSS transitions only for map interactions.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Province centroid | Parse SVG path d attribute manually | `getBBox()` on SVGGeometryElement | Browser-native, handles all path types |
| Tooltip position | Complex coordinate math | SVG viewBox math (4 numbers) | Simple linear interpolation sufficient |
| Carousel touch gestures | Custom touch handlers | Embla's built-in drag | D-05/D-06 — no changes to carousel |

---

## Common Pitfalls

### Pitfall 1: getBBox() called during SSR
**What goes wrong:** `getBBox()` called outside event handler (e.g., in useEffect before mount) throws in SSR context.
**Why it happens:** SVG geometry methods require a live DOM.
**How to avoid:** Only call `getBBox()` inside `onMouseEnter` event handlers — these only fire client-side.
**Warning signs:** `TypeError: getBBox is not a function` in server logs.

### Pitfall 2: Tooltip z-index in SVG coordinate system
**What goes wrong:** Tooltip div positioned absolutely within the SVG container doesn't appear above SVG paths.
**Why it happens:** SVG elements and HTML elements have separate stacking contexts.
**How to avoid:** The tooltip is already rendered as a sibling HTML div outside the `<svg>` element (line 163+ in map-detail-view.tsx), with `z-10`. Keep it that way — don't move it inside `<svg>`.

### Pitfall 3: Tinted band visible even when no products
**What goes wrong:** Empty tinted rectangle appears when both featured sections have 0 products.
**Why it happens:** Wrapper div rendered regardless of content.
**How to avoid:** Wrap the entire tinted band in `{(featuredCruises.length > 0 || featuredTours.length > 0) && (...)}`

### Pitfall 4: scale-[1.03] causing layout shift in region card list
**What goes wrong:** `scale-[1.03]` can push adjacent cards or cause overflow clipping.
**Why it happens:** CSS `transform: scale()` is in-flow by default in terms of layout.
**How to avoid:** CSS `scale` uses transform which doesn't affect layout flow — adjacent elements don't move. The existing `rounded-xl` card has no `overflow-hidden`, so scale is visible. No overflow issues expected.

### Pitfall 5: Top sticky offset too tight
**What goes wrong:** SVG map panel hides behind header when scrolling.
**Why it happens:** Header is `h-16` (64px) but could be taller with breadcrumbs.
**How to avoid:** Use `md:top-20` (80px) not `md:top-16` — gives 16px breathing room above header.

---

## Code Examples

### Province Centroid Tooltip (complete pattern)

```typescript
// In map-detail-view.tsx

// 1. Add coords to state (or hoist to VietnamMap)
const [tooltipCoords, setTooltipCoords] = useState<{ cx: number; cy: number } | null>(null)

// 2. In ProvinceShape — extract bbox on hover
const handleMouseEnter = useCallback((e: React.MouseEvent<SVGPathElement>) => {
  const bbox = (e.currentTarget as SVGGeometryElement).getBBox()
  const cx = bbox.x + bbox.width / 2
  const cy = bbox.y + bbox.height / 2
  onHoverProvince(id, { cx, cy })
  if (regionId) onHoverRegion(regionId)
}, [id, regionId, onHoverProvince, onHoverRegion])

// 3. In DetailView — convert to container-relative %
const [vx, vy, vw, vh] = sectionViewBox[section].split(" ").map(Number)
const tooltipStyle = tooltipCoords
  ? {
      left: `${((tooltipCoords.cx - vx) / vw) * 100}%`,
      top: `${((tooltipCoords.cy - vy) / vh) * 100}%`,
      transform: "translateX(-50%) translateY(-120%)",
    }
  : { left: "50%", top: "1rem", transform: "translateX(-50%)" }

// 4. Apply to tooltip div
<motion.div
  style={tooltipStyle}
  className="pointer-events-none absolute z-10 rounded-lg bg-neutral-900/90 px-3 py-1.5 text-sm font-medium text-white shadow-lg"
>
  {tooltipText}
</motion.div>
```

### Tinted Band Wrapper

```tsx
// In explore/page.tsx — replace separate sections with shared band
{(featuredCruises.length > 0 || featuredTours.length > 0) && (
  <div className="mt-16 rounded-2xl bg-warm-sand/20 px-6 py-12 sm:mt-20 sm:px-8 sm:py-16">
    {featuredCruises.length > 0 && (
      <section>
        <div className="flex items-end justify-between">
          <SectionHeader ... />
          <Link href="/cruises" ...>{t("viewAll")}</Link>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {featuredCruises.map(...)}
        </div>
      </section>
    )}
    {featuredTours.length > 0 && (
      <section className="mt-16 sm:mt-20">
        <div className="flex items-end justify-between">
          <SectionHeader ... />
          <Link href="/tours" ...>{t("viewAll")}</Link>
        </div>
        {/* 2-col max — differentiates from cruises 3-col above */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:gap-8">
          {featuredTours.map(...)}
        </div>
      </section>
    )}
  </div>
)}
```

---

## Environment Availability

Step 2.6: SKIPPED — this phase is purely CSS/component polish changes on existing files. No external tools, services, CLIs, or runtimes beyond the dev server are needed.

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

This is a polish pass with no new v1 requirements. Existing E2E coverage in `smoke.spec.ts` and `navigation.spec.ts` already covers the explore page and map interactions.

| Behavior | Test Type | File | Status |
|----------|-----------|------|--------|
| Explore page loads | smoke | `e2e/smoke.spec.ts:48` | Exists |
| Map section selection (URL state) | E2E | `e2e/smoke.spec.ts:110,128,145,161` | Exists |
| Browser back navigation | E2E | `e2e/smoke.spec.ts` | Exists |
| Deep-link to section | E2E | `e2e/smoke.spec.ts:182` | Exists |
| Mobile carousel present | E2E | `e2e/smoke.spec.ts:202` | Exists |
| Tooltip renders on province hover | visual/manual | — | Manual only (hover state) |
| Region card scale on highlight | visual/manual | — | Manual only (hover state) |
| Tinted band visible | smoke | `e2e/smoke.spec.ts` | Verify products visible |

### Sampling Rate
- **Per task commit:** `pnpm exec playwright test e2e/smoke.spec.ts --project="Desktop Chrome"`
- **Per wave merge:** `pnpm exec playwright test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
None — existing test infrastructure covers all phase requirements. No new test files needed for a polish pass.

---

## Open Questions

1. **Tooltip coords: state in DetailView or VietnamMap?**
   - What we know: `hoveredProvince` state is in `VietnamMap`; `DetailView` receives it as prop.
   - What's unclear: Whether to extend the existing state interface with coords, or manage tooltip coords locally in `DetailView`.
   - Recommendation: Manage tooltip coords in `DetailView` as local state — it's display-only data, no need to hoist. Extend `onHoverProvince` signature to accept optional `{ cx, cy }`.

2. **warm-sand/20 vs neutral-50 for tinted band**
   - What we know: UI-SPEC gives implementer discretion; warm-sand is `oklch(0.95 0.04 85)` at 20% opacity.
   - What's unclear: Which reads better against the white map section above and emerald CTA below — requires browser evaluation.
   - Recommendation: Start with `bg-warm-sand/20`. If it reads too yellow, fall back to `bg-neutral-50`.

---

## Sources

### Primary (HIGH confidence)
- Direct code inspection: `src/components/explore/*.tsx`, `src/app/[locale]/(site)/explore/page.tsx` — current implementation state
- `src/app/globals.css` — OKLch color token values
- `12-UI-SPEC.md` — approved interaction contract
- `12-CONTEXT.md` — locked decisions

### Secondary (MEDIUM confidence)
- Phase 09.5, 10, 11 CONTEXT.md files — cross-phase constraints and precedents
- MDN SVG documentation (training knowledge): `getBBox()` on `SVGGeometryElement` — standard browser API

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new dependencies, all existing
- Architecture: HIGH — patterns are direct extensions of existing code
- Pitfalls: HIGH — derived from code inspection and known SVG/DOM constraints

**Research date:** 2026-04-02
**Valid until:** N/A — polish pass on stable codebase
