# Pre-Launch Architecture Notes

## Tour Pagination + Server-Side Filtering

**Context:** TourGrid currently loads ALL tours as client props. At 150 tours (6-month target), this is ~75KB inline JSON — too heavy for 60% mobile audience.

**Decision needed:** Move to server-side filtering. The paginated server action (`fetchTours`) already exists but only supports region filtering. Needs extending to all filter types (bestFor, tourType, price range, etc.).

**Approach:** Option 1 (server-side filtering) — filter changes trigger server action with GROQ params, returns paginated results. Sanity CDN is fast enough for this. Debounce filter changes for snappy UX.

**When:** Before launch, after tour catalog exceeds ~50 items.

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

