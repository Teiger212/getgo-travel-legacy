---
phase: 24-content-cleanup-markdown-artifacts
plan: "01"
subsystem: database
tags: [sanity, migration, content, regex, vitest]

requires: []
provides:
  - stripMarkdown function (exported, unit-tested) that strips bold/links/headers/lists/italic/code fences from plain text
  - One-time Sanity migration script that patched 67 English cruiseTranslation documents
  - Before/after log at scripts/output/markdown-cleanup-log.json (gitignored)
affects: [content-audits, sanity-migrations]

tech-stack:
  added: []
  patterns:
    - "Sanity migration script: dry-run by default (--confirm for live write)"
    - "Export pure functions from scripts for unit testing"
    - "vitest.config.ts include pattern extended to scripts/**/*.test.ts"

key-files:
  created:
    - scripts/cleanup-markdown-artifacts.ts
    - scripts/cleanup-markdown-artifacts.test.ts
  modified:
    - vitest.config.ts

key-decisions:
  - "List prefix stripping must run before italic stripping to avoid * at line start being consumed by italic regex"
  - "Code fence removal uses \\n?```[\\s\\S]*?```\\n? to avoid leaving blank lines"
  - "Inline ' - ' separator mid-sentence stripped as markdown artifact (matches real scrape patterns)"
  - "vitest.config.ts include extended to scripts/**/*.test.ts (Rule 3 fix — tests were unreachable)"

patterns-established:
  - "Export pure utility functions from migration scripts so they can be unit-tested with vitest"
  - "Sanity write scripts: dry-run default, --confirm for live, write log regardless of mode"

requirements-completed: []

duration: 15min
completed: 2026-04-04
---

# Phase 24 Plan 01: Content Cleanup — Markdown Artifacts Summary

**Regex-based Sanity migration stripped markdown artifacts from 67 English cruiseTranslation documents: bold markers, competitor links, list prefixes, and headers cleaned from description, highlights, itinerary, and cabinTypes fields.**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-04-04T13:12:40Z
- **Completed:** 2026-04-04T13:17:30Z
- **Tasks:** 4 (2 TDD + 2 migration run)
- **Files modified:** 3

## Accomplishments

- Wrote 16 unit tests for `stripMarkdown` covering all markdown artifact types and edge cases
- Implemented `cleanup-markdown-artifacts.ts` following established `apply-region-fixes.ts` pattern
- Dry-run detected 67 documents / 126 field changes — all changes verified visually
- Live migration committed to Sanity (Transaction: DgvVxT5yo9RmuR6IbUNKhd)
- Post-migration idempotency check confirmed: 0 documents need re-patching

## Task Commits

1. **Task 1: Unit tests for stripMarkdown (RED phase)** - `9f8b772` (test)
2. **Task 2: Implement cleanup-markdown-artifacts.ts (GREEN phase)** - `2638857` (feat)
3. **Task 3: Dry-run** - no commit (log gitignored; dry-run confirmed 67 docs)
4. **Task 4: Live migration** - no commit (Sanity write; idempotency verified)

## Files Created/Modified

- `scripts/cleanup-markdown-artifacts.ts` - Migration script with exported `stripMarkdown` function; dry-run by default, `--confirm` for live write
- `scripts/cleanup-markdown-artifacts.test.ts` - 16 unit tests covering bold, links, headers, lists, italic, code fences, mixed, clean text, empty string, idempotent
- `vitest.config.ts` - Extended `include` pattern to `scripts/**/*.test.ts` (Rule 3 deviation)

## Decisions Made

- List prefix stripping runs before italic stripping — `* item` at line start must be treated as a list, not italic markers
- Code fence regex uses `\n?...\n?` to consume surrounding newlines, preventing blank line artifacts
- Inline ` - ` (space-dash-space) stripped mid-sentence — matches real scrape artifact pattern where `" - "` was used as separator inside descriptions
- `vitest.config.ts` `include` extended to `scripts/**/*.test.ts` — required for plan's test file location to be reachable

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Extended vitest.config.ts include pattern**
- **Found during:** Task 1 (RED phase test setup)
- **Issue:** vitest config only included `src/**/*.test.ts` — `scripts/cleanup-markdown-artifacts.test.ts` was unreachable, returning exit code 1 with "No test files found"
- **Fix:** Added `scripts/**/*.test.ts` to `include` array in vitest.config.ts
- **Files modified:** `vitest.config.ts`
- **Verification:** `pnpm exec vitest run scripts/cleanup-markdown-artifacts.test.ts` now finds and runs all 16 tests
- **Committed in:** `9f8b772` (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Required for test execution. No scope creep.

## Issues Encountered

- Regex ordering bug: italic regex `\*([^*]+)\*` consumed `* item` list prefixes across multiple lines when applied before list regex. Fixed by running list prefix stripping before italic stripping.
- Code fence removal left blank lines when fence occupied a whole line. Fixed by including surrounding newline characters in the fence regex match.

## Known Stubs

None — migration ran against live Sanity data. All 67 affected documents patched.

## Next Phase Readiness

- All English cruise translation plain text fields are now clean of markdown artifacts
- `stripMarkdown` function available in `scripts/cleanup-markdown-artifacts.ts` for reuse in future content migrations
- vitest config now covers `scripts/` directory for any future script unit tests

---
*Phase: 24-content-cleanup-markdown-artifacts*
*Completed: 2026-04-04*
