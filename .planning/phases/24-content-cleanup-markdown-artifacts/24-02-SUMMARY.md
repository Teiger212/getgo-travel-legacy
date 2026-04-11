---
phase: 24-content-cleanup-markdown-artifacts
plan: "02"
subsystem: scripts
tags: [vitest, regex, content-cleanup, bug-fix]

requires:
  - 24-01 (scripts/cleanup-markdown-artifacts.ts with stripMarkdown)
provides:
  - stripMarkdown function without italic/dash corruption — prose-safe
  - Updated unit tests: 18 tests covering correct behavior + prose-safety regressions
affects: [content-audits, sanity-migrations]

tech-stack:
  added: []
  patterns:
    - "stripMarkdown: no italic stripping — single asterisks are prose punctuation, not markdown-only"
    - "Code fence regex: replace with newline to preserve text block separation"

key-files:
  created: []
  modified:
    - scripts/cleanup-markdown-artifacts.ts
    - scripts/cleanup-markdown-artifacts.test.ts

key-decisions:
  - "Italic stripping (*text*, _text_) removed — too aggressive; single asterisks appear in prose, e.g. 3* hotel"
  - "Mid-sentence dash stripping (\\s+-\\s+) removed — corrupts prose like '5-star service - all meals included'"
  - "Code fence replacement uses '\\n' not '' — preserves single newline separator between text blocks"

patterns-established:
  - "stripMarkdown is prose-safe: only strips unambiguous block-level markdown (bold, links, headers, list prefixes, blockquotes)"

requirements-completed: []

duration: 5min
completed: 2026-04-04
---

# Phase 24 Plan 02: stripMarkdown Gap Closure Summary

**Fixed 3 bugs in stripMarkdown introduced by the Plan 01 implementation: removed overly-aggressive italic/dash stripping that corrupted prose, and corrected code fence replacement to preserve text block separation. All 18 tests pass.**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-04-04T13:25:00Z
- **Completed:** 2026-04-04T13:29:53Z
- **Tasks:** 1
- **Files modified:** 2

## Accomplishments

- Removed italic stripping (`*text*`, `_text_`) — forbidden by original plan, corrupts prose like "3* hotel"
- Removed mid-sentence dash stripping (`\s+-\s+`) — corrupts prose like "5-star service - all meals included"
- Fixed code fence replacement from `""` to `"\n"` — preserves newline separation between text blocks
- Removed 2 incorrect italic test expectations
- Fixed "mixed artifacts" test: mid-sentence ` - ` must be preserved (not stripped)
- Added 4 prose-safety regression tests: dashes, underscores, bare brackets, inline hash

## Task Commits

1. **Task 1: Fix stripMarkdown regex bugs and update tests** - `1a18846` (fix)

## Files Modified

- `scripts/cleanup-markdown-artifacts.ts` — Removed italic/dash regexes; code fence replacement `""` → `"\n"`
- `scripts/cleanup-markdown-artifacts.test.ts` — Removed 2 italic tests; fixed mixed-artifacts expectation; added 4 edge case tests (18 total)

## Decisions Made

- Italic stripping removed: `*text*` and `_text_` patterns appear in legitimate prose (star ratings, emphasis in informal text). Only `**bold**` is unambiguously markdown in scrape output.
- Mid-sentence dash removed: `\s+-\s+` matches natural prose separators in travel descriptions. List prefix regex `^\s*[-*]\s+` (line-start anchor) is sufficient.
- Code fence `"\n"` replacement: consuming both surrounding newlines with `""` merges adjacent text blocks. Replacing with `"\n"` preserves a single separator line, then the `\n{3,}` collapse handles any over-spacing.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Code fence replacement: plan said `""` but `"\n"` is correct**
- **Found during:** Task 1 verification
- **Issue:** Plan 24-02 specified replacement `""`. Test `"text\n```code```\nmore"` expected `"text\nmore"` but got `"textmore"` — both surrounding newlines consumed, text blocks merged.
- **Fix:** Changed replacement to `"\n"`. The `\n?` prefix/suffix in the pattern already prevents double-blank-lines. The `\n{3,}` collapse at the end handles any over-spacing.
- **Files modified:** `scripts/cleanup-markdown-artifacts.ts`
- **Verification:** All 18 tests pass

---

**Total deviations:** 1 auto-fixed (1 bug in plan specification)

## Known Stubs

None.

## Self-Check: PASSED
