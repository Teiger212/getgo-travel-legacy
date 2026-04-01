# Phase 10: Page Polish: Cruises - Research

**Researched:** 2026-04-01
**Domain:** Cruise listing + detail page UX polish (React/Next.js, Tailwind CSS 4, Framer Motion, shadcn/ui)
**Confidence:** HIGH — all findings grounded in direct codebase inspection

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Badge-driven differentiation — lean on bestFor badges, star ratings, and duration badges to distinguish cruises. No card layout changes.
- **D-02:** ProductCard rendering stays identical across cruises and tours listing pages. Any improvements to ProductCard apply to both.
- **D-03:** Light polish only on gallery — fix spacing, improve lightbox transitions, add swipe gestures on mobile. Keep current grid layout.
- **D-04:** No gallery redesign. No masonry, no hero+thumbnail strip, no layout overhaul.
- **D-05:** Filter general polish — tighten spacing, improve active state feedback, ensure mobile sheet experience matches tours.
- **D-06:** Results count must be visible above the grid in the main content area (e.g., "Showing 22 cruises"). Currently `resultsText` only appears inside FilterSidebar and mobile sheet. This is a cross-page concern (also applies to tours).
- **D-07:** No quick-filter chips.
- **D-08:** Pricing clarity pass — improve price hierarchy, cabin comparison readability, and CTA wording.
- **D-09:** No side-by-side cabin comparison — keep tab-based cabin switching.
- **D-10:** `ListingPageLayout` is shared — changes affect cruises, tours, blog, explore, and contact. Must be intentional.
- **D-11:** Polish to cruise-specific components (ImageGallery, BookingStub, CruiseFilters, cruise detail page layout) can be done independently.

### Claude's Discretion
- Detail page section ordering and spacing adjustments
- Specific animation timing for gallery lightbox transitions
- Mobile swipe gesture implementation approach for gallery
- Active filter state visual treatment (color, badge count, etc.)

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

## Summary

Phase 10 is a quality polish pass on the cruise listing (`/cruises`) and detail (`/cruises/[slug]`) pages. The codebase is well-structured with a clean shared component system. All major patterns are in place — the gap is polishing what exists, not building new structure.

The single most impactful change is **D-06** (results count above the grid): the `resultsText` string is already computed in `CruiseFilters` and passed to `FilterBar`, but it only surfaces inside the `FilterSidebar` (desktop) and the mobile sheet close button. Adding it as a text label above the `StaggerGrid` in `CruiseGridInner` is a small, focused change that improves orientation feedback.

The **gallery swipe gesture** is the only genuinely new capability. The `ImageGallery` component has keyboard navigation and lightbox, but no touch events. Adding `touchstart`/`touchend` handlers (or a `useSwipe` micro-hook) to the lightbox dialog closes the mobile gap without restructuring the component.

The **BookingStub and cabin pricing** clarity pass targets the price hierarchy and CTA wording — already a well-built component, needs visual tightening. The `$33` hardcoded price display in the cabin card (BookingStub renders `${cabin.price}`) should match the `PriceDisplay` component used elsewhere for consistency.

**Primary recommendation:** Execute in three focused tasks — (1) D-06 results count + filter active state polish, (2) gallery mobile swipe + lightbox transition, (3) detail page pricing clarity + BookingStub CTA wording. All changes are localized to cruise-specific and shared-but-safe components.

---

## Project Constraints (from CLAUDE.md)

| Directive | Constraint |
|-----------|-----------|
| `Link` imports | Must use `@/i18n/navigation`, never `next/link` |
| `middleware.ts` | Must not exist — use `proxy.ts` |
| `export const metadata` | Must be `export async function generateMetadata()` |
| Dark mode | No `dark:` classes anywhere |
| Biome | Run `biome check --write` (safe fixes only, not `--unsafe`) |
| Translation keys | Must exist in all 5 locale files: `en vi zh ko ja` |
| `setRequestLocale(locale)` | Every page component must call this before rendering |
| Sanity images | Must use `urlFor().auto("format").quality(80)` |
| Sanity LQIP | Cast as `string` — type inference returns `{}` |
| Content | "Ha Long" (two words), "travelers/guests" |

---

## Standard Stack

### Core (already installed — no new dependencies needed)

| Library | Version | Purpose | Relevant to Phase |
|---------|---------|---------|------------------|
| Framer Motion | 12.36.0 | Animations, `useReducedMotion` | Gallery lightbox transitions |
| Embla Carousel React | 8.6.0 | Carousel/swipe | Available for gallery swipe (already used in explore page) |
| shadcn/ui (Radix) | current | Dialog, Sheet, Tabs, Accordion, Card | All cruise components |
| Tailwind CSS 4 | current | Styling | All layout/spacing changes |
| next-intl | 4.8.3 | i18n | New results count translation keys |
| lucide-react | 0.577.0 | Icons | Filter active state icons |

**No new packages required.** All needed libraries are already installed. Embla Carousel is available if swipe needs a library (vs raw touch events).

### Touch Swipe Options (Claude's Discretion)

| Approach | Complexity | Dependency | Recommendation |
|----------|-----------|-----------|----------------|
| Raw `touchstart`/`touchend` on the dialog content div | Low | None | Preferred — simple, zero deps |
| `useSwipe` custom hook wrapping touch events | Low | None | Good if reuse planned |
| Embla Carousel inside lightbox | Medium | Already installed | Over-engineered for this use case |

**Recommended:** Raw touch events with a `useSwipe` hook inline in `image-gallery.tsx`. The lightbox is a Dialog — attach to the inner `div.relative` wrapper. Delta threshold of ~50px is standard.

---

## Architecture Patterns

### Component Ownership Map

```
Shared (changes affect cruises + tours + others):
├── listing-page-layout.tsx      — page wrapper, breadcrumbs, H1
├── product-card.tsx             — card, bestFor badges, price footer
├── filter-bar.tsx               — desktop sidebar wrapper + mobile sheet
├── filter-sidebar.tsx           — accordion sections + results label
├── stagger-grid.tsx             — animated grid wrapper
└── product-grid-skeleton.tsx    — loading skeleton

Cruise-specific (safe to change independently):
├── cruise-grid.tsx              — grid with sidebar + useFilteredCruises
├── cruise-filters.tsx           — filter config + resultsText computation
├── image-gallery.tsx            — lightbox gallery
└── booking-stub.tsx             — booking sidebar with date/guests/cabin
```

### D-06: Results Count Placement

**Current state:** `resultsText` string flows: `CruiseFilters` → `FilterBar` → `FilterSidebar` (desktop, below all checkboxes) and mobile sheet close button.

**Problem:** On desktop, the count is buried at the bottom of the left sidebar. On mobile, it only appears as the "Apply" button label. Users scanning the main content column have no orientation.

**Solution:** Add a results header row above `StaggerGrid` inside `CruiseGridInner`:

```tsx
// In cruise-grid.tsx, inside CruiseGridInner, before <StaggerGrid>
<div className="mb-4 flex items-center justify-between">
  <p className="text-sm text-muted-foreground">{resultsText}</p>
</div>
```

**What needs to change:** `CruiseGridInner` needs to receive `resultsText` — either computed locally or passed as a prop. Since `useFilteredCruises` returns `filtered.length` and `CruiseGrid` already receives `cruises`, `resultsText` can be built inside `CruiseGridInner` using `useTranslations` (already imported). No prop drilling needed.

**Cross-page impact (D-02):** Tours use `TourGrid` which has its own results display via `TourFilters`. The same pattern should be applied to `TourGrid` — but that change should be co-committed in the same task to maintain consistency.

### Filter Active State Polish

**Current state:** Active filters show a `Badge variant="secondary"` count in the mobile filter button and a per-section badge count in `FilterSidebar` accordion headers. Desktop sidebar has a "Clear all" link when `hasActiveFilters`.

**Polish opportunities (Claude's Discretion):**
- Active filter badge on mobile button: already implemented (`activeCount > 0 && <Badge>`)
- Desktop sidebar: the "Clear all" button (`text-primary`) is correct but could have a slightly more prominent placement
- Checkbox active state: standard shadcn Checkbox uses `bg-primary` when checked — already on-brand

**Recommended treatment:** Keep existing badge count pattern. Improve desktop sidebar "Clear all" positioning — move it alongside the section count badges (always visible when filters active), rather than as a separate line above all sections.

### Gallery Lightbox Transitions

**Current state:** The lightbox Dialog uses no transitions between images — it changes `activeIndex` state which immediately re-renders the `<Image>` with a new `src`. There is no cross-fade or slide effect.

**Framer Motion approach (Claude's Discretion):**

```tsx
// Wrap the active image div with AnimatePresence + motion.div
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"

// Inside lightbox dialog content:
<AnimatePresence mode="wait">
  <motion.div
    key={activeIndex}
    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
    transition={{ duration: 0.2 }}
    className="relative h-full w-full"
  >
    <Image ... />
  </motion.div>
</AnimatePresence>
```

`useReducedMotion` is already imported in other animation components — apply the same pattern. `mode="wait"` ensures exit completes before enter starts (no overlap).

**Duration:** 0.15–0.2s. Shorter than scroll reveals (0.5s) — this is a quick UI response.

### Mobile Swipe Gesture

**Current state:** `ImageGallery` has keyboard nav (`ArrowLeft`/`ArrowRight`) via `useEffect`, but no touch handling.

**Implementation pattern:**

```tsx
// Inside ImageGallery component, in the lightbox Dialog section:
const touchStartX = useRef<number | null>(null)

// On the dialog content inner div:
onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX }}
onTouchEnd={(e) => {
  if (touchStartX.current === null) return
  const delta = e.changedTouches[0].clientX - touchStartX.current
  if (Math.abs(delta) > 50) {
    delta < 0 ? goNext() : goPrev()
  }
  touchStartX.current = null
}}
```

No library needed. `useRef` is already in scope (`react` import). The 50px threshold is standard for swipe detection.

### BookingStub Pricing Clarity (D-08)

**Current state issues:**
1. Cabin price in cabin selector: `<span className="text-sm font-semibold">${cabin.price}</span>` — raw dollar formatting, not using `PriceDisplay`
2. The `PriceDisplay` in the `CardHeader` already shows the selected cabin price with from/per-guest labels — this is correct
3. CTA button: `{labels.bookNow}` — "Book now" is fine but could be "Check availability" for lower pressure (Claude's Discretion)

**Recommended changes:**
- Use `PriceDisplay` for per-cabin prices inside the cabin radio list for visual consistency
- Consider "Check Availability" over "Book Now" (lower pressure, aligns with DESIGN.md "low-pressure CTAs")
- The `noPaymentNote` label ("No payment required") already addresses booking anxiety — keep it prominent

**ARIA note:** The cabin selector uses `role="radio"` on divs with `onKeyDown` for Enter/Space — this is correct. The `aria-label` on decrease/increase buttons currently has hardcoded English strings (`"Decrease guests"`, `"Increase guests"`) — these should use the i18n `labels` prop for CJK locales.

### Detail Page Section Order (Claude's Discretion)

**Current section order:**
1. Gallery (full-width)
2. Hero Sentinel (invisible)
3. 2/3 content + 1/3 booking sidebar
   - Badges + H1 + metadata + bestFor badges
   - Separator
   - About (description / PortableText)
   - Separator
   - Itinerary accordion
   - Inclusions/Exclusions (if present) + Separator
   - Cabin Types (tabs)
4. Related Products
5. StickyMobileCTA (mobile only)

**Assessment:** Section order is logical. "About" before "Itinerary" before "Inclusions" before "Cabin Types" follows the decision funnel: What is it? → What will I do? → What's included? → What's the price?

**Spacing:** The `mt-12 grid gap-12` on the main content grid is correct. The `my-8` Separators between sections are consistent. No changes needed to section order.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Image cross-fade transition | Custom CSS animation | Framer Motion `AnimatePresence` | Already imported, handles reduced motion |
| Swipe gesture library | Install new swipe lib | Raw `touchstart`/`touchend` with `useRef` | Zero-dependency, 10 lines, sufficient |
| Filter active state indicator | Custom pill UI | Existing `Badge variant="secondary"` | Already consistent with tour filters |
| Price formatting | Custom formatter | Existing `PriceDisplay` component | Already handles from/per-guest labels |

---

## Common Pitfalls

### Pitfall 1: Breaking Cross-Page Shared Components
**What goes wrong:** Editing `FilterBar`, `FilterSidebar`, `ListingPageLayout`, or `ProductCard` for cruise-specific concerns breaks tours, blog, explore, or contact pages.
**Why it happens:** These 5 components are shared across all listing pages — easy to forget.
**How to avoid:** Per D-10/D-11: changes to shared components require verification on tours page. Results count (D-06) changes `CruiseGridInner` (cruise-specific) — not FilterBar itself.
**Warning signs:** Any edit to `filter-bar.tsx`, `listing-page-layout.tsx`, `product-card.tsx`, `stagger-grid.tsx`.

### Pitfall 2: AnimatePresence Mode="sync" Causes Flash
**What goes wrong:** Using `AnimatePresence` without `mode="wait"` on the gallery lightbox makes both old and new images render simultaneously during transition — causing a flash.
**Why it happens:** Default mode is "sync" (concurrent enter + exit).
**How to avoid:** Use `mode="wait"` for image-to-image transitions. Keep transition duration ≤ 0.2s to feel responsive.
**Warning signs:** Test with dev tools throttled to see both images overlap.

### Pitfall 3: Results Count Translation Key Missing in Non-English Locales
**What goes wrong:** Adding `resultsText` to the grid header using existing `cruisesCount` / `cruisesFiltered` i18n keys works in English but breaks in other locales if the keys are missing.
**Why it happens:** These keys already exist in `messages/en.json` (`"cruisesCount": "{count} cruises"`, `"cruisesFiltered": "{filtered} of {total} cruises"`). Need to verify all 5 locales have them.
**How to avoid:** Check all 5 locale files before shipping. Add missing keys in same commit.
**Warning signs:** `next-intl` will throw at build time for missing keys (strict mode).

### Pitfall 4: Touch Events on Dialog Conflict With Sheet Scrolling
**What goes wrong:** Adding `onTouchStart`/`onTouchEnd` to the lightbox dialog interferes with scrolling the thumbnail strip at the bottom.
**Why it happens:** The thumbnail strip is overflow-x scrollable — touch swipe on it should scroll thumbnails, not navigate images.
**How to avoid:** Only attach swipe to the main image area (the `div.relative.h-full.w-full` containing the Image), not the full dialog. Or check `e.target` doesn't descend from the thumbnail strip.

### Pitfall 5: BookingStub aria-label Hardcoded English
**What goes wrong:** `aria-label="Decrease guests"` / `aria-label="Increase guests"` are hardcoded in `booking-stub.tsx` — CJK users get English ARIA labels.
**Why it happens:** Labels object doesn't include these strings.
**How to avoid:** Add `decreaseGuests` and `increaseGuests` to `BookingStubLabels` interface and the `booking` namespace. Pass from the cruise detail page via `getTranslations("booking")`.

### Pitfall 6: Existing cruise-filters.spec.ts Tests Use Selector Pattern That May Break
**What goes wrong:** `e2e/cruise-filters.spec.ts` uses `.hidden.md\\:flex` class selectors to find the desktop filter bar — this is brittle to any class rename.
**Why it happens:** The test was written before the current `FilterBar` structure. The current FilterBar uses `hidden lg:block` (not `hidden md:flex`).
**How to avoid:** E2E tests for the results count display should use `getByText(/22 cruises/i)` or `data-testid` attributes — not class selectors.

---

## Code Examples

### Results Count in Grid Header (D-06)

```tsx
// Source: src/components/cruise/cruise-grid.tsx — CruiseGridInner
// Add above <StaggerGrid> inside the main content column div

const resultsText =
  filtered.length === cruises.length
    ? ct("cruisesCount", { count: cruises.length })
    : ct("cruisesFiltered", { filtered: filtered.length, total: cruises.length })

// Render:
<div className="mb-4 flex items-center justify-between">
  <p className="text-sm text-muted-foreground">{resultsText}</p>
</div>
```

Translation keys already exist in `en.json`:
- `cruises.cruisesCount` → `"{count} cruises"`
- `cruises.cruisesFiltered` → `"{filtered} of {total} cruises"`

Verify all 5 locale files have these keys.

### Gallery Swipe Gesture

```tsx
// Source: src/components/cruise/image-gallery.tsx
// Add to imports: { useRef } from "react"

const touchStartX = useRef<number | null>(null)

// On the <div className="relative h-full w-full"> wrapping the active image:
onTouchStart={(e) => {
  touchStartX.current = e.touches[0].clientX
}}
onTouchEnd={(e) => {
  if (touchStartX.current === null) return
  const delta = e.changedTouches[0].clientX - touchStartX.current
  if (Math.abs(delta) > 50) {
    if (delta < 0) goNext()
    else goPrev()
  }
  touchStartX.current = null
}}
```

### Gallery Lightbox Cross-Fade

```tsx
// Source: src/components/cruise/image-gallery.tsx
// Add to imports: { AnimatePresence, motion, useReducedMotion } from "framer-motion"

const prefersReducedMotion = useReducedMotion()

// Replace the active image div with:
<AnimatePresence mode="wait">
  <motion.div
    key={activeIndex}
    initial={{ opacity: prefersReducedMotion ? 1 : 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: prefersReducedMotion ? 1 : 0 }}
    transition={{ duration: 0.15 }}
    className="relative h-full w-full"
  >
    <Image
      src={images[activeIndex].url}
      alt={images[activeIndex].alt}
      fill
      className="object-contain"
      sizes="90vw"
      {...(images[activeIndex].lqip ? { placeholder: "blur" as const, blurDataURL: images[activeIndex].lqip } : {})}
    />
  </motion.div>
</AnimatePresence>
```

### BookingStub: ARIA Labels from i18n

```tsx
// In booking-stub.tsx — add to BookingStubLabels interface:
interface BookingStubLabels {
  // ... existing fields ...
  decreaseGuests: string
  increaseGuests: string
}

// Use in buttons:
aria-label={labels.decreaseGuests}
aria-label={labels.increaseGuests}

// In cruise detail page, pass:
decreaseGuests: tb("decreaseGuests"),
increaseGuests: tb("increaseGuests"),
```

Add `booking.decreaseGuests` / `booking.increaseGuests` to all 5 locale files.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Playwright 1.58.2 |
| Config file | `playwright.config.ts` |
| Quick run command | `pnpm exec playwright test e2e/cruise-filters.spec.ts e2e/image-gallery.spec.ts --project=chromium` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map

| Behavior | Test Type | Automated Command | File Exists? |
|----------|-----------|-------------------|-------------|
| Results count visible above grid | Smoke | `pnpm exec playwright test e2e/cruise-filters.spec.ts` | ✅ (needs new test) |
| Gallery swipe navigates images on mobile | E2E | `pnpm exec playwright test e2e/image-gallery.spec.ts` | ✅ (needs new test) |
| Gallery lightbox cross-fade transition | Visual | Manual check | N/A |
| Filter active state badge visible | E2E | `pnpm exec playwright test e2e/cruise-filters.spec.ts` | ✅ existing |
| BookingStub cabin selector price display | Smoke | Manual check / visual | N/A |

### Wave 0 Gaps

- [ ] `e2e/cruise-filters.spec.ts` — add test: "shows results count above grid"
- [ ] `e2e/image-gallery.spec.ts` — add test: "swipe navigates images on mobile viewport"

*(Existing cruise-filter and image-gallery specs cover core functionality; new tests needed for D-06 count display and swipe)*

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| Results count only in sidebar | Results count visible in grid header | Users immediately see how many results match filters |
| Image lightbox: instant image swap | Cross-fade via AnimatePresence | Perceived polish, matches editorial aesthetic |
| No touch navigation | Swipe left/right in lightbox | Mobile users can navigate gallery naturally |
| Hardcoded ARIA labels | i18n ARIA labels | Accessibility for CJK locales |

---

## Open Questions

1. **"Book Now" vs "Check Availability" wording**
   - What we know: DESIGN.md explicitly calls for "low-pressure CTAs" — examples given are "Find your cruise", "Compare options", "Talk to our team"
   - What's unclear: Whether the client has a preference for the booking stub CTA
   - Recommendation: Use "Check Availability" in `booking.bookNow` i18n key — lower pressure, more accurate (no real booking)

2. **TourGrid results count (cross-page D-02)**
   - What we know: D-06 is framed as a cross-page concern. TourGrid has its own filter component.
   - What's unclear: Whether tour changes are explicitly in Phase 10 scope
   - Recommendation: Apply same results count pattern to TourGrid in the same task — it's the same 5-line change and keeps pages consistent

3. **Detail page `py-16 pb-20 sm:py-24 lg:pb-24` top padding**
   - What we know: The cruise detail page uses `<main className="py-16 pb-20 sm:py-24 lg:pb-24">` (not `ListingPageLayout`) — slightly more top padding than listing pages
   - What's unclear: Whether Phase 9.5 normalized this
   - Recommendation: Keep as-is unless Phase 9.5 execution changes it — detail page deserves more breathing room than listing pages

---

## Environment Availability

Step 2.6: SKIPPED — this is a code/CSS/UX polish phase with no external dependencies beyond the project's existing stack.

---

## Sources

### Primary (HIGH confidence)
- Direct inspection of `src/components/cruise/cruise-grid.tsx` — grid layout, filter integration, empty state
- Direct inspection of `src/components/cruise/image-gallery.tsx` — lightbox implementation, keyboard nav, thumbnail strip
- Direct inspection of `src/components/cruise/booking-stub.tsx` — date picker, guests, cabin selector, ARIA
- Direct inspection of `src/components/cruise/cruise-filters.tsx` — resultsText computation, filter sections
- Direct inspection of `src/components/shared/filter-bar.tsx` — desktop/mobile rendering, resultsText passing
- Direct inspection of `src/components/shared/filter-sidebar.tsx` — resultsLabel placement
- Direct inspection of `src/components/shared/product-card.tsx` — card structure, bestFor badges
- Direct inspection of `src/components/shared/listing-page-layout.tsx` — shared wrapper
- Direct inspection of `src/components/shared/stagger-grid.tsx` — grid + animation pattern
- Direct inspection of `src/hooks/use-filtered-cruises.ts` — filter/sort logic
- Direct inspection of `src/hooks/use-filter-state.ts` — URL-driven state
- Direct inspection of `src/app/[locale]/(site)/cruises/page.tsx` — listing page composition
- Direct inspection of `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — detail page structure
- Direct inspection of `messages/en.json` — existing i18n keys for cruises, listing, booking namespaces
- Direct inspection of `src/app/globals.css` — OKLch color tokens
- Direct inspection of `.planning/phases/10-page-polish-cruises/10-CONTEXT.md` — locked decisions
- Direct inspection of `.planning/phases/09.5-cross-page-design-consistency/09.5-CONTEXT.md` — upstream decisions
- Direct inspection of `e2e/cruise-filters.spec.ts` — existing E2E test patterns
- Direct inspection of `e2e/image-gallery.spec.ts` — existing gallery test patterns
- Direct inspection of `CLAUDE.md` + `docs/DESIGN.md` — project conventions and brand aesthetic

### Secondary (MEDIUM confidence)
- Framer Motion `AnimatePresence` docs pattern (confirmed in existing codebase usage in `explore/` components)
- Touch event swipe pattern — standard browser API, no library required

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages already installed, verified in package.json
- Architecture: HIGH — code read directly, no assumptions
- Pitfalls: HIGH — identified from actual code structure (hardcoded ARIA, shared component risk, test selector fragility)

**Research date:** 2026-04-01
**Valid until:** 2026-05-01 (stable stack, no fast-moving dependencies)
