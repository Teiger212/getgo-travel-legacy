---
phase: quick
plan: 260328-mab
subsystem: scripts
tags: [import-pipeline, transform, verify, schema-alignment]
dependency_graph:
  requires: [260328-lhh, 260328-lzz]
  provides: [transform-to-sanity aligned with current schemas]
  affects: [scripts/transform-to-sanity.ts, scripts/verify-import.ts]
tech_stack:
  added: []
  patterns: [schema-driven NDJSON output, regex duration parsing]
key_files:
  modified:
    - scripts/transform-to-sanity.ts
    - scripts/verify-import.ts
decisions:
  - "Local variables dayTitle/dayDescription kept as internal names reading from scraped input; only output keys changed to title/description"
  - "durationNights parsed via /(\d+)\s*Night/i regex — omitted if no match (no fallback)"
  - "sourceImageUrls removed entirely; allImageUrls collection block also removed; cabin images noted for manual Studio upload"
metrics:
  duration: "10 minutes"
  completed_date: "2026-03-28"
  tasks_completed: 2
  files_changed: 2
---

# Quick Task 260328-mab: Update Import Scripts for New Schema Fields

**One-liner:** Aligned transform and verify scripts with schema renames from 260328-lhh and 260328-lzz — cruise itinerary uses title/description, includes/excludes replaces inclusions/exclusions, durationNights added, sourceImageUrls removed.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Update transform-to-sanity.ts field names and add durationNights | 7b21b51 | scripts/transform-to-sanity.ts |
| 2 | Update verify-import.ts GROQ queries and run type check | 7b21b51 | scripts/verify-import.ts |

## Changes Made

### transform-to-sanity.ts

**Itinerary day output keys** (cruise translation docs):
- `dayTitle` → `title`
- `dayDescription` → `description`

**Inclusion/exclusion output keys** (cruise translation docs):
- `translationDoc.inclusions` → `translationDoc.includes` (source: `cruise.inclusions`)
- `translationDoc.exclusions` → `translationDoc.excludes` (source: `cruise.exclusions`)

**durationNights** (cruise parent docs):
- Added regex parse: `/(\d+)\s*Night/i` on `cruise.duration` string
- e.g. "2 Days / 1 Night" → `durationNights: 1`
- Omitted if pattern doesn't match

**sourceImageUrls** (both tour and cruise parent docs):
- Removed from tour parent doc output
- Removed from cruise parent doc output
- Removed allImageUrls collection block (was only used for sourceImageUrls)
- Cabin comment updated to note manual Studio upload

### verify-import.ts

- Removed `sourceImageUrls` content completeness checks for tours and cruises
- Removed `sourceImageUrls` from sampleTours GROQ query and TypeScript type
- Removed `sourceImageUrls` from sampleCruises GROQ query and TypeScript type
- Changed cruise itinerary sample query from `dayTitle` to `title`
- Added `durationNights` to sampleCruises query and output
- Removed `Images: N URLs` console.log lines

## Deviations from Plan

None — plan executed exactly as written.

## Verification

TypeScript errors from `pnpm exec tsc --noEmit` are all pre-existing in `scripts/scrape-sources.ts` (Zod v4 / Firecrawl `FormatOption` incompatibility, documented in STATE.md as known blocker). No errors in the two scripts modified.

Final grep confirms no stale Sanity output field names in modified scripts:
- `dayTitle`/`dayDescription` references are ScrapedCruise interface types (input format) and local variable names — not output keys
- `inclusions`/`exclusions` references are on the input object `cruise.inclusions` / `cruise.exclusions` — output uses `includes`/`excludes`
- No `sourceImageUrls` anywhere in modified scripts

## Self-Check: PASSED

- scripts/transform-to-sanity.ts: modified and committed at 7b21b51
- scripts/verify-import.ts: modified and committed at 7b21b51
- git log confirms: `7b21b51 feat(quick-260328-mab): update import scripts for new schema field names`
