---
phase: quick
plan: 260328-mab
type: execute
wave: 1
depends_on: []
files_modified:
  - scripts/transform-to-sanity.ts
  - scripts/verify-import.ts
autonomous: true
requirements: []
must_haves:
  truths:
    - "Transform script outputs cruise translation docs with `includes`/`excludes` (not `inclusions`/`exclusions`)"
    - "Transform script outputs cruise itinerary days with `title`/`description` (not `dayTitle`/`dayDescription`)"
    - "Transform script outputs cruise parent docs with `durationNights` numeric field"
    - "Transform script does NOT output `sourceImageUrls` on any parent doc"
    - "Verify script GROQ queries reference new field names"
  artifacts:
    - path: "scripts/transform-to-sanity.ts"
      provides: "Updated transform outputting new Sanity field names"
    - path: "scripts/verify-import.ts"
      provides: "Updated verification queries using new field names"
  key_links:
    - from: "scripts/transform-to-sanity.ts"
      to: "src/sanity/schemas/cruise-translation.ts"
      via: "field name alignment"
      pattern: "includes|excludes|title|description"
---

<objective>
Update import pipeline scripts to match renamed Sanity schema fields from quick tasks 260328-lhh and 260328-lzz.

Purpose: The Sanity schemas were updated but the scraping/transform/verify scripts still output old field names, meaning re-imports would create documents with wrong field names.
Output: Updated transform and verify scripts aligned with current schemas.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@scripts/transform-to-sanity.ts
@scripts/verify-import.ts
@src/sanity/schemas/cruise-translation.ts
@src/sanity/schemas/fields/inclusions.ts
@src/sanity/schemas/cruise.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Update transform-to-sanity.ts field names and add durationNights</name>
  <files>scripts/transform-to-sanity.ts</files>
  <action>
In `transformCruises()` function:

1. **Cruise translation itinerary day objects** (line ~498-504): Change output field names from `dayTitle` to `title` and `dayDescription` to `description`. The input parsing logic that reads from scraped data (`day.title` / `day.dayTitle`) stays the same — only the OUTPUT keys change.

2. **Cruise translation includes/excludes** (lines ~507-513): Change `translationDoc.inclusions` to `translationDoc.includes` and `translationDoc.exclusions` to `translationDoc.excludes`. The scraped data source properties (`cruise.inclusions`, `cruise.exclusions`) remain unchanged since those come from the scraper's intermediate format.

3. **Cruise parent durationNights** (around line ~447-459): After creating `parentDoc`, parse `durationNights` from the cruise's `duration` string. Pattern: "2 Days / 1 Night" -> extract the nights number. Use regex like `/(\d+)\s*Night/i`. If the duration string exists and matches, set `parentDoc.durationNights = parsedNights`. If no match, omit the field.

4. **Cruise translation highlights**: After setting description/duration/guests on `translationDoc`, check if `cruise.fullDescription` exists. If it does, attempt to extract highlights — look for bullet-point-like lines or short sentences. If `fullDescription` is not reliably parseable into highlights, skip this (highlights will be manually added in Sanity Studio). At minimum, do NOT add a hardcoded empty array.

5. **Remove sourceImageUrls from tour parent docs** (line ~326): Remove the `sourceImageUrls` property from the tour parent doc output.

6. **Remove sourceImageUrls from cruise parent docs** (line ~458): Remove the `sourceImageUrls` property from the cruise parent doc output. Note: the image URL collection logic (`allImageUrls`) can stay as a comment or be removed entirely — the URLs were only used for `sourceImageUrls`.
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && grep -n "dayTitle\|dayDescription\|inclusions\|exclusions\|sourceImageUrls" scripts/transform-to-sanity.ts | grep -v "ScrapedCruise\|cruise\.\(inclusions\|exclusions\)" | grep -v "^.*//.*" || echo "PASS: No old field names in output"</automated>
  </verify>
  <done>
- Transform outputs `includes`/`excludes` (not `inclusions`/`exclusions`) on cruise translation docs
- Transform outputs `title`/`description` (not `dayTitle`/`dayDescription`) on cruise itinerary days
- Transform outputs `durationNights` on cruise parent docs when parseable from duration string
- No `sourceImageUrls` on any parent doc output
- ScrapedCruise interface and input parsing unchanged (scraper format is separate from Sanity format)
  </done>
</task>

<task type="auto">
  <name>Task 2: Update verify-import.ts GROQ queries and run type check</name>
  <files>scripts/verify-import.ts</files>
  <action>
1. **Remove sourceImageUrls references**: Lines 86-88 query for `sourceImageUrls` on tours, lines 119-121 query for `sourceImageUrls` on cruises. Remove these checks entirely since the field no longer exists in schemas. Also remove `sourceImageUrls` from the sample tour query (line ~153) and sample cruise query (line ~195), and their console.log outputs.

2. **Fix cruise itinerary sample query** (line ~199): Change `"itinerary": itinerary[] { dayTitle }` to `"itinerary": itinerary[] { title }`. Update the TypeScript type annotation for `sampleCruises` to match (change `dayTitle: string` to `title: string`).

3. **Run type check**: After edits, run `pnpm exec tsc --noEmit` to verify both updated scripts compile. Also run `grep -rn "dayTitle\|dayDescription\|inclusions\|exclusions\|sourceImageUrls" scripts/` to confirm no stale references remain in output-producing code (references in ScrapedCruise interface and scraper scripts are fine — those are intermediate format).
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm exec tsc --noEmit 2>&1 | tail -20</automated>
  </verify>
  <done>
- verify-import.ts GROQ queries use `title` not `dayTitle` for cruise itinerary
- No `sourceImageUrls` references in verify-import.ts
- `pnpm exec tsc --noEmit` passes (or only has pre-existing errors unrelated to these scripts)
  </done>
</task>

</tasks>

<verification>
Run grep across all scripts to confirm no stale Sanity field names leak into output docs:
```bash
grep -n "dayTitle\|dayDescription\|inclusions\|exclusions\|sourceImageUrls" scripts/transform-to-sanity.ts scripts/verify-import.ts | grep -v "ScrapedCruise\|cruise\.\(inclusions\|exclusions\)\|//\|interface"
```
Should return empty (all old names only in scraper input types, not output).
</verification>

<success_criteria>
- Transform script produces NDJSON with correct Sanity field names (includes/excludes, title/description on itinerary days, durationNights)
- No sourceImageUrls in any output document
- Verify script queries use current schema field names
- TypeScript compilation passes
</success_criteria>

<output>
After completion, create `.planning/quick/260328-mab-update-import-scripts-for-new-schema-fie/260328-mab-SUMMARY.md`
</output>
