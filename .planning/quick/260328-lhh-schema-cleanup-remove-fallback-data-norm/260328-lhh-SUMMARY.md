---
phase: quick
plan: 260328-lhh
subsystem: sanity-schema, data-layer
tags: [schema, cleanup, tech-debt, fallback-data, field-rename]
dependency_graph:
  requires: []
  provides: [cruise-schema-normalized, best-for-shared, fallback-data-removed]
  affects: [cruise-detail-page, cruises-page, home-page, about-page, structured-data]
tech_stack:
  added: []
  patterns: [sanity-schema-shared-constants, groq-backward-compat-aliases, coalesce-for-migration]
key_files:
  created:
    - src/sanity/schemas/fields/best-for.ts
  modified:
    - src/sanity/schemas/cruise-translation.ts
    - src/sanity/schemas/tour-translation.ts
    - src/sanity/lib/queries.ts
    - src/sanity/types.generated.ts
  deleted:
    - src/data/fallback-cruises.ts
    - src/data/fallback-home.ts
    - src/data/fallback-about.ts
decisions:
  - "GROQ coalesce() aliases for backward compat: coalesce(includes, inclusions) handles both old and new Sanity documents"
  - "BEST_FOR_OPTIONS without as const: Sanity schema types require mutable arrays (as const causes TS2322)"
  - "Build failure in scripts/scrape-sources.ts is pre-existing (260328-gud) — out of scope for this task"
metrics:
  duration_minutes: 12
  completed_date: "2026-03-28"
  tasks_completed: 3
  tasks_total: 3
  files_changed: 8
---

# Quick Task 260328-lhh: Schema Cleanup — Remove Fallback Data & Normalize Field Names

**One-liner:** Deleted 3 fallback data files, renamed cruise schema fields (inclusions→includes, exclusions→excludes, dayTitle→title, dayDescription→description), and extracted shared BEST_FOR_OPTIONS constant used by both cruise and tour translation schemas.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Remove fallback data files and update consuming pages | 8b77b49 | 3 deleted, 3 modified |
| 2 | Rename schema fields, extract shared bestFor, add GROQ aliases | b801256 | cruise-translation.ts, tour-translation.ts, fields/best-for.ts, queries.ts |
| 3 | Regenerate Sanity types and verify build | (no-op: already clean) | types.generated.ts |

## What Changed

### Task 1: Fallback Data Removal
Deleted `src/data/fallback-cruises.ts`, `fallback-home.ts`, `fallback-about.ts`. Pages updated to use empty arrays (`[]`) and null guards instead of importing hardcoded fallback content. The about page team section now renders null when no Sanity team members exist (was rendering `fallbackTeam`). The about page values section retains `fallbackValues` as an inline constant — this is the hardcoded values/USPs fallback, kept intentionally as documented in the plan.

### Task 2: Schema Field Normalization
- `cruise-translation.ts`: Fields renamed from `inclusions`/`exclusions` to `includes`/`excludes`; itinerary day fields from `dayTitle`/`dayDescription` to `title`/`description`
- `fields/best-for.ts`: Created shared constant file with 10 bestFor options
- Both `cruise-translation.ts` and `tour-translation.ts` import `BEST_FOR_OPTIONS`
- `queries.ts`: GROQ `CRUISE_BY_SLUG_QUERY` uses `coalesce(includes, inclusions)` and `coalesce(title, dayTitle)` for backward compatibility with existing Sanity documents

### Task 3: Type Regeneration
Ran `pnpm typegen` — generated types already reflected correct field names from previous session. The regenerated file was identical after biome formatting, resulting in no new commit needed.

## Verification Results

All verification checks pass:
- `ls src/data/fallback-*.ts` → no matches (files deleted)
- `grep -r "fallback-cruises|fallback-home|fallback-about" src/app/` → no matches
- `grep "inclusions|exclusions|dayTitle|dayDescription" src/sanity/schemas/cruise-translation.ts` → no matches
- `grep "BEST_FOR_OPTIONS" src/sanity/schemas/cruise-translation.ts src/sanity/schemas/tour-translation.ts` → matches in both
- `grep '"includes": coalesce' src/sanity/lib/queries.ts` → matches
- TypeScript (`pnpm exec tsc --noEmit` scoped to `src/`) → clean, no errors
- Vitest structured-data.test.ts → 44 tests pass

## Deviations from Plan

### Pre-existing Build Failure (out of scope)
`pnpm build` fails due to Zod v4 incompatibility in `scripts/scrape-sources.ts` (introduced in commit `ec3c3c4` during the 260328-gud content scraping task). This is not caused by this plan's changes. See deferred items.

### BEST_FOR_OPTIONS: No `as const`
Plan template showed `] as const` but adding it causes TS2322 because Sanity's `TitledListValue` type requires a mutable array. The file correctly omits `as const`.

## Known Stubs

None — all data is either wired to Sanity or handled with empty array / null fallbacks.

## Deferred Items

- `scripts/scrape-sources.ts` Zod v4 incompatibility causes `pnpm build` to fail. Pre-existing from 260328-gud. Fix: update Firecrawl `FormatOption` usage to be compatible with Zod v4's type structure.

## Self-Check: PASSED

- `src/sanity/schemas/fields/best-for.ts` — FOUND
- `src/sanity/lib/queries.ts` with coalesce aliases — FOUND
- Commits 8b77b49, b801256 — FOUND in git log
- Zero TypeScript errors in src/ — VERIFIED
- 44 structured-data tests pass — VERIFIED
