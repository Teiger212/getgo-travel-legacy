---
phase: quick
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - scripts/cleanup-markdown-artifacts.ts
  - scripts/cleanup-markdown-artifacts.test.ts
autonomous: true
requirements: [CLEANUP-EXTEND]

must_haves:
  truths:
    - "stripMarkdown removes markdown table rows (pipe-delimited lines)"
    - "stripMarkdown removes image markdown ![alt](url) entirely"
    - "stripMarkdown replaces <br> tags with spaces"
    - "stripMarkdown handles empty-URL links [text]() keeping anchor text"
    - "stripMarkdown handles empty-anchor links [](url) removing entirely"
    - "Image regex runs before link regex (order matters)"
    - "Script processes tourTranslation docs (description, highlights, includes, excludes, itinerary[].description)"
    - "Script still processes cruiseTranslation docs with all new patterns"
    - "Dry-run mode logs changes without writing to Sanity"
  artifacts:
    - path: "scripts/cleanup-markdown-artifacts.ts"
      provides: "Extended stripMarkdown + tour translation processing"
      exports: ["stripMarkdown"]
    - path: "scripts/cleanup-markdown-artifacts.test.ts"
      provides: "Unit tests for all new stripMarkdown patterns"
  key_links:
    - from: "scripts/cleanup-markdown-artifacts.ts"
      to: "Sanity API"
      via: "GROQ query for tourTranslation + cruiseTranslation"
      pattern: "tourTranslation.*language.*en"
---

<objective>
Extend the existing `cleanup-markdown-artifacts.ts` script to:
1. Add 4 missing regex patterns to `stripMarkdown()`: tables, images, `<br>`, empty links
2. Add tour translation processing (description, highlights, includes, excludes, itinerary[].description)
3. Re-run against cruise translations with the new patterns (39 docs still have table syntax)

Purpose: Complete the content cleanup pipeline for both cruise and tour translation data imported from scraped sources.
Output: Extended script + tests passing, ready for dry-run verification.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@scripts/cleanup-markdown-artifacts.ts
@scripts/cleanup-markdown-artifacts.test.ts
@.planning/quick/260404-soy-extend-content-cleanup-tour-translations/260404-soy-RESEARCH.md
</context>

<tasks>

<task type="auto" tdd="true">
  <name>Task 1: Add new stripMarkdown patterns + tests</name>
  <files>scripts/cleanup-markdown-artifacts.ts, scripts/cleanup-markdown-artifacts.test.ts</files>
  <read_first>
    @scripts/cleanup-markdown-artifacts.ts (current stripMarkdown implementation)
    @scripts/cleanup-markdown-artifacts.test.ts (current test suite)
  </read_first>
  <behavior>
    - Table rows: `"| Day | Dest |\n| --- | --- |\n| Day 1 | Hanoi |"` -> `""`
    - Table with surrounding text: `"Overview\n| Day | Dest |\n| --- | --- |\nEnd"` -> `"Overview\n\nEnd"` (table row removal leaves blank lines that collapse to double-newline)
    - Image markdown: `"![Image: placeholder](https://example.com/img.gif)"` -> `""`
    - Image with surrounding text: `"Visit Ha Long Bay![Image](url) for kayaking"` -> `"Visit Ha Long Bay for kayaking"`
    - `<br>` tag: `"From<br>US$180/pax"` -> `"From US$180/pax"`
    - Self-closing `<br/>`: `"Double<br/>Single"` -> `"Double Single"`
    - Empty-URL link (empty parens, no URL): `"[Include]()"` -> `"Include"` (this exercises the `\[([^\]]*)\]\(\s*\)` regex — NOT a real URL)
    - Empty-anchor link: `"[](https://example.com)"` -> `""`
    - Image-before-link ordering: `"![alt](img.gif) [link text](url)"` -> `"link text"`
    - Existing tests still pass (bold, links, headers, lists, code, blockquotes, idempotent)
  </behavior>
  <action>
    Update `stripMarkdown()` in `scripts/cleanup-markdown-artifacts.ts`. Insert only the NEW regexes at the specified positions — do NOT reorder or move existing patterns:

    Existing patterns stay in their current positions. Insert new patterns as follows:
    1. **NEW: Images** — `text.replace(/!\[([^\]]*)\]\([^)]+\)/g, "")` — insert BEFORE the existing link regex (MUST come before links)
    2. **NEW: Empty-URL links** — `cleaned.replace(/\[([^\]]*)\]\(\s*\)/g, "$1")` — insert AFTER existing link regex
    3. **NEW: Empty-anchor links** — `cleaned.replace(/\[\]\([^)]*\)/g, "")` — insert AFTER empty-URL links
    4. **NEW: Table rows** — `cleaned.replace(/^\|.*\|.*$/gm, "")` — insert after headers, before blockquotes
    5. **NEW: HTML `<br>` tags** — `cleaned.replace(/<br\s*\/?>/gi, " ")` — insert after blockquotes, before collapse blank lines

    Then add 9 new test cases to `cleanup-markdown-artifacts.test.ts` inside the existing `describe("stripMarkdown")` block:
    - "removes markdown table rows" (full table -> empty string)
    - "removes table leaving surrounding text intact" (expect `"Overview\n\nEnd"` with double-newline, NOT single)
    - "removes image markdown entirely"
    - "removes image markdown leaving surrounding text"
    - "replaces <br> with space"
    - "replaces self-closing <br/> with space"
    - "removes empty-URL links keeping anchor text" (input MUST be `[Include]()` with empty parens — NOT a real URL)
    - "removes empty anchor links entirely"
    - "removes image markdown before processing links" (ordering test)
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm exec vitest run scripts/cleanup-markdown-artifacts.test.ts</automated>
  </verify>
  <acceptance_criteria>
    - grep: `!\[` in cleanup-markdown-artifacts.ts (image regex present)
    - grep: `<br` in cleanup-markdown-artifacts.ts (br regex present)
    - grep: `^\|` in cleanup-markdown-artifacts.ts (table regex present)
    - grep: `\]\(\s*\)` in cleanup-markdown-artifacts.ts (empty-URL link regex present)
    - grep: `removes markdown table rows` in cleanup-markdown-artifacts.test.ts
    - grep: `removes image markdown entirely` in cleanup-markdown-artifacts.test.ts
    - grep: `replaces <br> with space` in cleanup-markdown-artifacts.test.ts
    - All 9 new tests + all existing tests pass
  </acceptance_criteria>
  <done>stripMarkdown handles tables, images, br tags, empty links. All tests green. Image regex precedes link regex.</done>
</task>

<task type="auto">
  <name>Task 2: Extend script to process tourTranslation documents</name>
  <files>scripts/cleanup-markdown-artifacts.ts</files>
  <read_first>
    @scripts/cleanup-markdown-artifacts.ts (after Task 1 changes)
    @.planning/quick/260404-soy-extend-content-cleanup-tour-translations/260404-soy-RESEARCH.md (GROQ query, interfaces, field list)
  </read_first>
  <action>
    Add tour translation processing to `scripts/cleanup-markdown-artifacts.ts`:

    1. Add interfaces after existing cruise interfaces:
    ```typescript
    interface TourItineraryDay {
      _key: string
      dayNumber?: number
      title?: string
      description?: string
      meals?: string
      accommodation?: string
    }

    interface TourTranslationDoc {
      _id: string
      tourName: string
      description?: string
      highlights?: string[]
      includes?: string[]
      excludes?: string[]
      itinerary?: TourItineraryDay[]
    }
    ```

    2. Add GROQ query constant `TOUR_QUERY`:
    ```groq
    *[_type == "tourTranslation" && language == "en" && !(_id in path("drafts.**"))] {
      _id,
      "tourName": tour->internalName,
      description,
      highlights,
      includes,
      excludes,
      itinerary[] {
        _key,
        dayNumber,
        title,
        description,
        meals,
        accommodation
      }
    }
    ```
    CRITICAL: Include ALL itinerary fields (_key, dayNumber, title, description, meals, accommodation) to avoid nulling fields on patch.

    3. Add `processTourTranslations()` function that follows the same pattern as the existing cruise processing in `main()`:
    - Clean `description` (string field)
    - Clean `highlights[]` (string array — same pattern as cruise highlights)
    - Clean `includes[]` (string array — same pattern)
    - Clean `excludes[]` (string array — same pattern)
    - Clean `itinerary[].description` (nested array — same pattern as cruise itinerary, spread ALL fields when rebuilding)
    - Log each field change with `{ _id, tourName, field, original, cleaned, changed }` — reuse `CleanupEntry` but generalize `cruiseName` to `docName`

    4. Rename `CleanupEntry.cruiseName` to `CleanupEntry.docName` (update all references in cruise processing too).

    5. Update `main()` to:
    - Run cruise translations first (existing logic, extracted to `processCruiseTranslations()`)
    - Then run tour translations via `processTourTranslations()`
    - Single transaction for both collections
    - Log file output includes both collections with clear section labels
    - Summary line: "Would patch X cruise + Y tour documents"

    6. Update log filename to `markdown-cleanup-log.json` (keep same name, contents now include both).
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm exec tsc --noEmit && pnpm exec vitest run scripts/cleanup-markdown-artifacts.test.ts</automated>
  </verify>
  <acceptance_criteria>
    - grep: `tourTranslation` in cleanup-markdown-artifacts.ts (tour query present)
    - grep: `TourTranslationDoc` in cleanup-markdown-artifacts.ts (interface defined)
    - grep: `TourItineraryDay` in cleanup-markdown-artifacts.ts (interface defined)
    - grep: `includes` in cleanup-markdown-artifacts.ts (includes field processed)
    - grep: `excludes` in cleanup-markdown-artifacts.ts (excludes field processed)
    - grep: `docName` in cleanup-markdown-artifacts.ts (renamed from cruiseName)
    - grep: `dayNumber` in cleanup-markdown-artifacts.ts (all itinerary fields preserved)
    - grep: `accommodation` in cleanup-markdown-artifacts.ts (all itinerary fields preserved)
    - TypeScript compiles without errors
    - All existing tests still pass
  </acceptance_criteria>
  <done>Script processes both cruiseTranslation and tourTranslation collections. Tour fields (description, highlights, includes, excludes, itinerary[].description) are cleaned. All itinerary fields preserved in patches. Type-checks clean.</done>
</task>

</tasks>

<verification>
1. `pnpm exec vitest run scripts/cleanup-markdown-artifacts.test.ts` — all tests pass
2. `pnpm exec tsc --noEmit` — no type errors
3. Grep checks: image regex before link regex in source order
4. Script can be invoked: `pnpm exec tsx scripts/cleanup-markdown-artifacts.ts` (dry-run, requires Sanity env vars)
</verification>

<success_criteria>
- stripMarkdown handles 4 new patterns (tables, images, br, empty links) with correct ordering
- 9 new unit tests pass alongside all existing tests
- Script processes both cruiseTranslation and tourTranslation English docs
- Tour fields cleaned: description, highlights[], includes[], excludes[], itinerary[].description
- Itinerary patches preserve all non-description fields (dayNumber, title, meals, accommodation)
- Dry-run mode works for both collections
</success_criteria>

<output>
After completion, create `.planning/quick/260404-soy-extend-content-cleanup-tour-translations/260404-soy-SUMMARY.md`
</output>
