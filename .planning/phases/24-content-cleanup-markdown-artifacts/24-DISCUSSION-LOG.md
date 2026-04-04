# Phase 24: Content Cleanup: Markdown Artifacts - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-04
**Phase:** 24-content-cleanup-markdown-artifacts
**Areas discussed:** Link handling, Bold/formatting, Scope boundary

---

## Link Handling

| Option | Description | Selected |
|--------|-------------|----------|
| Strip to anchor text | Keep readable text, drop URL entirely | ✓ |
| Remove link entirely | Delete both anchor text and URL | |
| Replace URLs with yours | Keep anchor text, swap competitor URLs with getgotravel links | |

**User's choice:** Strip to anchor text
**Notes:** Competitor URLs (vietnamescapetours.com) from original scrape — no value in keeping or replacing.

---

## Bold/Formatting

| Option | Description | Selected |
|--------|-------------|----------|
| Strip markers, keep text | Remove ** but keep enclosed text | ✓ |
| You decide | Claude picks best approach per field | |

**User's choice:** Strip markers, keep text
**Notes:** Plain text fields can't render bold — markers are purely noise.

---

## Scope Boundary

| Option | Description | Selected |
|--------|-------------|----------|
| All text fields | Audit description, cabin descriptions, itinerary, highlights | ✓ |
| Description only | Just main description field | |
| Description + cabins | Main description and cabin descriptions only | |

**User's choice:** All text fields
**Notes:** Comprehensive cleanup across all cruise translation text fields.

---

## Codebase Findings (Pre-discussion)

- 68/112 cruise translations have markdown artifacts (English only)
- 0/286 tour translations affected
- Fields are plain `text` type, not Portable Text
- Artifacts include: `**bold**`, `[link](url)`, `##` headers
- Links contain competitor URLs from vietnamescapetours.com scrape
