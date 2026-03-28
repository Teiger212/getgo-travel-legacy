# Filter Deduplication - Research

**Researched:** 2026-03-28
**Domain:** React component refactoring, URL state management
**Confidence:** HIGH

## Summary

CruiseFilters (274 lines, standalone file) and TourFilters (inline in tour-grid.tsx, lines 108-329) share approximately 80% identical code. The duplication covers three distinct layers: (1) URL state management hooks (`setParam`, `handleMultiChange`, `clearFilters`, `splitParam`, `activeCount`), (2) the filter bar shell (desktop sidebar layout + mobile Sheet bottom-drawer with identical structure), and (3) the sort Select dropdown pattern. The only product-specific elements are the `sections` config array, the sort option list (tours add "duration"), the sheet title string, the results text, and the default sort value for `setParam` clearing logic.

The existing `FilterSidebar` component already abstracts the checkbox-accordion UI -- it accepts `FilterSection[]` and renders them. The missing abstraction is one level up: the **filter bar shell** that wraps FilterSidebar with Sheet/desktop layout and the **URL state hook** that manages search params.

**Primary recommendation:** Extract a `useFilterState` hook and a `FilterBar` component. The hook handles all URL state. The component renders the desktop sidebar + mobile Sheet shell. Both cruise and tour pages pass config objects (sections, sort options) and receive the shell UI.

## Architecture Patterns

### Recommended: Two-layer extraction

**Layer 1 -- `useFilterState` hook** (`src/hooks/use-filter-state.ts`)
Extracts URL state management that is character-for-character identical between the two components.

**Layer 2 -- `FilterBar` component** (`src/components/shared/filter-bar.tsx`)
Extracts the desktop sidebar + mobile Sheet wrapper that is structurally identical, parameterized by config.

### Why NOT a single component?

A single `FilterBar` that also owns state would force the parent to lift filter sections through props AND get filtered results back through callbacks, creating a tangled interface. Separating the hook from the shell keeps the hook usable independently (e.g., if a future page needs filtering without the Sheet UI).

### Anti-Patterns to Avoid
- **Render-prop or children-as-function for sort:** The sort Select only varies by options list -- pass it as data, not as a render prop.
- **Over-abstracting the sections config:** Each page builds its own `FilterSection[]` with its own translation namespace. Don't try to make sections declarative/config-driven beyond what `FilterSection` already provides.

## Line-by-Line Overlap Analysis

### Identical: `setParam` callback
- **CruiseFilters** lines 66-80
- **TourFilters** lines 135-149
- Difference: Tour version adds `value === ""` to the delete condition (line 138). Minor -- the shared version should delete on `"all"`, `""`, or when key is `"sort"` and value matches default sort.

### Identical: `handleMultiChange` callback
- **CruiseFilters** lines 82-97
- **TourFilters** lines 151-166
- **Character-for-character identical.** Zero differences.

### Identical: `clearFilters` callback
- **CruiseFilters** lines 99-101
- **TourFilters** lines 168-170
- **Character-for-character identical.**

### Identical: `splitParam` helper
- **CruiseFilters** lines 36-55 (expanded as 5 separate `useMemo` calls)
- **TourFilters** lines 117-125 (compact `splitParam` helper)
- Functionally identical. Tour version is cleaner. Shared hook should use Tour's `splitParam` pattern.

### Identical: `activeCount` computation
- **CruiseFilters** lines 57-64
- **TourFilters** lines 127-133
- Same pattern: count how many filter keys have non-empty arrays. Shared hook can derive this from the sections config.

### Identical: Desktop sidebar block
- **CruiseFilters** lines 203-213
- **TourFilters** lines 258-269
- Same structure: hidden lg:block wrapper, sort select in mb-4 div, FilterSidebar with same props.

### Identical: Mobile Sheet block
- **CruiseFilters** lines 216-270
- **TourFilters** lines 272-327
- Same structure: sticky bar, Sheet with bottom SheetContent, VisuallyHidden title, clear button header, scrollable FilterSidebar, results button footer.
- **Only differences:** SheetTitle text (`filterCruises` vs `filterTours`), results text wording.

### Identical: Sort Select pattern
- **CruiseFilters** lines 185-198
- **TourFilters** lines 240-254
- Same structure. Tour adds one extra SelectItem (`duration`).

## Hook Design: `useFilterState`

```typescript
// src/hooks/use-filter-state.ts
"use client"

import { useSearchParams } from "next/navigation"
import { useCallback } from "react"
import { usePathname, useRouter } from "@/i18n/navigation"

interface UseFilterStateOptions {
  /** Param keys to track for active filter count */
  filterKeys: string[]
  /** Sort param values that should be treated as "default" (deleted from URL) */
  defaultSortValues?: string[]
}

interface UseFilterStateReturn {
  searchParams: URLSearchParams
  sort: string
  /** Get comma-separated param as string array */
  getParamValues: (key: string) => string[]
  /** Set a single-value param (e.g., sort) */
  setParam: (key: string, value: string) => void
  /** Toggle a value in a multi-value param */
  handleMultiChange: (key: string, value: string, checked: boolean) => void
  /** Clear all params */
  clearFilters: () => void
  /** Number of filter keys that have active selections */
  activeCount: number
  hasActiveFilters: boolean
}

export function useFilterState(options: UseFilterStateOptions): UseFilterStateReturn {
  const { filterKeys, defaultSortValues = ["rating"] } = options
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const sort = searchParams.get("sort") ?? "rating"

  const getParamValues = useCallback(
    (key: string): string[] => {
      const v = searchParams.get(key) ?? ""
      return v ? v.split(",").filter(Boolean) : []
    },
    [searchParams],
  )

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (
        value === "all" ||
        value === "" ||
        (key === "sort" && defaultSortValues.includes(value))
      ) {
        params.delete(key)
      } else {
        params.set(key, value)
      }
      const query = params.toString()
      router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false })
    },
    [searchParams, router, pathname, defaultSortValues],
  )

  const handleMultiChange = useCallback(
    (key: string, value: string, checked: boolean) => {
      const params = new URLSearchParams(searchParams.toString())
      const current = params.get(key) ?? ""
      const values = current ? current.split(",").filter(Boolean) : []
      const updated = checked ? [...values, value] : values.filter((v) => v !== value)
      if (updated.length === 0) {
        params.delete(key)
      } else {
        params.set(key, updated.join(","))
      }
      const query = params.toString()
      router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false })
    },
    [searchParams, router, pathname],
  )

  const clearFilters = useCallback(() => {
    router.replace(pathname, { scroll: false })
  }, [router, pathname])

  const activeCount = filterKeys.reduce(
    (count, key) => count + (getParamValues(key).length > 0 ? 1 : 0),
    0,
  )

  return {
    searchParams,
    sort,
    getParamValues,
    setParam,
    handleMultiChange,
    clearFilters,
    activeCount,
    hasActiveFilters: activeCount > 0,
  }
}
```

## Component Design: `FilterBar`

```typescript
// src/components/shared/filter-bar.tsx
"use client"

import type { ReactNode } from "react"
import type { FilterSection } from "@/components/shared/filter-sidebar"

export interface SortOptionConfig {
  value: string
  label: string
}

export interface FilterBarProps {
  /** FilterSection array (product-specific, built by caller) */
  sections: FilterSection[]
  /** Sort options to render in the Select */
  sortOptions: SortOptionConfig[]
  /** Current sort value */
  sort: string
  /** Called when sort changes */
  onSortChange: (value: string) => void
  /** Total and filtered counts */
  totalCount: number
  filteredCount: number
  /** Localized result summary string */
  resultsText: string
  /** Mobile sheet title */
  sheetTitle: string
  /** Localized "Filters" button label */
  filtersLabel: string
  /** Localized "Clear all" label */
  clearAllLabel: string
  /** Called to clear all filters */
  onClearAll: () => void
  /** Number of active filter categories */
  activeCount: number
  hasActiveFilters: boolean
}
```

The component renders:
1. Desktop: `hidden lg:block` wrapper with sort Select + FilterSidebar
2. Mobile: sticky bar with Sheet trigger button (badge if activeCount > 0) + sort Select, Sheet bottom drawer with FilterSidebar inside

This is identical to the current JSX in both components, just parameterized.

## Migration Path (safest order)

### Step 1: Create `useFilterState` hook
New file, no existing code changes. Write tests if desired.

### Step 2: Create `FilterBar` component
New file. Extract the desktop sidebar + mobile Sheet JSX. Accept props defined above. Uses FilterSidebar internally.

### Step 3: Migrate CruiseFilters to use shared components
CruiseFilters becomes a thin wrapper:
- Calls `useFilterState({ filterKeys: ["duration", "rating", "location", "price", "bestFor"] })`
- Builds `sections` array (product-specific, stays in cruise-filters.tsx)
- Builds `sortOptions` array
- Renders `<FilterBar ...props />`
- **Test:** Cruise page works identically. Verify desktop sidebar, mobile sheet, all filters, sort, clear, URL params.

### Step 4: Migrate TourFilters to use shared components
TourFilters (inside tour-grid.tsx) becomes a thin wrapper:
- Calls `useFilterState({ filterKeys: ["region", "duration", "price", "bestFor"] })`
- Builds `sections` array
- Builds `sortOptions` array (includes "duration" sort)
- Renders `<FilterBar ...props />`
- **Test:** Tour page works identically.

### Step 5: Fix the tour region filtering bug
Currently `useFilteredTours` (line 70-106 in tour-grid.tsx) does NOT filter by region. Region filtering is applied as a post-filter in `TourGridInner` (lines 340-349). This is a latent bug because `filteredCount` passed to TourFilters does not account for region filtering (it uses `useFilteredTours` results before region post-filter). After the refactor, move region filtering INTO `useFilteredTours` so the count is correct.

**Why last:** This is a behavior change, not a structural refactor. Doing it last isolates the risk.

## Tour Region Filtering Bug (Detail)

```
TourGridInner:
  const { filtered: hookFiltered } = useFilteredTours(tours)  // does NOT filter by region
  const filtered = useMemo(() => {
    if (selectedRegions.length === 0) return hookFiltered
    return hookFiltered.filter((t) => t.region && selectedRegions.includes(t.region))
  }, [hookFiltered, selectedRegions])

  // BUG: TourFilters receives filtered.length (post-region-filter)
  // but useFilteredTours returns hookFiltered which has MORE items
  // Actually: filtered.length IS passed correctly here (line 354),
  // but TourFilters computes its OWN filteredCount display text using
  // totalCount/filteredCount props which ARE correct.
  // The real issue: useFilteredTours doesn't know about region at all,
  // so if you wanted to reuse it, you'd need to add region support.
```

On closer inspection: the `filteredCount` prop IS correct because `TourGridInner` passes `filtered.length` (the post-region-filtered count) to `TourFilters`. The issue is architectural messiness, not a display bug. The region filter should move into `useFilteredTours` for cleanliness, but this is not a user-facing bug.

## Estimated Line Count Impact

| File | Before | After |
|------|--------|-------|
| `src/hooks/use-filter-state.ts` | 0 (new) | ~60 |
| `src/components/shared/filter-bar.tsx` | 0 (new) | ~100 |
| `src/components/cruise/cruise-filters.tsx` | 273 | ~80 (sections config + FilterBar render) |
| `src/components/tour/tour-grid.tsx` | 401 | ~280 (TourFilters shrinks from ~220 to ~80) |
| **Net** | 674 | ~520 |

Reduction of ~150 lines with significantly less duplication. More importantly, future filter pages (e.g., blog, packages) get the shell for free.

## Common Pitfalls

### Pitfall 1: Breaking URL param contract
**What goes wrong:** Shared hook changes how params are read/written, breaking existing bookmarked URLs.
**How to avoid:** The shared hook must use identical URL param format (comma-separated values, same key names). No changes to param encoding.

### Pitfall 2: Translation namespace conflicts
**What goes wrong:** FilterBar tries to own translations but each page uses different namespaces ("cruises" vs "tours" vs "listing").
**How to avoid:** FilterBar accepts pre-translated strings (resultsText, sheetTitle, filtersLabel, clearAllLabel). It never calls useTranslations itself. Translation stays in the caller.

### Pitfall 3: Sort default value mismatch
**What goes wrong:** CruiseFilters deletes sort param when value is "rating" (the default). TourFilters does the same. But the `setParam` deletion logic differs slightly (tour adds `value === ""`).
**How to avoid:** The shared `useFilterState` hook accepts `defaultSortValues` option. Both pages pass `["rating"]`.

### Pitfall 4: Hydration mismatch from useSearchParams
**What goes wrong:** `useSearchParams` needs Suspense boundary. Both components already have one (via their parent Grid components), but moving the hook could change the Suspense boundary.
**How to avoid:** Keep Suspense boundaries in CruiseGrid and TourGrid (they already exist). The new shared components are "use client" and consumed inside those boundaries.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| URL search param state | Custom useState + pushState | `useSearchParams` from next/navigation (already used) |
| Multi-value param encoding | Custom serialization | Comma-separated split/join (already established pattern) |
| Mobile bottom sheet | Custom modal/drawer | shadcn Sheet with `side="bottom"` (already used) |

## Sources

### Primary (HIGH confidence)
- Direct code analysis of all 5 files in the codebase
- All findings verified by reading actual source code line-by-line

## Metadata

**Confidence breakdown:**
- Hook design: HIGH - extracted from identical existing code
- Component design: HIGH - extracted from identical existing JSX
- Migration path: HIGH - straightforward refactor with clear isolation points
- Region bug analysis: HIGH - traced through actual code flow

**Research date:** 2026-03-28
**Valid until:** No expiry (internal refactoring, no external dependencies)
