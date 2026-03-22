# Code Quality Audit: Folder Structure & File Naming

Audited: 2026-03-22
Scope: ~90 source files in `src/`, plus `messages/`, `scripts/`, config files
Baseline: Next.js 16 App Router conventions, next-intl, next-sanity community patterns

---

## 1. Top-level `src/` Organization

### Current state

```
src/
  app/          # Next.js App Router pages + API routes + studio
  components/   # UI and feature components
  data/         # Static data (regions, map manifest)
  i18n/         # next-intl configuration
  lib/          # Utilities, helpers
  sanity/       # Sanity CMS: client, queries, schemas, types
  proxy.ts      # next-intl middleware (Next.js 16 naming)
```

### Assessment

The top-level organization is solid and follows the mainstream Next.js App Router pattern. The directories map cleanly to responsibilities. Missing directories commonly seen in larger projects (hooks/, types/, services/, constants/, config/) are not yet needed at this project's size -- see Finding 8 for details.

**Recommendation**: Keep as-is.
**Priority**: N/A (no issue)

---

## 2. Component Directory Structure

### Current state

```
components/
  animations/     # FadeIn, Counter, StaggerChildren (barrel export)
  cruise/         # cruise-filters, cruise-grid, image-gallery
  explore/        # region-cards, vietnam-map
  layout/         # header, footer, breadcrumbs, language-switcher, mobile-nav
  shared/         # product-card, stagger-grid
  tour/           # tour-grid
  ui/             # shadcn/ui primitives (21 files)
  analytics.tsx   # Standalone at root
  portable-text.tsx  # Standalone at root
```

### Assessment

The hybrid organization (feature folders + shared/ + ui/) is appropriate for this project size. Feature folders (cruise/, tour/, explore/) create clear ownership. The `ui/` directory follows shadcn/ui conventions exactly. The `shared/` directory contains cross-feature components that don't belong to a single domain.

**Issues found**:

- `analytics.tsx` and `portable-text.tsx` sit loose at the `components/` root. They should live in a subdirectory.
  - `analytics.tsx` fits in `layout/` (it is rendered once in the root layout).
  - `portable-text.tsx` fits in `shared/` (it is a reusable renderer used by multiple pages).

**Recommendation**: Move `analytics.tsx` to `layout/` and `portable-text.tsx` to `shared/`. Otherwise keep the hybrid feature/type organization.
**Priority**: LOW (cosmetic consistency; the current location works fine)

---

## 3. File Naming Conventions

### Current state

All component files use **kebab-case**: `cruise-filters.tsx`, `vietnam-map.tsx`, `product-card.tsx`, `language-switcher.tsx`. This is consistent across the entire codebase.

Data and utility files also use kebab-case: `map-manifest.ts`, `icon-map.ts`, `i18n-metadata.ts`, `structured-data.ts`.

Sanity schemas use kebab-case: `blog-post.ts`, `cruise-translation.ts`, `team-member.ts`.

### Assessment

Naming is remarkably consistent. Every file uses kebab-case, which aligns with Next.js community conventions (the App Router uses kebab-case for route segments, and the ecosystem generally favors kebab-case file names for non-component files).

One minor inconsistency worth noting: `block-content.ts` (Sanity schema) vs `portable-text.tsx` (component). These represent the same concept (rich text) but use different terms. This is actually correct -- Sanity calls it "block content" and `@portabletext/react` calls it "portable text" -- so the naming accurately reflects each file's domain.

**Recommendation**: Keep as-is. The naming is clean and consistent.
**Priority**: N/A (no issue)

---

## 4. Where Things Live

### Current state

- `src/lib/utils.ts` -- `cn()` utility (shadcn convention)
- `src/lib/constants.ts` -- `TOURS_PAGE_SIZE` (single constant)
- `src/lib/i18n-metadata.ts` -- `getAlternateLanguages()` helper
- `src/lib/icon-map.ts` -- Lucide icon lookup by string name
- `src/lib/structured-data.ts` -- JSON-LD generators for SEO
- `src/data/regions.ts` -- Vietnam tourism regions (static data)
- `src/data/map-manifest.ts` -- Map image data loader

### Assessment

**Good decisions**:
- `lib/` is used correctly for pure utility functions with no side effects.
- `data/` as a separate directory for static domain data is clean. It avoids polluting `lib/` with business-domain constants.
- Sanity queries live in `sanity/lib/queries.ts`, keeping data-fetching concerns inside the CMS boundary.

**Questionable placements**:

1. **`lib/structured-data.ts`** imports `SanityCruise` type and generates SEO schemas tightly coupled to the Sanity data model. It is more of a "service" than a utility. At current size this is fine, but if more structured data generators appear, consider a `lib/seo/` or `lib/structured-data/` directory.

2. **`lib/icon-map.ts`** is UI-specific (maps string names to Lucide components). It could arguably live in `components/shared/`. However, it is consumed by multiple feature components, so `lib/` is a reasonable home.

3. **`lib/i18n-metadata.ts`** is tightly coupled to i18n routing. It could live in `src/i18n/` alongside the other i18n files. The function uses `routing` from `@/i18n/routing` already.

**Recommendation**:
- Move `lib/i18n-metadata.ts` to `i18n/metadata.ts`. It belongs with the i18n module.
- Keep everything else as-is for now.

**Priority**: LOW (move i18n-metadata), N/A (the rest)

---

## 5. Custom Hook Placement

### Current state

There is exactly one custom hook: `useFilteredCruises` in `src/components/cruise/cruise-filters.tsx`. It is defined in the same file as the `CruiseFilters` component that uses it, but is also exported for use by other components (likely `cruise-grid.tsx`).

### Assessment

Colocating the hook with its primary consumer is the right call at this scale. A standalone `hooks/` directory would be premature -- there is only one custom hook. If the project grows to 5+ custom hooks, creating `src/hooks/` would make sense.

**Issue**: The hook is exported from a component file. This means any consumer that imports `useFilteredCruises` also pays the parse cost of the entire `CruiseFilters` component. If tree-shaking is not sufficient, extracting the hook to `cruise/use-filtered-cruises.ts` would be cleaner.

**Recommendation**: Extract `useFilteredCruises` (plus the type exports `SortOption`, `DurationFilter`, etc.) into `components/cruise/use-filtered-cruises.ts`. Keep the hook colocated in the feature folder rather than creating a top-level `hooks/` directory.
**Priority**: MEDIUM (affects bundle splitting for any consumer that only needs the hook)

---

## 6. `messages/` Location

### Current state

Translation files live at the project root: `messages/{locale}.json` (en, vi, zh, ko, ja).

The `src/i18n/request.ts` file imports them via relative path: `../../messages/${locale}.json`.

### Assessment

The next-intl documentation and official examples place `messages/` at the project root, not under `src/`. This is the conventional location. The reasoning: message files are content, not source code. They are similar to `public/` assets -- they are inputs to the build, not part of the application logic.

Moving them under `src/i18n/messages/` would work but goes against the next-intl convention. It would also require updating the import path in `request.ts` and potentially the `tsconfig.json` include patterns.

**Recommendation**: Keep `messages/` at the project root. This follows next-intl conventions.
**Priority**: N/A (current location is correct)

---

## 7. Sanity Directory Structure

### Current state

```
src/sanity/
  env.ts              # Environment variables
  types.ts            # TypeScript interfaces for Sanity documents
  lib/
    client.ts         # Sanity client configuration
    fetch.ts          # sanityFetch wrapper
    image.ts          # urlFor helper
    queries.ts        # GROQ queries
  schemas/
    index.ts          # Barrel export of all schema types
    fields/
      language.ts     # Shared language field definition
    block-content.ts
    blog-post.ts
    cruise.ts
    cruise-translation.ts
    tour.ts
    tour-translation.ts
    team-member.ts
    team-member-translation.ts
    testimonial.ts
    testimonial-translation.ts
    site-settings.ts
```

### Assessment

This follows the `next-sanity` convention well. The official `next-sanity` starter (`sanity-io/sanity-template-nextjs-app-router`) uses exactly this pattern: `src/sanity/` with `lib/` and `schemas/` subdirectories.

Some projects put schemas at the root level (`/schemas/`) when Sanity Studio is a separate project. Since this project embeds Studio at `/studio` within the Next.js app, keeping schemas inside `src/sanity/` is correct -- they are part of the same codebase and deployment.

**Good decisions**:
- `schemas/fields/language.ts` for shared field definitions shows forward-thinking organization.
- `lib/` separating client, fetch, image, and queries is clean.
- `types.ts` at the `sanity/` root is a reasonable location -- it represents the TypeScript view of Sanity's data model.

**One concern**: `types.ts` contains hand-written interfaces rather than generated types. Sanity has `sanity typegen` which generates types from schemas automatically. Hand-written types risk drifting from the actual schema. This is a correctness concern, not a structural one, so it is out of scope for this audit.

**Recommendation**: Keep as-is. The structure follows next-sanity conventions precisely.
**Priority**: N/A (no structural issue)

---

## 8. `scripts/` Directory

### Current state

```
scripts/
  apply-region-fixes.ts
  audit-tour-regions.ts
  crosscheck-tour-regions.ts
  generate-map-assets.ts
  migrate-remaining-parent-child.ts
  migrate-tours-parent-child.ts
  research-tour-regions.ts
  synthesize-tour-audit.ts
```

### Assessment

Eight scripts in a flat directory. They fall into three categories:

1. **Migration scripts** (2): `migrate-tours-parent-child.ts`, `migrate-remaining-parent-child.ts`
2. **Audit pipeline** (4): `audit-tour-regions.ts`, `crosscheck-tour-regions.ts`, `research-tour-regions.ts`, `synthesize-tour-audit.ts`
3. **Asset generation** (1): `generate-map-assets.ts`
4. **Data fixes** (1): `apply-region-fixes.ts`

At 8 files, the flat structure still works. The naming is descriptive and the verb-noun pattern is consistent. If this grows to 15+ scripts, subdirectories by category (migrations/, audit/, generate/) would help.

**Recommendation**: Keep flat for now. If adding more scripts, consider subdirectories.
**Priority**: LOW

---

## 9. Missing Directories

### Should there be a `hooks/` directory?

No. One custom hook exists and is colocated with its feature component. A top-level `hooks/` directory is warranted at 5+ hooks that are shared across features.

### Should there be a `types/` directory?

No. Domain types live in `sanity/types.ts` (the CMS is the source of truth). Component-level types are colocated with their components (e.g., `TourCardData` in `tour-grid.tsx`, filter types in `cruise-filters.tsx`). A separate `types/` directory would fragment type ownership.

### Should there be a `services/` directory?

Borderline. Currently, data-fetching logic lives in two places:
- `sanity/lib/queries.ts` + `sanity/lib/fetch.ts` (GROQ queries and the fetch wrapper)
- `app/[locale]/(site)/tours/actions.ts` (server action that orchestrates fetching + mapping)

The `actions.ts` file does data fetching, mapping, and image URL generation -- it is effectively a service. If more server actions appear for cruises, blog, etc., a pattern will emerge. But at one file, creating a `services/` directory is premature.

### Should there be a `constants/` or `config/` directory?

No. `lib/constants.ts` has a single export (`TOURS_PAGE_SIZE`). The `data/` directory serves the role of domain constants. The `i18n/config.ts` handles i18n configuration. A dedicated `constants/` or `config/` directory would add indirection for minimal benefit.

### Should there be a `middleware.ts`?

The project correctly uses `proxy.ts` per Next.js 16's rename from `middleware.ts` to `proxy.ts`. This is documented in `CLAUDE.md` and is correct.

**Recommendation**: No new directories needed at current project size.
**Priority**: N/A

---

## 10. File Colocation

### Current state

Page-specific logic is partially colocated:
- `app/[locale]/(site)/tours/actions.ts` -- server action colocated with the tours page (good)
- `app/[locale]/(site)/*/loading.tsx` -- loading states colocated with pages (good)
- But all visual components live in `components/` regardless of whether they are page-specific

### Assessment

For this project size (~90 files), keeping components in a central `components/` directory is the right call. The App Router supports colocation (putting components next to their `page.tsx`), but the benefit scales with project size:

- **< 100 files**: Central `components/` is easier to navigate. You know where everything is.
- **100-300 files**: Feature colocation starts to pay off. Components used by only one page should live next to that page.
- **300+ files**: Full colocation or feature modules become necessary.

Currently, most components are shared across pages (header, footer, product-card, stagger-grid) or tightly bound to a feature domain (cruise/, tour/, explore/). The feature folders in `components/` effectively serve as colocation -- they group by domain even if not by route.

**Recommendation**: Keep the current approach. When a component is truly page-specific and used nowhere else, colocating it next to its page is fine (as done with `actions.ts`), but there is no need to move existing components.
**Priority**: N/A

---

## 11. Barrel Exports (Index Files)

### Current state

Two barrel exports exist:
1. `components/animations/index.ts` -- re-exports Counter, FadeIn, StaggerChildren, StaggerItem
2. `sanity/schemas/index.ts` -- re-exports all schema types as `schemaTypes` array

### Assessment

Both barrel exports are used appropriately:

- `animations/index.ts` groups tightly related animation primitives. There are only 3 files being re-exported. Circular dependency risk is zero -- animation components do not import from each other or from other feature modules.

- `schemas/index.ts` is required by Sanity's configuration. It must export all schema types as an array. This is the standard pattern from Sanity's docs.

No other directories use barrel exports. The `ui/` directory (shadcn) intentionally does NOT have a barrel export, which is correct -- shadcn components are imported individually, and a barrel export would defeat tree-shaking for 21 components.

**Recommendation**: Keep as-is. The barrel exports are minimal and purposeful.
**Priority**: N/A (no issue)

---

## 12. Bug Found: Wrong Import in cruise-filters.tsx

### Current state

`src/components/cruise/cruise-filters.tsx` line 4:
```ts
import { usePathname, useRouter, useSearchParams } from "next/navigation"
```

### Assessment

The project's CLAUDE.md explicitly states: "Use `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` -- NOT from `next/link` or `next/navigation`." This file imports `usePathname` and `useRouter` from `next/navigation`, violating the project convention.

However, `useSearchParams` is NOT exported by next-intl's `createNavigation`, so it must come from `next/navigation`. The fix is to split the import:
- `useSearchParams` from `next/navigation` (correct, next-intl does not provide this)
- `usePathname`, `useRouter` from `@/i18n/navigation` (per project convention)

**Recommendation**: Fix the import.
**Priority**: HIGH (i18n routing bug -- locale-unaware pathname/router could cause navigation issues in non-English locales)

---

## Summary

| # | Finding | Priority | Action |
|---|---------|----------|--------|
| 1 | Top-level src/ organization | - | Keep |
| 2 | Loose files at components/ root | LOW | Move analytics.tsx and portable-text.tsx |
| 3 | File naming conventions | - | Keep (consistent kebab-case) |
| 4 | i18n-metadata.ts placement | LOW | Move to src/i18n/metadata.ts |
| 5 | Hook colocated in component file | MEDIUM | Extract to separate file in same folder |
| 6 | messages/ at project root | - | Keep (follows next-intl convention) |
| 7 | Sanity directory structure | - | Keep (follows next-sanity convention) |
| 8 | scripts/ flat structure | LOW | Keep flat for now |
| 9 | No missing directories needed | - | Keep |
| 10 | Central components/ vs colocation | - | Keep central approach |
| 11 | Barrel exports minimal and safe | - | Keep |
| 12 | Wrong import in cruise-filters.tsx | HIGH | Fix: use @/i18n/navigation for usePathname, useRouter |

**Overall assessment**: The project structure is well-organized for its size. It follows Next.js App Router, next-intl, next-sanity, and shadcn/ui conventions correctly. The one HIGH-priority finding is an i18n import bug, not a structural problem. The structural recommendations are all LOW/MEDIUM and can be addressed incrementally.
