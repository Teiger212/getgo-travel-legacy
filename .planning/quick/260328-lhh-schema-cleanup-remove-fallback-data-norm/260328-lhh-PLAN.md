---
phase: quick
plan: 260328-lhh
type: execute
wave: 1
depends_on: []
files_modified:
  # Task 1 — fallback removal
  - src/data/fallback-cruises.ts  # DELETE
  - src/data/fallback-home.ts     # DELETE
  - src/data/fallback-about.ts    # DELETE
  - src/app/[locale]/(site)/page.tsx
  - src/app/[locale]/(site)/cruises/page.tsx
  - src/app/[locale]/(site)/about/page.tsx
  # Task 2 — schema field renames + shared bestFor + GROQ aliases
  - src/sanity/schemas/cruise-translation.ts
  - src/sanity/schemas/tour-translation.ts
  - src/sanity/schemas/fields/best-for.ts  # NEW
  - src/sanity/lib/queries.ts
  - src/app/[locale]/(site)/cruises/[slug]/page.tsx
  - src/lib/structured-data.ts
  - src/lib/__tests__/structured-data.test.ts
  # Task 3 — regenerate types + build verify
  - src/sanity/types.generated.ts
autonomous: true
must_haves:
  truths:
    - "Sanity returns empty data gracefully — pages render with empty arrays, no fallback file imports"
    - "Cruise detail page renders itinerary using title/description field names"
    - "Cruise detail page renders inclusions/exclusions using includes/excludes field names"
    - "Existing Sanity documents with old field names still work via GROQ aliases"
    - "bestFor options defined in one shared file, imported by both translation schemas"
  artifacts:
    - path: "src/sanity/schemas/fields/best-for.ts"
      provides: "Shared bestFor field options"
    - path: "src/sanity/lib/queries.ts"
      provides: "GROQ aliases mapping old field names to new names"
  key_links:
    - from: "src/sanity/lib/queries.ts"
      to: "src/sanity/schemas/cruise-translation.ts"
      via: "GROQ aliases: inclusions->includes, exclusions->excludes, dayTitle->title, dayDescription->description"
---

<objective>
Schema cleanup: remove product fallback data files, normalize cruise translation field names (inclusions->includes, exclusions->excludes, dayTitle->title, dayDescription->description), and extract shared bestFor constant.

Purpose: Reduce tech debt — fallback data masks missing CMS content, inconsistent field names between cruise/tour schemas cause confusion, and the bestFor list is duplicated.
Output: Cleaner schema, consistent field naming, no dead fallback files.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/sanity/schemas/cruise-translation.ts
@src/sanity/schemas/tour-translation.ts
@src/sanity/lib/queries.ts
@src/app/[locale]/(site)/page.tsx
@src/app/[locale]/(site)/cruises/page.tsx
@src/app/[locale]/(site)/about/page.tsx
@src/app/[locale]/(site)/cruises/[slug]/page.tsx
@src/lib/structured-data.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Remove fallback data files and update consuming pages</name>
  <files>
    src/data/fallback-cruises.ts
    src/data/fallback-home.ts
    src/data/fallback-about.ts
    src/app/[locale]/(site)/page.tsx
    src/app/[locale]/(site)/cruises/page.tsx
    src/app/[locale]/(site)/about/page.tsx
  </files>
  <action>
1. Delete the three fallback data files:
   - `src/data/fallback-cruises.ts`
   - `src/data/fallback-home.ts`
   - `src/data/fallback-about.ts`

2. In `src/app/[locale]/(site)/cruises/page.tsx`:
   - Remove `import { fallbackCruises } from "@/data/fallback-cruises"`
   - Change line 44 from `const cruises = (sanityCruises ?? []).length > 0 ? sanityCruises! : fallbackCruises` to `const cruises = sanityCruises ?? []`

3. In `src/app/[locale]/(site)/page.tsx`:
   - Remove the entire import block for `fallbackFeaturedCruises, fallbackStats, fallbackTestimonials, fallbackUsps` from `@/data/fallback-home`
   - Change line 108: `const featuredCruises = sanityFeaturedCruises ?? []`
   - Change line 110: `const testimonials = sanityTestimonials ?? []`
   - Change line 111: `const usps = siteSettings?.usps ?? []`
   - Change line 112: `const stats = siteSettings?.stats ?? []`

4. In `src/app/[locale]/(site)/about/page.tsx`:
   - Remove `import { fallbackAboutStats, fallbackTeam } from "@/data/fallback-about"`
   - Change line 112-113: `const team = sanityTeam ?? null` (keep null — template already handles null with fallback rendering)
   - Change line 113: `const stats = settings?.stats ?? []`
   - On line 283, replace `fallbackTeam.map(...)` block with a simple placeholder: render an empty state or keep the existing null-guard (the `team ? ... : fallbackTeam.map(...)` ternary). Since we're removing fallbackTeam, change the else branch to render nothing (null) or a minimal "Team coming soon" message.
   - Look at the full ternary around line 282-283: if `team` is truthy, render team cards. If falsy, currently renders fallbackTeam. Change the falsy branch to render `null`.

IMPORTANT: Do NOT remove any inline fallback data in footer.tsx or contact components — those are not from these files.
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm exec tsc --noEmit 2>&1 | head -30</automated>
  </verify>
  <done>Three fallback files deleted, all imports removed, pages use empty arrays/null for missing Sanity data, TypeScript compiles clean</done>
</task>

<task type="auto">
  <name>Task 2: Rename schema fields, extract shared bestFor, add GROQ aliases</name>
  <files>
    src/sanity/schemas/cruise-translation.ts
    src/sanity/schemas/tour-translation.ts
    src/sanity/schemas/fields/best-for.ts
    src/sanity/lib/queries.ts
    src/app/[locale]/(site)/cruises/[slug]/page.tsx
    src/lib/structured-data.ts
    src/lib/__tests__/structured-data.test.ts
  </files>
  <action>
**A. Extract shared bestFor constant:**

Create `src/sanity/schemas/fields/best-for.ts`:
```ts
export const BEST_FOR_OPTIONS = [
  { title: "Couples", value: "couples" },
  { title: "Families", value: "families" },
  { title: "Solo Travelers", value: "solo" },
  { title: "Groups", value: "groups" },
  { title: "Adventure", value: "adventure" },
  { title: "Luxury", value: "luxury" },
  { title: "Honeymoon", value: "honeymoon" },
  { title: "Photography", value: "photography" },
  { title: "Culture", value: "culture" },
  { title: "Budget", value: "budget" },
] as const
```

Import and use in both `cruise-translation.ts` and `tour-translation.ts` — replace inline `options.list` arrays with `BEST_FOR_OPTIONS`.

**B. Rename fields in cruise-translation.ts schema:**

- `inclusions` -> `includes` (line 125, keep `title: "What's Included"`)
- `exclusions` -> `excludes` (line 132, keep `title: "What's Not Included"`)
- In itinerary day object: `dayTitle` -> `title` (line 74), `dayDescription` -> `description` (line 79)
- Update the itinerary day preview: `select: { title: "dayTitle" }` -> `select: { title: "title" }`

**C. Update GROQ queries with aliases for backward compat:**

CRITICAL: Existing Sanity documents store data with OLD field names. GROQ queries MUST alias old names so existing data keeps working.

In `src/sanity/lib/queries.ts`, update `CRUISE_BY_SLUG_QUERY` (lines 58-66):
- Change the translation field projections from:
  `inclusions, exclusions, bestFor,`
  to:
  `"includes": inclusions, "excludes": exclusions, bestFor,`
- In the itinerary projection, add aliases for day fields. The current query fetches `itinerary` without projection — add:
  `itinerary[]{ "title": dayTitle, "description": dayDescription, activities },`

For the LIST queries (CRUISES_QUERY, FEATURED_CRUISES_QUERY, RELATED_CRUISES_QUERY) — these don't fetch inclusions/exclusions/itinerary, so no changes needed there.

For the `translationJoin` function and `TOUR_LIST_TRANSLATION_FIELDS` — tours already use `includes`/`excludes` natively, no aliasing needed.

**D. Update cruise detail page component:**

In `src/app/[locale]/(site)/cruises/[slug]/page.tsx`:
- Line 281: `day.dayTitle` -> `day.title`
- Lines 302-307: `cruise.inclusions` -> `cruise.includes`, `cruise.exclusions` -> `cruise.excludes`

**E. Update structured data:**

In `src/lib/structured-data.ts` (line 104):
- Change `day.dayTitle` -> `day.title` in the cruise itinerary mapping (the tour path already uses `day.title`)
- This means both cruise and tour now use the same field name — consider simplifying the conditional to a single path if the types allow.

In `src/lib/__tests__/structured-data.test.ts` (line 20):
- Change `{ dayTitle: "Day 1: Arrival" }, { dayTitle: "Day 2: Kayaking" }` to `{ title: "Day 1: Arrival" }, { title: "Day 2: Kayaking" }`
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm exec tsc --noEmit 2>&1 | head -30 && pnpm exec vitest run src/lib/__tests__/structured-data.test.ts 2>&1 | tail -15</automated>
  </verify>
  <done>Schema fields renamed (includes/excludes, title/description), bestFor extracted to shared file, GROQ queries alias old field names for backward compat, components use new names, structured data test passes</done>
</task>

<task type="auto">
  <name>Task 3: Regenerate Sanity types and verify build</name>
  <files>
    src/sanity/types.generated.ts
  </files>
  <action>
1. Run `pnpm typegen` to regenerate `src/sanity/types.generated.ts` from updated schemas and GROQ queries.
   - The generated types should now reflect: `includes` instead of `inclusions`, `excludes` instead of `exclusions`, `title` instead of `dayTitle`, `description` instead of `dayDescription` in the cruise translation schema types.
   - The GROQ query result types should show the aliased field names (`includes`, `excludes`, `title`, `description`) since aliases determine output shape.

2. After typegen, check for any new type errors caused by the regenerated types:
   - Run `pnpm exec tsc --noEmit` — fix any mismatches between generated types and component usage.
   - The hand-written `src/sanity/types.ts` likely has `SanityCruise` with `inclusions?` and `exclusions?` — if so, update those to `includes?` and `excludes?`. Also check for `dayTitle`/`dayDescription` in the itinerary type and rename to `title`/`description`.

3. Run `pnpm build` to verify full production build passes (static generation, type checking, page rendering).
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm typegen 2>&1 | tail -5 && pnpm exec tsc --noEmit 2>&1 | head -20 && pnpm build 2>&1 | tail -20</automated>
  </verify>
  <done>Types regenerated, TypeScript compiles clean, production build passes with no errors</done>
</task>

</tasks>

<verification>
- `ls src/data/fallback-*.ts` returns nothing (files deleted)
- `grep -r "fallback-cruises\|fallback-home\|fallback-about" src/app/` returns no matches
- `grep "inclusions\|exclusions\|dayTitle\|dayDescription" src/sanity/schemas/cruise-translation.ts` returns no matches
- `grep "BEST_FOR_OPTIONS" src/sanity/schemas/cruise-translation.ts src/sanity/schemas/tour-translation.ts` matches in both
- `grep '"includes": inclusions' src/sanity/lib/queries.ts` matches (GROQ alias)
- `pnpm build` succeeds
</verification>

<success_criteria>
- Three fallback data files deleted, all consuming pages handle empty Sanity data gracefully
- Cruise schema fields normalized: includes/excludes (not inclusions/exclusions), title/description (not dayTitle/dayDescription)
- GROQ queries alias old field names to new names for backward compatibility with existing Sanity documents
- bestFor options extracted to shared file and imported by both cruise and tour translation schemas
- Full production build passes
</success_criteria>

<output>
After completion, create `.planning/quick/260328-lhh-schema-cleanup-remove-fallback-data-norm/260328-lhh-SUMMARY.md`
</output>
