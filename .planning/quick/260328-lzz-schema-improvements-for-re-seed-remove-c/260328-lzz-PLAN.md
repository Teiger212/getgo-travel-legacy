---
phase: quick
plan: 260328-lzz
type: execute
wave: 1
depends_on: []
files_modified:
  - src/sanity/schemas/cruise.ts
  - src/sanity/schemas/tour.ts
  - src/sanity/schemas/cruise-translation.ts
  - src/sanity/schemas/tour-translation.ts
  - src/sanity/schemas/fields/seo.ts
  - src/sanity/schemas/fields/inclusions.ts
  - src/sanity/schemas/fields/media.ts
  - src/sanity/lib/queries.ts
  - src/hooks/use-filtered-cruises.ts
  - src/lib/sanity-mappers.ts
  - src/app/[locale]/(site)/tours/[slug]/page.tsx
  - src/components/cruise/cruise-filters.ts
autonomous: true
requirements: []

must_haves:
  truths:
    - "Schemas have durationNights on cruise, highlights on cruiseTranslation, fullDescription on tourTranslation"
    - "sourceImageUrls removed from both cruise and tour schemas"
    - "SEO, inclusions, and media fields extracted into shared field modules"
    - "GROQ queries have no coalesce backward-compat wrappers"
    - "GROQ queries use shared translation field constants where possible"
    - "Cruise filtering uses numeric durationNights instead of string matching"
    - "TypeScript compiles cleanly after all changes"
  artifacts:
    - path: "src/sanity/schemas/fields/seo.ts"
      provides: "Shared SEO object fields"
    - path: "src/sanity/schemas/fields/inclusions.ts"
      provides: "Shared includes/excludes field pair"
    - path: "src/sanity/schemas/fields/media.ts"
      provides: "Shared mainImage + gallery fields"
  key_links:
    - from: "src/sanity/schemas/cruise-translation.ts"
      to: "src/sanity/schemas/fields/seo.ts"
      via: "import seoFields"
      pattern: "import.*seoFields.*from.*fields/seo"
    - from: "src/sanity/lib/queries.ts"
      to: "src/hooks/use-filtered-cruises.ts"
      via: "durationNights field in query results consumed by filter hook"
      pattern: "durationNights"
---

<objective>
Schema improvements for re-seed: extract shared fields, add new fields (durationNights, highlights for cruises, fullDescription for tours), remove deprecated fields and coalesce wrappers, update GROQ queries and consuming components.

Purpose: Clean up schema before re-seeding all content. No backward compatibility needed -- all data will be re-imported with new field names.
Output: Updated schemas, queries, and components ready for fresh data seed.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/sanity/schemas/cruise.ts
@src/sanity/schemas/tour.ts
@src/sanity/schemas/cruise-translation.ts
@src/sanity/schemas/tour-translation.ts
@src/sanity/schemas/fields/best-for.ts
@src/sanity/schemas/fields/language.ts
@src/sanity/lib/queries.ts
@src/hooks/use-filtered-cruises.ts
@src/lib/sanity-mappers.ts

<interfaces>
<!-- Existing shared field pattern (language.ts): -->
```typescript
// Export a defineField() result for direct spread into schema fields arrays
export const languageField = defineField({ name: "language", ... })
```

<!-- Existing shared options pattern (best-for.ts): -->
```typescript
// Export a plain array for use in defineField options.list
export const BEST_FOR_OPTIONS = [{ title: "...", value: "..." }, ...]
```

<!-- ProductCardData interface (from product-card.tsx): -->
```typescript
export interface ProductCardData {
  name: string; slug: string; imageUrl: string; lqip?: string;
  duration: string; price: number; rating?: number; reviewCount?: number;
  description: string; badge?: string; bestFor?: string[];
  highlights?: string[]; locationLabel?: string;
}
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Schema field changes + shared field extraction</name>
  <files>
    src/sanity/schemas/fields/seo.ts,
    src/sanity/schemas/fields/inclusions.ts,
    src/sanity/schemas/fields/media.ts,
    src/sanity/schemas/cruise.ts,
    src/sanity/schemas/tour.ts,
    src/sanity/schemas/cruise-translation.ts,
    src/sanity/schemas/tour-translation.ts
  </files>
  <action>
    **Create 3 shared field modules in `src/sanity/schemas/fields/`:**

    1. `seo.ts` -- Export `seoFields` as a `defineField()` result for an SEO object with `metaTitle` (string) and `metaDescription` (text). Pattern: single defineField with type "object" and group "seo", matching the existing inline SEO objects in both translation schemas.

    2. `inclusions.ts` -- Export `inclusionFields` as an array of two `defineField()` results: `includes` (array of strings, title "What's Included", group "content") and `excludes` (array of strings, title "What's Not Included", group "content"). These are identical in both translation schemas.

    3. `media.ts` -- Export `mediaFields` as an array of two `defineField()` results: `mainImage` (image with hotspot + alt field, group "media") and `gallery` (array of images with hotspot + alt, group "media"). These are identical in both parent schemas.

    **Modify `cruise.ts`:**
    - Add `durationNights` field (type: number, group: "details", title: "Duration (Nights)", description: "Numeric value for filtering/sorting") after `cabinCount`
    - Remove `sourceImageUrls` field entirely
    - Replace inline `mainImage` and `gallery` fields with spread of imported `mediaFields` array

    **Modify `tour.ts`:**
    - Remove `sourceImageUrls` field entirely
    - Replace inline `mainImage` and `gallery` fields with spread of imported `mediaFields` array

    **Modify `cruise-translation.ts`:**
    - Add `highlights` field (array of strings, title "Cruise Highlights", group "content") after `guests`
    - Replace inline `includes` and `excludes` fields with spread of imported `inclusionFields`
    - Replace inline `seo` object with imported `seoFields`

    **Modify `tour-translation.ts`:**
    - Add `fullDescription` field (type: "blockContent", title: "Full Description", group "content") after `description`
    - Replace inline `includes` and `excludes` fields with spread of imported `inclusionFields`
    - Replace inline `seo` object with imported `seoFields`

    Run `pnpm typegen` after all schema changes.
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm typegen</automated>
  </verify>
  <done>
    - 3 new shared field files exist in src/sanity/schemas/fields/
    - cruise.ts has durationNights, no sourceImageUrls, uses mediaFields
    - tour.ts has no sourceImageUrls, uses mediaFields
    - cruise-translation.ts has highlights, uses inclusionFields and seoFields
    - tour-translation.ts has fullDescription, uses inclusionFields and seoFields
    - typegen succeeds
  </done>
</task>

<task type="auto">
  <name>Task 2: GROQ query cleanup and fragment extraction</name>
  <files>src/sanity/lib/queries.ts</files>
  <action>
    In `src/sanity/lib/queries.ts`:

    **Remove coalesce backward-compat wrappers in CRUISE_BY_SLUG_QUERY:**
    - `"title": coalesce(title, dayTitle)` -> `title`
    - `"description": coalesce(description, dayDescription)` -> `description`
    - `"includes": coalesce(includes, inclusions)` -> `includes`
    - `"excludes": coalesce(excludes, exclusions)` -> `excludes`
    (These old field names no longer exist after re-seed, so coalesce is unnecessary.)

    **Extract shared cruise translation field constants:**
    - Create `const CRUISE_LIST_TRANSLATION_FIELDS = "name, description, duration, badge, guests, highlights, bestFor"` (adding `highlights` which is new)
    - This constant is for documentation/reference only -- defineQuery() requires literal strings for TypeGen, so the actual query strings must remain inlined. Add a comment: `// Keep in sync with CRUISE_LIST_TRANSLATION_FIELDS`

    **Add new fields to projections:**
    - Add `highlights` to cruise list/featured/related translation projections (CRUISES_QUERY, FEATURED_CRUISES_QUERY, RELATED_CRUISES_QUERY, and the cruise-detail query)
    - Add `fullDescription` to TOUR_BY_SLUG_QUERY detail translation projection
    - Add `durationNights` to all cruise parent field projections (CRUISES_QUERY, FEATURED_CRUISES_QUERY, CRUISE_BY_SLUG_QUERY, RELATED_CRUISES_QUERY)

    Run `pnpm typegen` after query changes.
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm typegen</automated>
  </verify>
  <done>
    - No coalesce(title, dayTitle), coalesce(description, dayDescription), coalesce(includes, inclusions), or coalesce(excludes, exclusions) remain in queries.ts
    - highlights appears in all cruise list/featured/related translation projections
    - fullDescription appears in TOUR_BY_SLUG_QUERY
    - durationNights appears in all cruise parent projections
    - typegen succeeds
  </done>
</task>

<task type="auto">
  <name>Task 3: Component updates + type verification</name>
  <files>
    src/hooks/use-filtered-cruises.ts,
    src/lib/sanity-mappers.ts,
    src/app/[locale]/(site)/tours/[slug]/page.tsx
  </files>
  <action>
    **Update `src/hooks/use-filtered-cruises.ts`:**
    - Add `durationNights?: number` to the generic constraint type (alongside existing `duration: string`)
    - Replace `matchDuration` function: instead of string-matching on `duration` text, match on numeric `durationNights`:
      - `"day"` filter: `durationNights === 0` or undefined/null (day trips have no nights)
      - `"overnight"` filter: `durationNights === 1`
      - `"multi"` filter: `durationNights != null && durationNights >= 2`
    - Update `matchDuration` signature to accept `(selected: string[], durationNights?: number)`
    - Update the filter call in useMemo to pass `c.durationNights` instead of `c.duration`

    **Update `src/lib/sanity-mappers.ts`:**
    - In `mapCruiseToCard`: add `highlights: cruise.highlights ?? undefined` to the returned object

    **Update `src/app/[locale]/(site)/tours/[slug]/page.tsx`:**
    - Check if the tour detail page already renders fullDescription. If not, add a section that renders `tour.fullDescription` using `<PortableText>` from `@portabletext/react` (the project already uses this component -- see `src/components/portable-text.tsx`). Render it after the short description, only if `tour.fullDescription` is present (conditional render). Import PortableText from the existing project component.

    Run final verification:
    ```
    pnpm typegen
    pnpm exec tsc --noEmit
    ```
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm typegen && pnpm exec tsc --noEmit</automated>
  </verify>
  <done>
    - matchDuration uses numeric durationNights, not string matching
    - mapCruiseToCard includes highlights
    - Tour detail page renders fullDescription via PortableText when present
    - TypeScript compiles cleanly
    - typegen produces no errors
  </done>
</task>

</tasks>

<verification>
- `pnpm typegen` succeeds (schema + query types generated)
- `pnpm exec tsc --noEmit` passes (no type errors)
- No references to `sourceImageUrls` in schema files
- No coalesce backward-compat wrappers in queries.ts (search for `coalesce(includes, inclusions)`, `coalesce(title, dayTitle)`, `coalesce(description, dayDescription)`)
- Shared field files exist: seo.ts, inclusions.ts, media.ts in src/sanity/schemas/fields/
</verification>

<success_criteria>
All schema improvements applied, GROQ queries cleaned up, components updated to use new fields, TypeScript compiles cleanly, ready for content re-seed.
</success_criteria>

<output>
After completion, create `.planning/quick/260328-lzz-schema-improvements-for-re-seed-remove-c/260328-lzz-SUMMARY.md`
</output>
