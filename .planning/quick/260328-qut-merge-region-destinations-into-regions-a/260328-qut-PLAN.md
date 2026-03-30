---
phase: quick
plan: 260328-qut
type: execute
wave: 1
depends_on: []
files_modified:
  - src/sanity/schemas/tour.ts
  - src/sanity/lib/queries.ts
  - src/sanity/types.ts
  - src/sanity/types.generated.ts
  - src/components/tour/tour-grid.tsx
  - src/components/shared/related-products.tsx
  - src/app/[locale]/(site)/tours/[slug]/page.tsx
  - src/app/[locale]/(site)/tours/actions.ts
  - scripts/migrate-tour-regions.ts
autonomous: true
requirements: []
must_haves:
  truths:
    - "Tour schema has a single `regions` array field (no `region` string, no `destinations`)"
    - "Tour grid filters correctly match tours with multiple regions"
    - "Tour detail page shows region labels instead of destination strings"
    - "Related tours query matches on any region in the array"
    - "Explore page region links still work via ?region= URL param"
  artifacts:
    - path: "src/sanity/schemas/tour.ts"
      provides: "regions array field with 11 options"
      contains: "type: \"array\""
    - path: "scripts/migrate-tour-regions.ts"
      provides: "Migration script for Sanity documents"
    - path: "src/sanity/lib/queries.ts"
      provides: "Updated GROQ queries using regions array"
      contains: "$region in regions"
  key_links:
    - from: "src/components/tour/tour-grid.tsx"
      to: "tour.regions"
      via: "client-side filter includes() check"
      pattern: "selRegion.*regions"
    - from: "src/sanity/lib/queries.ts"
      to: "tour.regions"
      via: "GROQ array membership"
      pattern: "\\$region in regions"
---

<objective>
Merge the redundant `region` (single string) and `destinations` (string array) fields on tours into a single `regions` array field. This eliminates data duplication and enables multi-region tours.

Purpose: Clean up the tour data model -- destinations was just city names at the same granularity as regions, making it redundant.
Output: Updated schema, queries, components, types, and a Sanity migration script.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/sanity/schemas/tour.ts
@src/sanity/lib/queries.ts
@src/sanity/types.ts
@src/components/tour/tour-grid.tsx
@src/components/shared/related-products.tsx
@src/app/[locale]/(site)/tours/[slug]/page.tsx
@src/app/[locale]/(site)/tours/actions.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Schema + queries + types migration</name>
  <files>
    src/sanity/schemas/tour.ts,
    src/sanity/lib/queries.ts,
    src/sanity/types.ts,
    src/sanity/types.generated.ts
  </files>
  <action>
**Schema (`src/sanity/schemas/tour.ts`):**
- Replace the `region` field (type: "string") with `regions` field (type: "array" of strings).
  Keep the same 11 options list. Use `defineArrayMember({ type: "string", options: { list: [...] } })`.
  Update description to "Tourism regions for filtering (supports multi-region tours)".
- Remove the `destinations` field entirely.

**GROQ queries (`src/sanity/lib/queries.ts`):**
- `TOURS_LIST_FIELDS`: replace `region` with `regions`, remove `destinations`
- `TOURS_QUERY` (defineQuery): replace `region` with `regions`, remove `destinations`
- `FEATURED_TOURS_QUERY`: replace `region` with `regions`, remove `destinations`
- `TOUR_BY_SLUG_QUERY`: replace `region` with `regions`, remove `destinations`
- `toursPaginatedByRegionQuery`: change filter from `region == $region` to `$region in regions`
- `TOURS_COUNT_BY_REGION_QUERY`: change filter from `region == $region` to `$region in regions`
- `RELATED_TOURS_QUERY`: change `region == $region` to `$region in regions` (keep the `$region == "" ||` prefix for empty-region fallback)

**Types (`src/sanity/types.ts`):**
- `BaseProductFields`: change `region?: string | null` to `regions?: string[] | null`
- `TourProduct`: remove `destinations?: string[] | null`

**Run typegen** after schema + query changes: `pnpm typegen`

Verify the generated types in `src/sanity/types.generated.ts` reflect `regions` as an array and `destinations` is gone.
  </action>
  <verify>
    <automated>pnpm typegen && pnpm exec tsc --noEmit</automated>
  </verify>
  <done>Schema has `regions` array, all GROQ queries use `regions` and `$region in regions`, types regenerated, TypeScript compiles clean.</done>
</task>

<task type="auto">
  <name>Task 2: Update components + server actions + migration script</name>
  <files>
    src/components/tour/tour-grid.tsx,
    src/components/shared/related-products.tsx,
    src/app/[locale]/(site)/tours/[slug]/page.tsx,
    src/app/[locale]/(site)/tours/actions.ts,
    scripts/migrate-tour-regions.ts
  </files>
  <action>
**Tour grid (`src/components/tour/tour-grid.tsx`):**
- `TourCardData`: change `region?: string` to `regions?: string[]`, remove `destinations: string[]`
- Filter logic in `useFilteredTours`: change `!t.region || !selRegion.includes(t.region)` to
  `!t.regions || !selRegion.some((r) => t.regions?.includes(r))` (match if ANY selected region overlaps tour regions)
- Location badge in `TourGridInner`: change `tour.region ? t(\`region_\${tour.region}\`) : undefined`
  to `tour.regions?.[0] ? t(\`region_\${tour.regions[0]}\`) : undefined` (show first/primary region)

**Related products (`src/components/shared/related-products.tsx`):**
- Change prop `region?: string` to `regions?: string[]`
- Pass `region: regions?.[0] ?? ""` to RELATED_TOURS_QUERY params (use first region for relatedness)

**Tour detail page (`src/app/[locale]/(site)/tours/[slug]/page.tsx`):**
- Hero info bar: replace the `tour.destinations` block (lines 170-175) with a `tour.regions` block.
  Show region labels using `getTranslations("tours")` and map: `tour.regions.map(r => t(\`region_\${r}\`)).join(", ")`.
  Keep the MapPin icon.
- Related products: change `region={tour.region ?? undefined}` to `regions={tour.regions ?? undefined}`

**Server actions (`src/app/[locale]/(site)/tours/actions.ts`):**
- In both `fetchTours` and `fetchAllTours` card mapping:
  - Remove `destinations: tour.destinations ?? []`
  - Change `region: tour.region ?? undefined` to `regions: tour.regions ?? undefined`

**Migration script (`scripts/migrate-tour-regions.ts`):**
Create a new script using the Sanity client to migrate existing tour documents:
- Import createClient from `@sanity/client` (NOT next-sanity)
- Read env from `.env.local` via dotenv or inline
- Query all tour docs: `*[_type == "tour"]{ _id, region, destinations }`
- For each doc:
  - Build `regions` array: if `region` exists, wrap in array `[region]`; if null/undefined, set empty array `[]`
  - Patch: `client.patch(doc._id).set({ regions }).unset(["region", "destinations"]).commit()`
- Handle both published (`tour-xxx`) and draft (`drafts.tour-xxx`) documents
- Add dry-run flag: `--dry-run` prints changes without committing
- Log each migration: `Migrated {_id}: region={region} -> regions=[{regions}]`
- Use `SANITY_API_TOKEN` env var (must have write access)
  </action>
  <verify>
    <automated>pnpm exec tsc --noEmit && pnpm build</automated>
  </verify>
  <done>
- Tour grid filters work with array regions (includes-based matching)
- Tour detail shows region labels instead of destination strings
- Related tours use first region for relatedness matching
- Migration script exists and is runnable with --dry-run
- Full build passes with no type errors
  </done>
</task>

</tasks>

<verification>
- `pnpm exec tsc --noEmit` — zero type errors
- `pnpm build` — production build succeeds
- `pnpm exec tsx scripts/migrate-tour-regions.ts --dry-run` — script runs without errors (dry run)
- Grep confirms no remaining references to `tour.region` (singular) or `tour.destinations` in src/
</verification>

<success_criteria>
- The `region` (string) and `destinations` (array) fields are fully replaced by `regions` (array) across schema, queries, types, and all components
- GROQ filters use `$region in regions` for array membership
- Client-side filters use array overlap logic
- Migration script handles both published and draft docs
- `pnpm build` passes clean
</success_criteria>

<output>
After completion, create `.planning/quick/260328-qut-merge-region-destinations-into-regions-a/260328-qut-SUMMARY.md`
</output>
