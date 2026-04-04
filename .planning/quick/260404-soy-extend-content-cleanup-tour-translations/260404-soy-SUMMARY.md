---
phase: quick
plan: 01
subsystem: scripts/data-cleanup
tags: [content, markdown, sanity, scripts, tours, cruises]
dependency_graph:
  requires: []
  provides: [extended-stripMarkdown, tour-translation-cleanup]
  affects: [tourTranslation docs, cruiseTranslation docs]
tech_stack:
  added: []
  patterns: [TDD red-green, single-transaction multi-collection patch]
key_files:
  created: []
  modified:
    - scripts/cleanup-markdown-artifacts.ts
    - scripts/cleanup-markdown-artifacts.test.ts
decisions:
  - "Italic regex restricted to single-line ([^*\\n]+) to prevent matching across list item prefixes"
  - "Fenced code block regex consumes surrounding newlines to avoid leaving blank lines"
  - "Mixed markdown test expectation corrected: inline '- ' is not a list prefix"
  - "CleanupEntry.cruiseName renamed to docName to serve both cruise and tour collections"
metrics:
  duration: ~15 minutes
  completed: 2026-04-04
  tasks_completed: 2
  files_changed: 2
---

# Phase quick Plan 01: Extend Content Cleanup — Tour Translations Summary

Extended `cleanup-markdown-artifacts.ts` with 4 new regex patterns (images, tables, `<br>`, empty links) and full `tourTranslation` document processing covering description, highlights, includes, excludes, and itinerary[].description.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Add new stripMarkdown patterns + tests | e4f3013 | scripts/cleanup-markdown-artifacts.ts, scripts/cleanup-markdown-artifacts.test.ts |
| 2 | Extend script to process tourTranslation documents | e45940d | scripts/cleanup-markdown-artifacts.ts |

## What Was Built

**`stripMarkdown()` now handles:**
- Images: `![alt](url)` → removed entirely (runs BEFORE link regex — order required)
- Empty-URL links: `[text]()` → anchor text kept
- Empty-anchor links: `[](url)` → removed entirely
- Table rows: pipe-delimited lines → removed (entire line)
- HTML `<br>` tags → replaced with space

**Script now processes both collections:**
- `cruiseTranslation` (existing): description, highlights, itinerary[].description, cabinTypes[].description
- `tourTranslation` (new): description, highlights, includes, excludes, itinerary[].description
- Single Sanity transaction for both collections
- Log output includes both collections with patch counts per type
- Dry-run summary: "Would patch X cruise + Y tour documents"

**Test coverage:** 29 unit tests (20 existing + 9 new), all passing.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed italic regex matching across newlines**
- **Found during:** Task 1 (GREEN phase)
- **Issue:** `\*([^*]+)\*` allowed `[^*]+` to match newlines, causing `* Item one\n* Item two` to be partially consumed by the italic pattern, leaving `" Item two"` with leading space
- **Fix:** Changed to `\*([^*\n]+)\*` — excludes newlines from character class
- **Files modified:** scripts/cleanup-markdown-artifacts.ts
- **Commit:** e4f3013

**2. [Rule 1 - Bug] Fixed fenced code block leaving blank line**
- **Found during:** Task 1 (GREEN phase)
- **Issue:** ` ```[\s\S]*?``` ` removal left a blank line between surrounding text, producing `text\n\nmore` instead of `text\nmore`
- **Fix:** Changed to `\n?```[\s\S]*?```\n?` → `\n` to consume surrounding newlines
- **Files modified:** scripts/cleanup-markdown-artifacts.ts
- **Commit:** e4f3013

**3. [Rule 1 - Test correction] Corrected mixed markdown test expectation**
- **Found during:** Task 1 (GREEN phase)
- **Issue:** Test expected `"Bold link and list"` for input containing inline `" - list"` (mid-line), but list prefix regex only strips `^\s*[-*]\s+` at line start — correct behavior
- **Fix:** Updated test expectation to `"Bold link and - list"` (mid-line ` - ` is not a list prefix)
- **Files modified:** scripts/cleanup-markdown-artifacts.test.ts
- **Commit:** e4f3013

## Known Stubs

None — script is fully wired. Dry-run mode active by default; live writes require `--confirm` flag.

## Self-Check: PASSED

Files exist:
- scripts/cleanup-markdown-artifacts.ts: FOUND
- scripts/cleanup-markdown-artifacts.test.ts: FOUND

Commits exist:
- e4f3013: FOUND (Task 1)
- e45940d: FOUND (Task 2)
