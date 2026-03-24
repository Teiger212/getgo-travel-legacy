---
phase: 04-product-enhancements
plan: "01"
subsystem: sanity-schema, shared-components, i18n
tags: [sanity, groq, typescript, components, i18n, product-enhancements]
dependency_graph:
  requires: []
  provides:
    - src/sanity/schemas/cruise-translation.ts (inclusions, exclusions, bestFor fields)
    - src/sanity/schemas/tour-translation.ts (bestFor field)
    - src/sanity/lib/queries.ts (inclusions, exclusions, bestFor in GROQ fragments)
    - src/sanity/types.ts (SanityCruise.inclusions/exclusions/bestFor, SanityTour.bestFor)
    - src/components/shared/inclusions-exclusions.tsx (InclusionsExclusions component)
    - src/components/shared/best-for-badge.tsx (BestForBadge component)
    - src/components/shared/product-card.tsx (bestFor badge slot)
    - messages/*.json (10 bestFor keys + booking + listing + cruiseDetail keys)
  affects:
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx (can now wire inclusions/exclusions/bestFor)
    - src/app/[locale]/(site)/tours/[slug]/page.tsx (can now use InclusionsExclusions with bestFor)
    - src/components/cruise/cruise-grid.tsx (can pass bestForLabels to ProductCard)
    - src/components/tour/tour-grid.tsx (can pass bestForLabels to ProductCard)
tech_stack:
  added: []
  patterns:
    - Sanity schema defineField with options.list for bestFor multi-select
    - BestForBadge as non-interactive display badge (jade-mist color)
    - InclusionsExclusions as server component — returns null when arrays empty
    - ProductCard bestForLabels as Record<string, string> to allow server-side translation
key_files:
  created:
    - src/components/shared/inclusions-exclusions.tsx
    - src/components/shared/best-for-badge.tsx
  modified:
    - src/sanity/schemas/cruise-translation.ts
    - src/sanity/schemas/tour-translation.ts
    - src/sanity/lib/queries.ts
    - src/sanity/types.ts
    - src/components/shared/product-card.tsx
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
decisions:
  - "ProductCard keeps server component pattern — bestForLabels prop (Record<string,string>) passes translated labels from parent page, avoiding useTranslations hook"
  - "InclusionsExclusions accepts includes/excludes props matching tour schema naming (not inclusions/exclusions from cruise schema) — callers map field names at the call site"
  - "bestFor field identical on both cruiseTranslation and tourTranslation schemas — 10 fixed options as Sanity list for Studio UI"
  - "New booking and listing namespaces added to all 5 locales for Plan 02 and Plan 04 forward planning"
metrics:
  duration: "5 minutes"
  completed: "2026-03-24"
  tasks_completed: 3
  files_changed: 11
---

# Phase 4 Plan 01: Inclusions/Exclusions + Best For Data Layer Summary

**One-liner:** Sanity schema fields (inclusions, exclusions, bestFor), GROQ query extensions, InclusionsExclusions + BestForBadge shared components, and i18n keys for all 10 bestFor labels across 5 locales.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Add Sanity schema fields + GROQ query extensions + regenerate types | `0779f0c` | cruise-translation.ts, tour-translation.ts, queries.ts, types.ts, types.generated.ts |
| 2 | Create InclusionsExclusions and BestForBadge shared components | `48fff55` | inclusions-exclusions.tsx, best-for-badge.tsx |
| 3 | Update ProductCard with bestFor badges + add i18n keys to all 5 locales | `f8e8671` | product-card.tsx, 5x messages/*.json |

## Decisions Made

- **ProductCard server component pattern:** `bestForLabels` prop (`Record<string, string>`) passes translated labels from the parent server page component. This avoids adding `useTranslations` hook to ProductCard (which would force it to become a client component). Callers build the map: `{ couples: t("common.bestFor_couples"), ... }`.

- **InclusionsExclusions prop naming:** Component uses `includes`/`excludes` to match the tour schema field naming (tours already use `includes`/`excludes`). Cruise detail pages will map `cruise.inclusions` → `includes` and `cruise.exclusions` → `excludes` at the call site.

- **bestFor as Sanity list:** Fixed 10 options defined in both translation schemas. Studio shows a checkbox UI. No free-text, which keeps badge labels predictable for i18n key mapping.

- **New namespaces added now:** `booking` and `listing` namespaces pre-populated in all 5 locales for Plan 02 (cruise detail wiring) and Plan 04 (filter sidebar) to use immediately without re-opening locale files.

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None. This plan establishes the data layer only. No UI pages were wired — inclusions/exclusions/bestFor data will be rendered in Plans 02 and 04.

## Verification

- `pnpm typegen` exits 0 (schema extracted and types generated successfully)
- `pnpm exec tsc --noEmit` exits 0
- cruise-translation.ts contains inclusions, exclusions, bestFor field definitions
- tour-translation.ts contains bestFor field definition
- queries.ts cruiseListTranslation includes bestFor
- queries.ts cruiseFullTranslation includes inclusions, exclusions, bestFor
- queries.ts tourTranslationFields includes bestFor
- queries.ts TOURS_LIST_FIELDS and TOURS_PAGINATED_FIELDS include bestFor
- types.ts SanityCruise has inclusions?, exclusions?, bestFor?
- types.ts SanityTour has bestFor?
- InclusionsExclusions and BestForBadge components created and exported
- ProductCard has bestFor? on ProductCardData + bestForLabels? on ProductCardProps
- All 5 locale files have 10 bestFor_ keys + booking + listing + cruiseDetail additions

## Self-Check: PASSED

All files exist and all commits verified:
- inclusions-exclusions.tsx: FOUND
- best-for-badge.tsx: FOUND
- SUMMARY.md: FOUND
- Task 1 commit 0779f0c: FOUND
- Task 2 commit 48fff55: FOUND
- Task 3 commit f8e8671: FOUND
