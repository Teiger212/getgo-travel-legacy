# Code Quality Audit — Components

Audited: 2026-03-22
Scope: src/components/layout/, cruise/, tour/, explore/, shared/, animations/, portable-text.tsx, analytics.tsx

---

## Summary

The component layer is generally well-structured. Most files are focused, types are sound, and there is no use of `any`. The main issues cluster around three themes:

1. **Duplicated filter/sort UI** between CruiseFilters and TourFilters — nearly identical rendering logic copied verbatim.
2. **Inline styles and hardcoded raw values** sprinkled across several files instead of Tailwind utilities or constants.
3. **`vietnam-map.tsx` is the largest file** (579 lines) and mixes data constants, three sub-components, and complex SVG rendering logic in one module.

Severity key: HIGH = blocks reuse or creates bugs; MEDIUM = degrades maintainability; LOW = cosmetic/minor.

---

## Issues

### ISSUE-01 — Duplicated nav link definitions
**File:** `src/components/layout/header.tsx` lines 32–40 and `src/components/layout/mobile-nav.tsx` lines 27–35
**Severity:** MEDIUM

Both components define an identical `navLinks` array:
```ts
const navLinks = [
  { href: "/", label: t("home") },
  { href: "/cruises", label: t("cruises") },
  ...
]
```
Any change (adding /blog-category, renaming a route) must be made in two places and can silently fall out of sync. The mobile nav already renders via `<MobileNav>` controlled from Header, so a shared constant or hook is the right fix.

**Fix:** Extract `NAV_LINKS` (href values only) to a constant in `src/lib/nav.ts`, then translate them at call sites. Or define a `useNavLinks()` hook once and import it in both components.

---

### ISSUE-02 — Duplicated active-link detection logic
**File:** `src/components/layout/header.tsx` lines 85–86 and `src/components/layout/mobile-nav.tsx` lines 25, 54
**Severity:** MEDIUM

Both files independently compute:
```ts
const basePath = pathname.replace(/^\/(en|vi|zh|ko|ja)(\/|$)/, "/")
const isActive = link.href === "/" ? basePath === "/" : basePath.startsWith(link.href)
```
This regex also hardcodes the five locale codes, which are already defined in `i18n/config` (or equivalent). If a new locale is added the regex must be updated in both files.

**Fix:** Extract a `useActiveLink(href: string): boolean` hook, or at minimum move the regex to a shared util. Reference locale list from the central i18n config.

---

### ISSUE-03 — Filter/sort UI duplicated across CruiseFilters and TourFilters
**File:** `src/components/cruise/cruise-filters.tsx` lines 77–310 and `src/components/tour/tour-grid.tsx` lines 73–238
**Severity:** HIGH

Both components render near-identical structures:
- Mobile: `<Sheet>` with `<SlidersHorizontal>` trigger + active badge count + "clear filters" text + results count text
- Desktop: horizontal filter bar with `<SlidersHorizontal>` label + `<Select>` controls + "clear filters" ghost button + `ml-auto` results count

The `setParam` / `clearFilters` callback pattern is copy-pasted verbatim (identical implementation, different variable names).

The result string (`filteredCount === totalCount ? t("xCount") : t("xFiltered")`) follows the same branching logic in both.

**Fix:** Extract a `<FilterBar>` compound component accepting filter slot children, active count, results text, and clear callback. The `useFilterParams` logic (read params → `setParam` → `clearFilters`) can become a shared hook parameterised by the "default sort" value.

---

### ISSUE-04 — Inline `style` props instead of Tailwind utilities
**File:** `src/components/cruise/cruise-filters.tsx` lines 112, 275
**Severity:** LOW

```tsx
<div className="grid grid-cols-2" style={{ rowGap: "2rem", columnGap: "1rem" }}>
<div style={{ marginLeft: "1.5rem" }}>
```
These dimensions exist in Tailwind's spacing scale (`gap-x-4 gap-y-8`, `ml-6`). Using `style` props for values in the design system defeats the purpose of Tailwind and makes theming harder.

**Fix:** Replace with `className="grid grid-cols-2 gap-x-4 gap-y-8"` and `className="ml-6"`.

---

### ISSUE-05 — `vietnam-map.tsx` is too large and mixes unrelated concerns
**File:** `src/components/explore/vietnam-map.tsx` (579 lines)
**Severity:** MEDIUM

The file contains:
- Three large data constants (`northProvinces`, `centralProvinces`, `southProvinces` — 75 lines of province IDs)
- Six lookup tables (`sectionProvinces`, `sectionRegionIds`, `sectionViewBox`, `sectionIslandInset`, `sectionSegmentKey`, `sectionLabelKey`, `sectionAriaKey`)
- The `regionColors` palette (13 entries with hardcoded hex values)
- Four distinct components: `VietnamMap`, `MasterView`, `DetailView`, `ProvinceShape`, `RegionCard`

The province-to-section sets (`northProvinces`, etc.) partially duplicate the province lists already present in `src/data/regions.ts` via `provinceIds`. There is no single source of truth for which provinces belong to north/central/south.

**Fix:**
1. Move province sets and lookup tables to `src/data/map-data.ts`.
2. Move `regionColors` to a design-token file or `src/data/region-colors.ts`.
3. Split `MasterView` and `DetailView` into separate files under `src/components/explore/`.
4. Derive province-section membership from `src/data/regions.ts` rather than maintaining parallel sets.

---

### ISSUE-06 — `RegionCard` name collision — two unrelated components share the same name
**File:** `src/components/explore/region-cards.tsx` lines 10–53 and `src/components/explore/vietnam-map.tsx` lines 528–578
**Severity:** MEDIUM

`region-cards.tsx` defines a `RegionCard` for the mobile grid view (image + overlay + fallback plain card). `vietnam-map.tsx` defines a different `RegionCard` for the detail-panel horizontal card with hover sync to the SVG map. Both are local (not exported), so no runtime conflict today, but:
- A developer reading either file may not realise the other exists.
- If `vietnam-map.tsx` is split into sub-files, the name will collide in the same directory.
- The two cards share structural patterns (thumbnail + name + description) that could be a shared base.

**Fix:** Rename to `RegionGridCard` (mobile grid) and `RegionDetailCard` (map panel). Consider sharing the thumbnail + text section as a `RegionCardBase`.

---

### ISSUE-07 — Hardcoded hex colors in `regionColors` instead of design tokens
**File:** `src/components/explore/vietnam-map.tsx` lines 162–176
**Severity:** LOW

```ts
const regionColors: Record<string, { fill: string; hover: string }> = {
  halong: { fill: "#99f6e4", hover: "#5eead4" },
  hanoi:  { fill: "#fde68a", hover: "#fcd34d" },
  ...
}
```
These are raw hex values. Several match Tailwind color tokens exactly (`#99f6e4` = `teal-200`, `#5eead4` = `teal-300`, `#fde68a` = `amber-200`). The project uses an OKLch color system (Tailwind CSS 4) and has named tokens like `jade-mist`, `golden-hour`. Mixing raw hex in component code diverges from the design system.

Additionally, the SVG island inset uses `fill="#dbeafe"` (line 402) and `fill="#e2b86e"` (line 416) as bare SVG attributes — invisible to Tailwind's purge and the design system.

**Fix:** Define region palette in a constants file using Tailwind CSS 4 `var(--color-*)` references or OKLch literals. At minimum centralise them; ideally reference existing design tokens where they overlap.

---

### ISSUE-08 — `CruiseFilters` uses `next/navigation` router instead of `@/i18n/navigation`
**File:** `src/components/cruise/cruise-filters.tsx` lines 4–5
**Severity:** HIGH

```ts
import { usePathname, useRouter, useSearchParams } from "next/navigation"
```
The project convention (`CLAUDE.md`) mandates using `useRouter` and `usePathname` from `@/i18n/navigation`. Using the base Next.js versions bypasses locale-aware routing — `router.replace(pathname, ...)` will not preserve the active locale prefix when navigating.

**Fix:** Change the import to `@/i18n/navigation`. Note: `useSearchParams` is not re-exported by `next-intl`, so keep that import from `next/navigation` (it has no locale relevance).

---

### ISSUE-09 — Same violation in `tour-grid.tsx`
**File:** `src/components/tour/tour-grid.tsx` lines 4–5
**Severity:** HIGH

```ts
import { usePathname, useRouter, useSearchParams } from "next/navigation"
```
Same issue as ISSUE-08. `TourFilters` calls `router.replace(pathname, ...)` without locale — filter changes on `/vi/tours` will silently strip the `/vi/` prefix.

**Fix:** Same as ISSUE-08.

---

### ISSUE-10 — `TourGridInner` mixes data-fetching, filtering, and pagination rendering
**File:** `src/components/tour/tour-grid.tsx` lines 240–342
**Severity:** MEDIUM

`TourGridInner` is doing three things:
1. Fetching data on region-change via a `useEffect` that compares `region` to a `prevRegion` ref.
2. Client-side filtering/sorting (via `useFilteredTours`).
3. Rendering the card grid and Load More button.

The `useEffect` with `prevRegion` ref is a manual equality check to avoid re-running on first mount — a pattern that can be replaced by a key-reset approach (`key={region}` on the component) or by moving the fetch to a proper data layer. It also triggers a loading spinner mid-page rather than showing a skeleton grid.

The `Suspense fallback={null}` wrapper (line 354) means the page shows nothing while the inner component hydrates — this is a missing loading state.

**Fix:**
1. Extract the load-more + pagination state into a `usePaginatedTours` hook.
2. Replace the `prevRegion` ref pattern with `key={region}` on `TourGridInner` (React will remount cleanly).
3. Provide a real `Suspense` fallback (skeleton cards) instead of `null`.

---

### ISSUE-11 — `StaggerGrid` has dead code (`_containerVariants`, `_itemVariants`)
**File:** `src/components/shared/stagger-grid.tsx` lines 11–23
**Severity:** LOW

Two variant objects are defined with leading-underscore names indicating they are unused:
```ts
const _containerVariants = { ... }
const _itemVariants = { ... }
```
These appear to be leftovers from an earlier implementation. `StaggerGrid` itself is now a plain `<div>` (no animation), while `StaggerGridItem` uses inline `initial`/`whileInView` props — making the variants doubly unused.

**Fix:** Delete `_containerVariants` and `_itemVariants`.

---

### ISSUE-12 — `StaggerChildren` renders children without variant injection
**File:** `src/components/animations/stagger-children.tsx` lines 73–84
**Severity:** MEDIUM

`StaggerChildren` sets up a `containerVariants` with `staggerChildren`, but `_itemVariants` is defined locally as a prefixed-underscore variable (never used). The container's `staggerChildren` directive only works if child elements use `variants` with matching `hidden`/`visible` keys. The component relies on the caller wrapping each child in `<StaggerItem>`, but there is no enforcement of this — passing plain `<div>` children produces silent no-op stagger.

The `_itemVariants` definition is dead code (underscore-prefixed, never referenced in JSX).

**Fix:** Document clearly in JSDoc that direct children must be `<StaggerItem>`. Remove `_itemVariants`. Consider whether `StaggerItem` should be a required child via a render-prop API to make the coupling explicit.

---

### ISSUE-13 — `portable-text.tsx` uses `<img>` instead of `next/image`
**File:** `src/components/portable-text.tsx` lines 58–66 and 98–104
**Severity:** MEDIUM

The Sanity image and inline gallery types render using a plain `<img>` tag, bypassing Next.js image optimisation (WebP conversion, responsive sizes, lazy loading via browser). This will serve unoptimised full-resolution images from Sanity's CDN for every blog post and portable-text block.

```tsx
<img
  src={urlFor(value).width(800).auto("format").quality(80).url()}
  ...
  loading="lazy"
/>
```

The `urlFor` call already transforms the image, but Next.js `<Image>` would add responsive `srcset` and automatic format selection on the delivery side.

**Fix:** Use `next/image` with `fill` or explicit `width`/`height`. Since Sanity images may have variable aspect ratios, wrap in a sized container and use `fill` + `object-cover`, or read `value.asset.metadata.dimensions` for natural dimensions.

---

### ISSUE-14 — `portable-text.tsx` has an untyped inline image map callback
**File:** `src/components/portable-text.tsx` lines 93–95
**Severity:** LOW

```ts
(img: { asset?: { _ref: string }; alt?: string; caption?: string }, i: number) => {
```
This inline type annotation is fragile — if the Sanity `imageGallery` schema changes, TypeScript will not catch the mismatch here. The type should be derived from the generated Sanity types.

**Fix:** Define an `ImageGalleryItem` interface (or import from Sanity types) and replace the inline annotation.

---

### ISSUE-15 — `analytics.tsx` inlines GA config string with potential XSS via env var
**File:** `src/components/analytics.tsx` lines 18–22
**Severity:** LOW

```ts
gtag('config', '${GA_ID}', {
```
`GA_ID` is a `NEXT_PUBLIC_` variable interpolated directly into a `<Script>` string. If someone sets an unexpected value (or it contains a quote), this could break or be exploited. The standard pattern is to pass the measurement ID as a `data-` attribute and read it in the script, or use the official `next/third-parties/google` package.

**Fix:** Use `@next/third-parties/google` (`<GoogleAnalytics gaId={GA_ID} />`) which handles this safely, or at minimum JSON-encode `GA_ID` before interpolation: `` `${JSON.stringify(GA_ID)}` ``.

---

### ISSUE-16 — `language-switcher.tsx` mixes `cn()` and template-literal class strings
**File:** `src/components/layout/language-switcher.tsx` lines 58–60
**Severity:** LOW

The language option `<button>` uses a template literal for conditional classes:
```tsx
className={`flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-sm transition-colors hover:bg-secondary ${
  locale === lang.code ? "bg-secondary font-medium" : ""
}`}
```
The rest of the file (and the project) uses `cn()` for conditional class merging, which handles deduplication and conflict resolution. The template literal approach can result in trailing whitespace and does not merge conflicting classes.

**Fix:** Replace with `cn("flex w-full ...", locale === lang.code && "bg-secondary font-medium")`.

---

### ISSUE-17 — `image-gallery.tsx` hardcodes "+N more" and "View all N photos" in English
**File:** `src/components/cruise/image-gallery.tsx` lines 102 and 117–118
**Severity:** MEDIUM

```tsx
<span className="text-lg font-semibold text-white">+{remainingCount} more</span>
...
View all {images.length} photos
```
These strings are not translated. The component is used on cruise detail pages which are available in 5 locales. A Vietnamese or Japanese user will see English text.

**Fix:** The component is already a `"use client"` component. Add `const t = useTranslations("common")` and add translation keys `galleryMore` / `galleryViewAll` to all locale files.

---

### ISSUE-18 — `cruise-grid.tsx` hardcodes "cabins" label
**File:** `src/components/cruise/cruise-grid.tsx` line 54
**Severity:** LOW

```tsx
<span className="flex items-center gap-1">{cruise.cabinCount} cabins</span>
```
The word "cabins" is not translated, while adjacent labels (location, guests) come from product card data. If the card is rendered for Japanese or Vietnamese users the label will be English.

**Fix:** Pass the label through `useTranslations` or accept a `cabinCountLabel` prop from the parent that already has a translation.

---

### ISSUE-19 — `breadcrumbs.tsx` uses index as React key
**File:** `src/components/layout/breadcrumbs.tsx` lines 37, 39
**Severity:** LOW

```tsx
{items.map((item, index) => (
  <Fragment key={index}>
```
Using array index as key is acceptable for static, reorder-immune lists, but breadcrumb items can change between navigations (especially in SPAs). React uses keys to reconcile and animate transitions; index keys prevent correct diffing if items are reordered or a middle item is replaced.

**Fix:** Use `key={item.href ?? item.label}` — both are expected to be unique per breadcrumb trail.

---

### ISSUE-20 — `vietnam-map.tsx` province sets partially duplicate `regions.ts` province lists
**File:** `src/components/explore/vietnam-map.tsx` lines 28–100 vs `src/data/regions.ts` lines 22–99
**Severity:** MEDIUM

`northProvinces`, `centralProvinces`, and `southProvinces` in `vietnam-map.tsx` are `Set<string>` literals used to filter which provinces appear in each map section. The same provinces are already listed as `provinceIds` arrays inside `tourismRegions` in `src/data/regions.ts`. The two sources can drift: adding a region's province to `regions.ts` will not automatically include it in the correct section set in `vietnam-map.tsx`.

The `northRegionIds`, `centralRegionIds`, `southRegionIds` sets in `regions.ts` already define the section membership at the region level, which is enough to derive province membership.

**Fix:** Compute `northProvinces`, `centralProvinces`, `southProvinces` programmatically from `tourismRegions` filtered by `northRegionIds` etc., then `.flatMap(r => r.provinceIds)`. Remove the hardcoded `Set` literals.

---

### ISSUE-21 — `Suspense fallback={null}` hides loading state on filter/route change
**File:** `src/components/cruise/cruise-grid.tsx` line 69 and `src/components/tour/tour-grid.tsx` line 354
**Severity:** MEDIUM

Both grid wrappers use:
```tsx
<Suspense fallback={null}>
```
This means during hydration or when `useSearchParams` triggers a re-render boundary, the user sees an empty page rather than a loading skeleton. For the tour grid specifically, `TourGridInner` fetches data on region changes (ISSUE-10), and the null fallback means the content disappears with no feedback.

**Fix:** Provide a skeleton fallback — e.g., a `<SkeletonGrid>` with mocked card outlines — matching the grid layout. This is a WCAG and UX requirement.

---

### ISSUE-22 — `MasterView` and `DetailView` receive `t` as a prop instead of calling `useTranslations` directly
**File:** `src/components/explore/vietnam-map.tsx` lines 229–234, 298–313
**Severity:** LOW

Both sub-components accept:
```ts
t: ReturnType<typeof useTranslations<"explore">>
```
This is a non-standard pattern. `useTranslations` is a hook and can be called inside any client component. Passing it as a prop makes the type verbose, couples sub-components to the parent's translation scope, and obscures the dependency. The motivation is presumably to avoid calling the hook three times, but `useTranslations` is a lightweight lookup — there is no performance reason to hoist it.

**Fix:** Have `MasterView` and `DetailView` each call `useTranslations("explore")` directly. Remove `t` from their props interfaces.

---

## Summary Table

| # | File | Severity | Category |
|---|------|----------|----------|
| 01 | header.tsx + mobile-nav.tsx | MEDIUM | Duplication |
| 02 | header.tsx + mobile-nav.tsx | MEDIUM | Duplication / hardcoded values |
| 03 | cruise-filters.tsx + tour-grid.tsx | HIGH | Duplication |
| 04 | cruise-filters.tsx | LOW | Inline styles |
| 05 | vietnam-map.tsx | MEDIUM | File too large / separation of concerns |
| 06 | region-cards.tsx + vietnam-map.tsx | MEDIUM | Naming |
| 07 | vietnam-map.tsx | LOW | Hardcoded design tokens |
| 08 | cruise-filters.tsx | HIGH | Wrong router import (locale bug) |
| 09 | tour-grid.tsx | HIGH | Wrong router import (locale bug) |
| 10 | tour-grid.tsx | MEDIUM | Mixing concerns / missing loading state |
| 11 | stagger-grid.tsx | LOW | Dead code |
| 12 | stagger-children.tsx | MEDIUM | Silent coupling / dead code |
| 13 | portable-text.tsx | MEDIUM | Unoptimised images |
| 14 | portable-text.tsx | LOW | Inline type / untyped data |
| 15 | analytics.tsx | LOW | Potential injection / use official package |
| 16 | language-switcher.tsx | LOW | Inconsistent class merging |
| 17 | image-gallery.tsx | MEDIUM | Untranslated strings |
| 18 | cruise-grid.tsx | LOW | Untranslated string |
| 19 | breadcrumbs.tsx | LOW | Index-based React key |
| 20 | vietnam-map.tsx | MEDIUM | Duplicated data / single source of truth |
| 21 | cruise-grid.tsx + tour-grid.tsx | MEDIUM | Missing loading state |
| 22 | vietnam-map.tsx | LOW | Prop-drilling hook result |

**HIGH priority (must fix):** ISSUE-03, ISSUE-08, ISSUE-09
**MEDIUM priority (should fix):** ISSUE-01, ISSUE-02, ISSUE-05, ISSUE-06, ISSUE-10, ISSUE-12, ISSUE-13, ISSUE-17, ISSUE-20, ISSUE-21
**LOW priority (nice to have):** ISSUE-04, ISSUE-07, ISSUE-11, ISSUE-14, ISSUE-15, ISSUE-16, ISSUE-18, ISSUE-19, ISSUE-22
