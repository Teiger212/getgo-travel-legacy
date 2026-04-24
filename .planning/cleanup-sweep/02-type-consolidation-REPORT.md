# Type Consolidation Report

## Summary

6 consolidations shipped, 7 clusters discovered + intentionally left local, 0 items flagged `NEEDS-HUMAN-CALL`.

Each consolidation is an atomic commit on `chore/cleanup-type-consolidation`.

Total lines removed: -41, added: +21 (net -20 lines of code, duplicate type declarations collapsed into imports).

## Shipped consolidations

### 1. `Direction` — animation direction union (3 copies → 1 canonical)

- **Before:** local `type Direction = "up" | "down" | "left" | "right" | "none"` in both `src/components/animations/fade-in.tsx` and `src/components/animations/stagger-children.tsx`. Canonical definition already existed (unused) in `src/components/animations/types.ts`.
- **After:** both files `import type { Direction } from "./types"`. Canonical file is now actually used.
- **Rationale:** Textbook duplication of an identical union across 3 files in the same module. The shared types file was already sitting there as an orphan.

### 2. `Locale` / `ShortlistLocale` / `SupportedLocale` — locale union (3 copies → 1 canonical)

- **Before:**
  - `src/i18n/config.ts` — `Locale = (typeof locales)[number]` derived from the `locales` tuple (the correct source of truth).
  - `src/lib/shortlist-email.ts` — `type ShortlistLocale = "en" | "vi" | "zh" | "ko" | "ja"` (hand-redeclared duplicate).
  - `src/app/api/shortlist/unsubscribe/route.ts` — `type SupportedLocale = "en" | "vi" | "zh" | "ko" | "ja"` (another hand-redeclared duplicate).
- **After:**
  - `ShortlistLocale` is kept as `type ShortlistLocale = Locale` (alias marked `@deprecated`) because the public API is imported by `src/lib/shortlist-email.test.ts` and `src/app/actions/shortlist.ts`. Preserves stability while pointing future reads at the canonical type.
  - `SupportedLocale` (no external consumers) deleted outright and the route now imports `Locale` directly.
- **Rationale:** Three files hand-wrote the same literal union drift-free. When we add a locale, the `locales` tuple was the only place that had to change before — now the other two places also stay correct automatically.

### 3. `GalleryImage` / `LightboxImage` — { url; alt; lqip? } (3 copies → 1 canonical)

- **Before:**
  - `src/lib/sanity-mappers.ts` — `export interface GalleryImage { url: string; alt: string; lqip?: string }` (producer; returned by `buildGalleryImages()`).
  - `src/components/shared/image-gallery.tsx` — identical local `interface GalleryImage`.
  - `src/components/shared/image-lightbox.tsx` — identical local `interface LightboxImage` (same shape, different name).
- **After:** both components `import type { GalleryImage } from "@/lib/sanity-mappers"` (the module that already produces these values). `LightboxImage` renamed to `GalleryImage` at its two use sites.
- **Rationale:** The producer (`buildGalleryImages`) and both consumers now agree on a single type. The original renaming to `LightboxImage` was gratuitous — it's the same shape.

### 4. `RawSearchParams` — Next.js search params shape (2 copies → canonical)

- **Before:** already exported from `@/lib/types` and used by `tour-filter-helpers.ts`. `cruise-filter-helpers.ts` had a local `type RawSearchParams = Record<string, string | string[] | undefined>` redeclaration.
- **After:** `cruise-filter-helpers.ts` imports from `@/lib/types`.
- **Rationale:** Only 2 places, but the canonical module already existed and the other filter helper was already using it. This is "remove a local redeclaration of an existing shared type," not a new consolidation — justified explicitly below the 3+ threshold because zero new architecture is introduced.

### 5. `ExternalReview` → `SanityExternalReview` — testimonials section (2 copies → canonical)

- **Before:**
  - `src/components/home/testimonials-section.tsx` — local `interface ExternalReview` with nullable fields (`reviewerName: string | null`, `rating: number | null`, `text: string | null`).
  - `src/sanity/types.ts` — `SanityExternalReview = FEATURED_EXTERNAL_REVIEWS_QUERY_RESULT[number]` with stricter (non-null) fields from TypeGen.
- **After:** `TestimonialsSection` takes `reviews: SanityExternalReview[]` directly. The caller (`src/app/[locale]/(site)/page.tsx`) was already fetching `SanityExternalReview[]`, so they now agree.
- **Rationale:** Only 2 places but the component was accepting a *looser* shape than its only caller ever passes. Using the canonical type closes that mismatch. The component's remaining `rating ?? 0` / `featured.reviewDate && …` checks are harmless (TS narrows them to no-ops) and out of scope to strip — this is type consolidation, not dead-code elimination.

### 6. `TeamMember` → `SanityTeamMember` — team section (2 copies → canonical)

- **Before:**
  - `src/components/about/team-section.tsx` — local `type TeamMember = Extract<TEAM_MEMBERS_QUERY_RESULT[number], { name: string }>`.
  - `src/sanity/types.ts` — `SanityTeamMember = Extract<TEAM_MEMBERS_QUERY_RESULT[number], { name: string; role: unknown }>` (the slightly stricter "full" branch).
- **After:** `TeamSection` uses `SanityTeamMember`. The parent page (`src/app/[locale]/(site)/about/page.tsx`) was already fetching into `SanityTeamMember[]`.
- **Rationale:** Same pattern as #5 — producer and consumer were computing near-identical `Extract<>` chains over the same generated query result. Collapsing to the canonical one removes the drift risk.

## Discovered but INTENTIONALLY NOT consolidated

Each of these was inspected and ruled out for a specific reason.

- **`ImageGalleryLabels` vs `ImageLightboxLabels`** — only 2 places, component-coupled i18n label bags (strings for morePhotos / viewAllPhotos / closeGallery etc). `ImageGalleryLabels` is a superset, but the overlap is small and these are tied to the component's own translation keys. Colocation wins; extracting would just push label-name churn to a shared file.
- **`CruiseFilterInput` vs `TourFilterInput`** — look alike but have diverged on purpose: cruise has `cruiseArea?: string`, tour has `regions?: string[]`. Differences exist because they feed different filter matchers.
- **`SortOption` vs `TourSortOption`** — cruise has `"price-asc" | "price-desc" | "rating" | "name"`; tour adds `"duration"`. Deliberately different.
- **`CruiseItineraryDay` vs `TourItineraryDay`** — same file prefix, entirely different shapes. Cruise itinerary days have `activities[]`; tour itinerary days have `description / meals / accommodation`. Different domain concepts that happen to share a suffix.
- **`FormStatus` (shortlist email form) vs `StatusMessage` (walk-in form)** — different shapes and different state-machine semantics. Only 2 instances and they represent different finite state machines.
- **`ProductCardData` / `CruiseCardData` / `TourCardData`** — intentional hierarchy (extends). PR #162 tightened this recently; not touching.
- **Component prop interfaces** (~41 `*Props` interfaces across `src/components/**`) — colocation is the default per the hard rules. Left local.

## NEEDS-HUMAN-CALL

(None — all candidates were either clearly consolidate-able or clearly should stay local.)

## Verification

- `pnpm exec tsc --noEmit` — clean after each commit.
- `pnpm exec vitest run` — all 458 tests across 33 files pass.
- `pnpm build` — compilation succeeds; runtime page-data collection fails on `main` and on this branch with the same pre-existing Sanity `projectId` env issue in the worktree's `.env.development`. Not caused by these changes.

## Files touched

```
src/components/animations/fade-in.tsx
src/components/animations/stagger-children.tsx
src/lib/shortlist-email.ts
src/app/api/shortlist/unsubscribe/route.ts
src/components/shared/image-gallery.tsx
src/components/shared/image-lightbox.tsx
src/lib/cruise-filter-helpers.ts
src/components/home/testimonials-section.tsx
src/components/about/team-section.tsx
```

9 files, 6 atomic commits, zero new files.
