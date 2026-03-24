# Phase 4: Product Enhancements - Research

**Researched:** 2026-03-24
**Domain:** Product detail completeness (Sanity schema + UI), booking stub (react-day-picker), sidebar filter layout redesign
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Inclusions/Exclusions (PROD-01)
- D-01: Match existing tour layout — same Check/X icon list pattern. Reuse the existing component from tour detail pages.
- D-02: Place after itinerary section on cruise detail page. Flow: overview -> itinerary -> inclusions/exclusions -> cabins.
- D-03: Add `inclusions` and `exclusions` string array fields to `cruiseTranslation` schema, mirroring `tour-translation.ts` pattern.

#### "Best for" Tags (PROD-02)
- D-04: Expand to 8-10 traveler types. Base set: Couples, Families, Solo, Groups, Adventure, Luxury, Honeymoon, Photography, Culture, Budget.
- D-05: Products can have multiple tags (array field in Sanity). Multi-select in Studio.
- D-06: Show badges on both ProductCard listings (max 3 visible) and detail page hero (full set).
- D-07: Add `bestFor` field to both `tourTranslation` and `cruiseTranslation` schemas.
- D-08: All tag labels need translations in all 5 locale files (en, vi, zh, ko, ja).

#### Booking Stub (PROD-03)
- D-09: Full interactive UI — date picker, guest count selector, cabin type selector. All interactive with state persisted in URL params (?cabin=deluxe&guests=2) for shareable links.
- D-10: "Book Now" button opens inquiry/contact form pre-filled with cruise name, cabin type, dates, and guest count. No payment backend.
- D-11: Cabin types already exist in cruise-translation schema (name, slug, image, description, size). Use existing data.

#### Content Audit (PROD-03)
- D-12: Script-generated markdown report querying all cruises in Sanity. Checks: hero photo, gallery photos, cabin photos, cabin descriptions, itinerary, inclusions/exclusions. Rerunnable script in `scripts/`.
- D-13: Output is a CMS editor checklist — they can work through gaps without developer involvement.

#### Listing Page Layout Redesign (Plan 4.4)
- D-14: Redesign cruise and tour listing pages with sidebar filters (desktop) + product grid layout. Reference: indochinatodaytravel.com layout pattern.
- D-15: Mobile adaptation: sidebar filters collapse to sticky filter bar/button → full-screen sheet/drawer. Existing cruise filter sheet pattern to be extended.
- D-16: Filter categories to include: duration, region, travel style/type, price range. Exact categories TBD during research.
- D-17: NEEDS DEDICATED RESEARCH — mobile UX for sidebar-to-sheet pattern, filter interaction design, comparable quality across breakpoints.

### Claude's Discretion
- BestForBadge component styling (Jade Mist tag color per design system, or Claude picks best visual treatment)
- Booking stub date picker library choice (react-day-picker already installed)
- Exact tag type options if 8-10 feels too many or too few after implementation
- Audit script output format (markdown table vs checklist)

### Deferred Ideas (OUT OF SCOPE)
- Content sourcing from indochinatodaytravel.com — belongs in Phase 5 (CONT-01)
- WhatsApp deep-link button — v2 requirement (BOOK-04)
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PROD-01 | Cruise detail pages include inclusions/exclusions section (parity with tour detail pages) | Tour detail page Check/X pattern documented; schema mirror pattern confirmed; insertion point identified (after itinerary, before cabins) |
| PROD-02 | Product cards display "Best for" traveler type tags (Sanity field + rendered badge) | ProductCardData interface extension pattern documented; Badge component available; i18n key patterns confirmed |
| PROD-03 | Cruise booking stub UI + content completeness audit | react-day-picker Calendar component already wrapped as shadcn/ui component; URL state pattern from Phase 3; audit script pattern from scripts/audit-tour-regions.ts |
</phase_requirements>

---

## Summary

Phase 4 builds product detail completeness and listing page usability. All four work streams have clear, well-scoped implementation paths with minimal ambiguity.

**PROD-01 (inclusions/exclusions)** is the simplest task. The pattern already exists verbatim in `src/app/[locale]/(site)/tours/[slug]/page.tsx` (lines 257-293). The fields need to be added to `cruiseTranslation` schema (mirroring `tourTranslation`'s `includes`/`excludes` arrays at lines 63-76), the GROQ query extended, and the render block copied into the cruise detail page between the itinerary section and the cabin types section.

**PROD-02 (Best for tags)** requires schema additions to both `tourTranslation` and `cruiseTranslation`, i18n keys for all 5 locales, a new `BestForBadge` component (or inline Badge rendering), and wiring into `ProductCard` + detail page hero areas. The `ProductCardData` interface in `product-card.tsx` needs a `bestFor?: string[]` field. The existing `Badge` component handles the styling.

**PROD-03 (booking stub + audit script)** has two sub-streams. The booking stub replaces the static `InquirySidebar` on cruise detail with an interactive widget using the already-installed `react-day-picker` (wrapped as `Calendar` in `src/components/ui/calendar.tsx`), shadcn/ui `Popover`, and URL params for state. The audit script follows the `scripts/audit-tour-regions.ts` pattern: Sanity client + GROQ query + markdown output.

**Plan 4.4 (listing redesign)** is the most substantial task. The current pattern (horizontal filter bar above grid) must become a sidebar layout on `>=lg` breakpoints and a sheet/drawer on mobile. The existing `CruiseFilters` and `TourFilters` components will be refactored — filter logic (URL params, setParam, clearFilters) stays the same; only the layout shell changes. The sidebar approach also naturally accommodates the new filter categories (price range, travel style) that don't fit cleanly in a horizontal bar.

**Primary recommendation:** Implement in order PROD-01, PROD-02, PROD-03 (stub), PROD-03 (audit), then Plan 4.4. Each task is independently releasable.

---

## Standard Stack

### Core (already installed — no new dependencies needed)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react-day-picker | 9.14.0 | Date picker in booking stub | Already installed; shadcn/ui Calendar component wraps it |
| shadcn/ui Calendar | (wrapped) | Pre-styled Calendar component | Already at `src/components/ui/calendar.tsx` — use directly |
| shadcn/ui Popover | (installed) | Popover container for calendar | At `src/components/ui/popover.tsx` |
| shadcn/ui Sheet | (installed) | Mobile filter drawer | Already used in CruiseFilters and TourFilters |
| Sanity defineField/defineArrayMember | v5 | Schema additions | Established pattern in existing schemas |

### No New Packages Required

All capabilities needed for Phase 4 are already installed. The booking stub, filter sidebar, badges, and audit script use existing infrastructure.

**Version verification:** `pnpm list react-day-picker` → 9.14.0 confirmed in CLAUDE.md technology stack.

---

## Architecture Patterns

### Recommended Project Structure (additions only)

```
src/
├── components/
│   ├── cruise/
│   │   ├── cruise-filters.tsx          # REFACTOR: sidebar layout on desktop
│   │   └── booking-stub.tsx            # NEW: date/guests/cabin selector
│   ├── shared/
│   │   ├── product-card.tsx            # EXTEND: bestFor prop + badge slot
│   │   └── best-for-badge.tsx          # NEW: tag badge component
│   └── tour/
│       └── tour-grid.tsx               # REFACTOR: sidebar layout on desktop
├── sanity/schemas/
│   ├── cruise-translation.ts           # EXTEND: inclusions, exclusions, bestFor
│   └── tour-translation.ts             # EXTEND: bestFor
└── scripts/
    └── audit-cruise-content.ts         # NEW: content completeness report
```

### Pattern 1: Schema Extension (PROD-01 + PROD-02)

**What:** Mirror `tourTranslation` field patterns into `cruiseTranslation`.
**When to use:** Adding `inclusions`, `exclusions`, and `bestFor` to cruise schema.

```typescript
// Mirror of tourTranslation lines 63-76 for inclusions/exclusions
// Source: src/sanity/schemas/tour-translation.ts
defineField({
  name: "inclusions",
  title: "What's Included",
  type: "array",
  group: "content",
  of: [defineArrayMember({ type: "string" })],
}),
defineField({
  name: "exclusions",
  title: "What's Not Included",
  type: "array",
  group: "content",
  of: [defineArrayMember({ type: "string" })],
}),
// For bestFor — both schemas get this
defineField({
  name: "bestFor",
  title: "Best For",
  type: "array",
  group: "content",
  description: "Traveler types this product suits best",
  of: [defineArrayMember({ type: "string" })],
  options: {
    list: [
      { title: "Couples", value: "couples" },
      { title: "Families", value: "families" },
      { title: "Solo", value: "solo" },
      { title: "Groups", value: "groups" },
      { title: "Adventure", value: "adventure" },
      { title: "Luxury", value: "luxury" },
      { title: "Honeymoon", value: "honeymoon" },
      { title: "Photography", value: "photography" },
      { title: "Culture", value: "culture" },
      { title: "Budget", value: "budget" },
    ],
  },
}),
```

### Pattern 2: GROQ Query Extension

**What:** Add new fields to existing query fragments.
**When to use:** Exposing `inclusions`, `exclusions`, `bestFor` to the frontend.

```typescript
// Source: src/sanity/lib/queries.ts
// Extend cruiseFullTranslation to include new fields:
const cruiseFullTranslation = `...coalesce(
  *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] {
    name, description, duration, badge, guests, fullDescription, itinerary, bookingFeatures,
    inclusions, exclusions, bestFor,
    cabinTypes[]{ ..., "imageLqip": image.asset->metadata.lqip }, seo
  },
  // ... English fallback same
)`

// For list queries (CRUISES_QUERY, RELATED_CRUISES_QUERY), add bestFor to cruiseListTranslation:
const cruiseListTranslation = translationJoin(
  "cruiseTranslation",
  "cruise",
  "name, description, duration, badge, guests, bestFor",
)

// tourTranslationFields — add bestFor:
const tourTranslationFields = `name, description, duration, badge, priceNote, highlights, includes, excludes, itinerary, bestFor, seo`
// Also update TOURS_LIST_FIELDS and TOURS_PAGINATED_FIELDS to include bestFor in the translationSubquery
```

### Pattern 3: Booking Stub with URL State (PROD-03)

**What:** Interactive booking widget replacing static InquirySidebar on cruise detail. State persisted in URL for shareable links.
**When to use:** Cruise detail page sidebar slot.

```typescript
// "use client" component — BookingStub
// Pattern from Phase 3 URL state (useSearchParams + router.replace)
// Source: established in src/app/[locale]/(site)/explore/page.tsx

const searchParams = useSearchParams()
const router = useRouter()
const pathname = usePathname()

// Read state from URL
const selectedCabin = searchParams.get("cabin") ?? cabinTypes[0]?.slug ?? ""
const guests = Number(searchParams.get("guests") ?? "2")
// date is stored as ISO string in URL
const checkInRaw = searchParams.get("checkin")
const checkIn = checkInRaw ? new Date(checkInRaw) : undefined

const setParam = (key: string, value: string) => {
  const params = new URLSearchParams(searchParams.toString())
  if (value) params.set(key, value) else params.delete(key)
  router.replace(`${pathname}?${params.toString()}`, { scroll: false })
}
```

The `Calendar` component from `src/components/ui/calendar.tsx` wraps react-day-picker and supports `mode="single"` for check-in date selection. Use with `Popover` from `src/components/ui/popover.tsx` for the date picker dropdown.

### Pattern 4: Sidebar Filter Layout (Plan 4.4)

**What:** Responsive two-column layout — sticky sidebar on `lg:` breakpoints, sheet on mobile.
**When to use:** Cruise and tour listing pages.

The key structural change: wrap `ListingPageLayout` content in a two-column grid on desktop.

```tsx
// Listing page layout at lg: breakpoints
<div className="lg:grid lg:grid-cols-[280px_1fr] lg:gap-8 lg:items-start">
  {/* Sidebar — lg: static, mobile: hidden (filters in sheet) */}
  <aside className="hidden lg:block lg:sticky lg:top-24">
    <FilterSidebar ... />
  </aside>

  {/* Grid + mobile filter trigger */}
  <div>
    {/* Mobile: sticky filter button bar */}
    <div className="sticky top-16 z-10 flex gap-3 bg-background/95 backdrop-blur py-3 lg:hidden">
      <MobileFilterTrigger activeCount={activeCount} />
      <SortSelect ... />
    </div>
    <ProductGrid ... />
  </div>
</div>
```

**Filter sidebar component structure (desktop):**
- Each filter category is a collapsible section (use Accordion from shadcn/ui)
- Active filter count shown per section
- "Clear all" button at top
- Results count at bottom

**Mobile sheet:** Reuse the existing `Sheet` bottom-drawer pattern from `CruiseFilters` — same filter controls rendered inside, "Apply" button with results count.

### Pattern 5: InclusionsExclusions Shared Component

**What:** Extract the inclusions/exclusions render block from tour detail into a shared component for reuse on cruise detail.
**When to use:** Both cruise and tour detail pages.

```tsx
// src/components/shared/inclusions-exclusions.tsx
// Props: includes?: string[], excludes?: string[], includesLabel: string, excludesLabel: string
// Renders the Check/X two-column grid — extracted from tours/[slug]/page.tsx lines 256-293
```

### Anti-Patterns to Avoid

- **Duplicating inclusions/exclusions render block:** Extract to shared component — don't copy-paste between cruise and tour detail pages.
- **Storing booking stub state in React state only:** State must go in URL params (D-09). Local state for optimistic UI is fine but URL is the source of truth.
- **Calling `router.push` in booking stub:** Use `router.replace` (same page, no history entry per cruise filter pattern).
- **Hardcoding bestFor tag labels in components:** Labels must come from i18n — the tag value (e.g. "couples") maps to a translation key (e.g. `common.bestFor_couples`).
- **Filtering cruises by bestFor in GROQ:** Do client-side filtering via URL params, same pattern as duration/location/rating. Avoids N+1 GROQ roundtrips.
- **Adding bestFor to cruiseListTranslation without also adding to tour list fields:** Both listing queries need bestFor for card badges to work.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date picker UI | Custom calendar grid | `Calendar` from `src/components/ui/calendar.tsx` | Already wraps react-day-picker v9 with Tailwind styling |
| Popover for date picker | Custom dropdown | `Popover` from `src/components/ui/popover.tsx` | Radix UI managed focus/portal/accessibility |
| Mobile filter drawer | Custom bottom sheet | `Sheet` from `src/components/ui/sheet.tsx` | Already used in CruiseFilters + TourFilters |
| Filter accordion | Custom collapsible | `Accordion` from `src/components/ui/accordion.tsx` | Already installed, used in cruise itinerary |
| Tag badges | Custom tag component | `Badge` from `src/components/ui/badge.tsx` | Consistent with existing `badge` and `verified` tags |
| Content audit query | Manual CMS review | Script with `createClient` + GROQ | Same pattern as `scripts/audit-tour-regions.ts` |

**Key insight:** The project already has every UI primitive needed for Phase 4. No new packages are required.

---

## Common Pitfalls

### Pitfall 1: Schema typegen must run after Sanity changes
**What goes wrong:** TypeScript types (`SanityCruise`, `SanityTour`) stay stale after adding `inclusions`, `exclusions`, `bestFor` to schemas. Components using these fields get type errors or silently receive `undefined`.
**Why it happens:** `src/sanity/types.ts` is auto-generated. Manual edits get overwritten.
**How to avoid:** Run `pnpm typegen` after every Sanity schema change, before writing UI code that consumes new fields.
**Warning signs:** `Property 'inclusions' does not exist on type 'SanityCruise'` TypeScript errors.

### Pitfall 2: GROQ query fragment consistency
**What goes wrong:** `inclusions`/`exclusions`/`bestFor` added to detail query but not list query. Cards render without bestFor badges; detail page works fine.
**Why it happens:** Cruise queries use two separate fragments: `cruiseListTranslation` (for listing/card) and `cruiseFullTranslation` (for detail). Both need updating.
**How to avoid:** Search for all uses of `cruiseListTranslation` in queries.ts and update consistently. Same for `tourTranslationFields` vs the paginated/list fields.
**Warning signs:** Badges appear on detail page but not on listing cards.

### Pitfall 3: bestFor i18n keys must cover all 5 locales before shipping
**What goes wrong:** Tag renders raw value ("couples") in non-English locales because translation key is missing.
**Why it happens:** `messages/vi.json`, `ko.json`, `zh.json`, `ja.json` not updated when `en.json` is.
**How to avoid:** Add all bestFor keys to all 5 locale files in a single commit. Key pattern: `common.bestFor_couples`, `common.bestFor_families`, etc.
**Warning signs:** Untranslated strings visible in CJK locale testing.

### Pitfall 4: URL params for booking stub conflict with filter params
**What goes wrong:** Booking stub URL params (`?cabin=deluxe&guests=2`) appear on the detail page URL. Filter params (`?duration=overnight`) appear on the listing page. These are separate pages so no conflict — but if a link from the booking stub navigates to contact with params, the contact page must not error on unknown params.
**Why it happens:** `useSearchParams` on contact page reads all params; pre-fill logic must be defensive.
**How to avoid:** Contact form reads `searchParams.get("product")`, `searchParams.get("type")`, and new `cabin`, `checkin`, `guests` params with optional handling only.
**Warning signs:** Contact form crashes when landing from booking stub CTA.

### Pitfall 5: Sidebar filter — ListingPageLayout layout shift
**What goes wrong:** `ListingPageLayout` has its own padding and max-width container. Wrapping its children in a two-column grid inside those padding constraints may conflict with the tinted header `headerClassName` that uses negative margins to bleed full-width.
**Why it happens:** The current pattern uses `-mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8` on the header to achieve full-width tinting. The sidebar grid must be a child of the inner content area, not the header area.
**How to avoid:** The sidebar grid should wrap only the filter + grid area (below the header). The `ListingPageLayout` header section remains unchanged; the two-column split is added inside the `children` slot.
**Warning signs:** Tinted header breaks or filter sidebar bleeds outside content area.

### Pitfall 6: Booking stub `checkin` date URL encoding
**What goes wrong:** Date values in URL params with `/` characters get encoded as `%2F`. `new Date("2026%2F03%2F24")` fails.
**Why it happens:** `URLSearchParams.set()` encodes special characters.
**How to avoid:** Store dates as ISO 8601 format (e.g. `2026-03-24`) — hyphens don't need encoding. Parse with `new Date("2026-03-24")` which works correctly.
**Warning signs:** `Invalid Date` errors in booking stub.

---

## Code Examples

### Inclusions/Exclusions shared component (new)

```tsx
// src/components/shared/inclusions-exclusions.tsx
// Source: extracted from src/app/[locale]/(site)/tours/[slug]/page.tsx lines 256-293
import { Check, X } from "lucide-react"

interface InclusionsExclusionsProps {
  includes?: string[]
  excludes?: string[]
  includesLabel: string
  excludesLabel: string
}

export function InclusionsExclusions({
  includes,
  excludes,
  includesLabel,
  excludesLabel,
}: InclusionsExclusionsProps) {
  if (!includes?.length && !excludes?.length) return null
  return (
    <div className="grid gap-8 sm:grid-cols-2">
      {includes && includes.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-foreground">{includesLabel}</h3>
          <ul className="mt-3 space-y-2">
            {includes.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
      {excludes && excludes.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-foreground">{excludesLabel}</h3>
          <ul className="mt-3 space-y-2">
            {excludes.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <X className="mt-0.5 size-4 shrink-0 text-red-500" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
```

### BestForBadge component (new)

```tsx
// src/components/shared/best-for-badge.tsx
// Uses Jade Mist per design system for tag color
import { Badge } from "@/components/ui/badge"

interface BestForBadgeProps {
  label: string  // Already-translated label string
}

export function BestForBadge({ label }: BestForBadgeProps) {
  return (
    <Badge
      variant="outline"
      className="border-jade-mist bg-jade-mist/20 text-xs font-medium text-emerald-bay"
    >
      {label}
    </Badge>
  )
}
```

### ProductCard bestFor slot (extension)

```typescript
// Extension to ProductCardData interface in src/components/shared/product-card.tsx
export interface ProductCardData {
  // ... existing fields ...
  bestFor?: string[]  // ADD: traveler type tag values
}
```

In the card JSX, after the price section:
```tsx
{item.bestFor && item.bestFor.length > 0 && (
  <div className="mt-3 flex flex-wrap gap-1.5">
    {item.bestFor.slice(0, 3).map((tag) => (
      <BestForBadge key={tag} label={t(`common.bestFor_${tag}`)} />
    ))}
  </div>
)}
```

Note: `ProductCard` is a server component — it receives translated labels via props or uses `getTranslations`. Because it's used cross-locale from server pages, translation must be passed as pre-translated strings or the component must accept a `bestForLabels` prop (string array).

**Recommendation (Claude's discretion):** Pass pre-translated labels as `bestForLabels?: string[]` prop from the parent page, parallel to existing `fromLabel`/`perGuestLabel` props. This keeps ProductCard as a server component without requiring `useTranslations`.

### Booking stub date picker (PROD-03)

```tsx
// Relies on already-existing src/components/ui/calendar.tsx + popover.tsx
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"

// Controlled single-date selection with react-day-picker v9
<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" className="w-full justify-start">
      <CalendarIcon className="mr-2 size-4" />
      {checkIn ? format(checkIn, "PPP") : "Select date"}
    </Button>
  </PopoverTrigger>
  <PopoverContent className="w-auto p-0" align="start">
    <Calendar
      mode="single"
      selected={checkIn}
      onSelect={(date) => {
        setParam("checkin", date ? format(date, "yyyy-MM-dd") : "")
      }}
      disabled={(date) => date < new Date()}
      initialFocus
    />
  </PopoverContent>
</Popover>
```

### Audit script pattern (PROD-03)

```typescript
// scripts/audit-cruise-content.ts
// Source: mirrors scripts/audit-tour-regions.ts structure
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import { createClient } from "next-sanity"
import { writeFileSync } from "fs"

const QUERY = `*[_type == "cruise"] {
  _id,
  "internalName": internalName,
  "slug": slug.current,
  "hasMainImage": defined(mainImage),
  "galleryCount": count(gallery),
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] {
      name,
      "cabinCount": count(cabinTypes),
      "cabinsWithPhoto": count(cabinTypes[defined(image)]),
      "cabinsWithDescription": count(cabinTypes[defined(description) && description != ""]),
      "hasItinerary": defined(itinerary) && count(itinerary) > 0,
      "hasInclusions": defined(inclusions) && count(inclusions) > 0,
      "hasExclusions": defined(exclusions) && count(exclusions) > 0,
    }
  )
}`

// Output: markdown checklist per cruise with gap summary
```

### Sidebar filter layout shell (Plan 4.4)

```tsx
// Pattern for CruisesPage and ToursPage — wrap the grid child in two-column layout
// The ListingPageLayout header section is unchanged
// This goes inside the children prop of ListingPageLayout:

<div className="lg:grid lg:grid-cols-[260px_1fr] lg:gap-8 lg:items-start">
  {/* Desktop sidebar — hidden on mobile (filters in sheet) */}
  <aside className="hidden lg:block">
    <div className="sticky top-24 space-y-1">
      <FilterSidebar
        filters={activeFilters}
        onFilterChange={setParam}
        onClearAll={clearFilters}
        resultsCount={filteredCount}
      />
    </div>
  </aside>

  {/* Product grid with mobile filter trigger */}
  <div>
    {/* Mobile: compact sticky filter/sort bar */}
    <div className="sticky top-16 z-10 -mx-4 flex gap-2 bg-background/95 px-4 py-3 backdrop-blur-sm lg:hidden">
      <MobileFilterSheet ... />
      <SortSelect ... />
    </div>
    <StaggerGrid>{/* product cards */}</StaggerGrid>
  </div>
</div>
```

---

## Mobile UX Research: Sidebar-to-Sheet Pattern (D-17)

This section directly addresses the NEEDS DEDICATED RESEARCH flag on D-17.

### Pattern Classification (HIGH confidence — industry standard)

The sidebar → sheet pattern is the established standard across quality travel booking sites in 2025. The interaction model is:

| Breakpoint | Filter UI | Trigger mechanism |
|------------|-----------|-------------------|
| `< lg` (mobile/tablet) | Bottom sheet (full-height or snap-to-half) | Sticky "Filters" button with active count badge |
| `>= lg` (desktop) | Static left sidebar, `sticky top-24` | Always visible, no trigger needed |

### What the existing code already has (from codebase audit)

- `CruiseFilters` and `TourFilters` both implement the Sheet/bottom-drawer on mobile already
- The Sheet uses `side="bottom"` with `rounded-t-2xl` — the established project pattern
- Active filter count badge with `Badge variant="secondary"` is already in both components
- "Apply" button that closes the sheet and shows result count is already implemented in TourFilters
- `useSearchParams` + `router.replace` with `scroll: false` is the established URL state pattern

**The redesign is primarily a desktop layout change.** The mobile experience (sheet) already works correctly and just needs to be preserved while the desktop switches from horizontal bar to sidebar.

### Desktop sidebar filter UX decisions (Claude's discretion — D-16)

Based on research into Intrepid Travel / G Adventures patterns and the project's existing filter vocabulary:

**Recommended filter categories for cruises:**
- Duration (existing: day/overnight/multi-day)
- Location (existing: Ha Long Bay / Lan Ha Bay / Bai Tu Long Bay)
- Rating (existing: 4+ / 4.5+)
- "Best for" traveler type (NEW — from PROD-02)
- Price range (NEW — min/max slider or preset brackets)

**Recommended filter categories for tours:**
- Duration (existing: day / 2-7 days / 8-14 days / 15+ days)
- Region (existing: all 11 regions)
- "Best for" traveler type (NEW — from PROD-02)

**Price range implementation:** Use preset brackets (e.g. "Under $100", "$100-$300", "$300+") rather than a range slider. Rationale: range slider requires additional library or complex implementation; presets cover 80% of user intent with zero new dependencies and work identically on mobile sheet.

### Comparable quality across breakpoints (D-17)

The key principle: the mobile sheet must be functionally identical to the desktop sidebar. Same filter options, same active state display, same clear/apply behavior. The only difference is the trigger mechanism and container (sheet vs static sidebar).

Implementation approach that achieves this:
1. Extract filter controls into a `FilterControls` component that renders identically in both contexts
2. `FilterSidebar` (desktop) wraps `FilterControls` in a sticky aside
3. `MobileFilterSheet` (mobile) wraps `FilterControls` in a Sheet with apply/close buttons

This avoids the common pitfall of desktop and mobile filter state getting out of sync.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Horizontal filter bar above grid | Sidebar filters + product grid (desktop) | Phase 4 | More filter categories possible; matches travel industry standard |
| Static InquirySidebar on cruise detail | Interactive booking stub with URL state | Phase 4 | Shareable "I'm interested in this cabin" links; pre-fills contact form |
| No inclusions/exclusions on cruise pages | Parity with tour detail pages | Phase 4 | Reduces #1 trust barrier ("what's actually included?") |
| No bestFor tags | Badge system on cards and detail pages | Phase 4 | Aids product differentiation for different traveler types |

---

## Open Questions

1. **BestFor filtering on listing pages**
   - What we know: bestFor will be a field on products from Phase 4
   - What's unclear: D-16 says filter categories TBD; bestFor-as-filter adds complexity (multi-value filter requires array matching)
   - Recommendation: Phase 4 adds bestFor as a display-only feature (badges on cards/detail). Filter-by-bestFor can be added to the sidebar in Plan 4.4 as a simple checkbox group if it fits — or deferred as a filter to Phase 5. Either decision is fine.

2. **Price range filter implementation**
   - What we know: D-16 includes price range as a filter category
   - What's unclear: Range slider vs presets
   - Recommendation: Use presets (see Desktop sidebar filter UX decisions above). No range slider needed.

3. **bestFor field naming: `bestFor` vs locale-specific**
   - What we know: D-07 adds `bestFor` to both schemas; D-08 says labels need i18n
   - What's unclear: Should the Sanity field store locale-specific values (e.g. translated tag strings) or locale-agnostic keys (e.g. "couples")?
   - Recommendation: Store locale-agnostic keys ("couples", "families", etc.) in Sanity. Translate in the UI layer via i18n keys. This is consistent with how `region` works in the tour schema.

---

## Environment Availability

Step 2.6: SKIPPED — Phase 4 is purely code/schema changes. No new external services or CLI tools required. All dependencies (Sanity, react-day-picker, shadcn/ui components) are already installed and in use.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Playwright 1.58.2 (E2E only — no Vitest unit tests in scope) |
| Config file | `playwright.config.ts` (root) |
| Quick run command | `pnpm exec playwright test e2e/cruise-filters.spec.ts` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PROD-01 | Cruise detail page renders inclusions/exclusions section | smoke/E2E | `pnpm exec playwright test e2e/smoke.spec.ts` | ✅ (needs new assertion) |
| PROD-02 | ProductCard shows bestFor badges on listing pages | E2E | `pnpm exec playwright test e2e/cruise-filters.spec.ts` | ✅ (needs new assertions) |
| PROD-03 | Booking stub renders; cabin selector updates URL; date picker opens | E2E | `pnpm exec playwright test e2e/booking-stub.spec.ts` | ❌ Wave 0 |
| Plan 4.4 | Filter sidebar visible on desktop; sheet trigger visible on mobile | E2E | `pnpm exec playwright test e2e/cruise-filters.spec.ts` | ✅ (existing tests need updating for new layout) |

### Sampling Rate
- **Per task commit:** `pnpm exec playwright test e2e/smoke.spec.ts`
- **Per wave merge:** `pnpm exec playwright test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `e2e/booking-stub.spec.ts` — covers PROD-03 booking stub interaction and URL state
- [ ] New assertions in `e2e/smoke.spec.ts` for cruise detail inclusions section (PROD-01)
- [ ] Updated assertions in `e2e/cruise-filters.spec.ts` for sidebar layout + bestFor badges (PROD-02, Plan 4.4)

*(Note: existing cruise-filters.spec.ts targets `.hidden.md\\:flex` selector for desktop filter bar — this will break when layout changes to sidebar. Test must be updated.)*

---

## Project Constraints (from CLAUDE.md)

| Directive | Applies to Phase 4 |
|-----------|--------------------|
| Import `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` — NOT from `next/link` or `next/navigation` | Yes — BookingStub and FilterSidebar are client components that will navigate |
| Every page component must call `setRequestLocale(locale)` before rendering | N/A — no new pages in this phase |
| Server components use `getTranslations`; client components use `useTranslations` | Yes — BookingStub and filter components are client; ProductCard is server |
| `export async function generateMetadata()` — never `export const metadata` | N/A — no new pages |
| Use `useSearchParams` from `next/navigation` (permitted exception for non-routing use) | Yes — booking stub and filters use `useSearchParams` |
| No dark mode styles | Yes — no dark: variants |
| "Ha Long" (two words, capitalized) | Yes — in copy/labels |
| "travelers/guests" not "tourists/customers" | Yes — in any new UI copy |
| Mobile-first, 44px touch targets | Yes — booking stub inputs, filter checkboxes, sheet trigger buttons |
| Biome: 2-space indent, 100 char line width, double quotes, trailing commas, semicolons as-needed | Yes — all new files |
| All Sanity types prefixed with `Sanity` | Yes — after typegen run |
| `import type` for type-only imports | Yes — Biome enforces |
| PascalCase component filenames | Yes — `BookingStub.tsx` → `booking-stub.tsx` (kebab-case files, PascalCase exports) |
| Named exports for components, default export only for pages | Yes |

---

## Sources

### Primary (HIGH confidence)
- Codebase audit: `src/sanity/schemas/tour-translation.ts` — includes/excludes field pattern (lines 63-76)
- Codebase audit: `src/sanity/schemas/cruise-translation.ts` — cabinTypes field pattern (lines 125+)
- Codebase audit: `src/components/ui/calendar.tsx` — react-day-picker v9 Calendar wrapper
- Codebase audit: `src/components/ui/popover.tsx` — Popover component
- Codebase audit: `src/components/cruise/cruise-filters.tsx` — existing Sheet mobile filter pattern
- Codebase audit: `src/components/tour/tour-grid.tsx` — existing Sheet mobile filter pattern
- Codebase audit: `src/sanity/lib/queries.ts` — GROQ query fragment patterns
- Codebase audit: `scripts/audit-tour-regions.ts` — audit script pattern

### Secondary (MEDIUM confidence)
- [React DayPicker docs](https://daypicker.dev/) — v9 controlled mode, single/range selection patterns
- [Filter UX Best Practices - Pencil & Paper](https://www.pencilandpaper.io/articles/ux-pattern-analysis-enterprise-filtering) — sidebar filter industry patterns
- [Travel Site UX - Baymard Institute](https://baymard.com/blog/travel-site-ux-best-practices) — travel booking filter UX guidance

### Tertiary (LOW confidence)
- Web search: sidebar + sheet pattern on travel booking sites (Intrepid Travel, G Adventures) — confirmed as dominant pattern, not directly verified via official source

---

## Metadata

**Confidence breakdown:**
- PROD-01 schema + UI: HIGH — direct pattern copy from existing codebase
- PROD-02 schema + badges: HIGH — established Badge/i18n pattern
- PROD-03 booking stub: HIGH — react-day-picker Calendar component already in project
- PROD-03 audit script: HIGH — direct pattern from scripts/audit-tour-regions.ts
- Plan 4.4 sidebar layout: HIGH — established Tailwind grid + shadcn/ui Sheet pattern
- Plan 4.4 filter categories: MEDIUM — categories recommended based on existing data model; confirmed reasonable by industry search

**Research date:** 2026-03-24
**Valid until:** 2026-04-24 (stable stack — 30 days)
