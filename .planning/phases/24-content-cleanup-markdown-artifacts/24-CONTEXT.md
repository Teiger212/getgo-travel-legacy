# Phase 24: Content Cleanup: Markdown Artifacts - Context

**Gathered:** 2026-04-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Strip markdown formatting artifacts from cruise translation text fields in Sanity CMS. These are remnants from the original content scraping pipeline that render as literal `**bold**` markers and `[link](url)` text on the live site.

</domain>

<decisions>
## Implementation Decisions

### Link Handling
- **D-01:** Strip markdown links to anchor text only. `[Ancora Cruise](https://competitor.com/...)` becomes `Ancora Cruise`. Competitor URLs are dropped entirely.
- **D-02:** No URL replacement — just remove the link syntax and keep readable text.

### Bold/Formatting
- **D-03:** Strip all `**` markers, keep the enclosed text. Fields are plain `text` type and cannot render bold anyway.
- **D-04:** Also strip any `##` header markers, `- ` list prefixes, and other markdown syntax to plain text.

### Scope
- **D-05:** Audit ALL plain text fields on cruise translations: `description`, cabin `description`, itinerary day `description`, and `highlights`.
- **D-06:** Tour translations are clean (0/286 affected) — no action needed on tours.
- **D-07:** Only English translations are affected (68/112 have artifacts). Non-English translations are clean.

### Data Pipeline
- **D-08:** Sanity migration script — one-time batch cleanup, not render-time sanitization.
- **D-09:** Before/after verification — log original vs cleaned text for review.

### Claude's Discretion
- Regex patterns for markdown stripping (links, bold, headers, lists)
- Script structure (single pass or multi-pass per field)
- Verification report format
- Whether to dry-run first or apply directly

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Sanity Schema
- `src/sanity/schemas/cruise-translation.ts` — Defines all text fields on cruise translations: description (text), cabin description (text), itinerary day description (string)
- `src/sanity/schemas/tour-translation.ts` — Tour translation schema (clean, no action needed — reference only)

### Existing Scripts
- `scripts/apply-region-fixes.ts` — Pattern for Sanity write scripts: dotenvx, createClient with token, batch mutations
- `scripts/audit-cruise-content.ts` — Pattern for audit scripts: query all cruises, check fields, markdown report

### Rendering
- `src/components/cruise/` — Cruise detail page components that render the affected text fields

No external specs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `scripts/apply-region-fixes.ts` — Sanity write client pattern with dotenvx, token auth, batch patching
- `scripts/audit-cruise-content.ts` — Audit script pattern querying all cruises and checking field completeness

### Established Patterns
- Scripts use `dotenvx run` for env decryption (not dotenv.config)
- Scripts output reports to `scripts/output/` (gitignored)
- Sanity client with `useCdn: false` and write token for mutations

### Integration Points
- `cruiseTranslation` documents in Sanity dataset — direct mutation via `client.patch()`
- No frontend changes needed — cleanup is data-only

</code_context>

<specifics>
## Specific Ideas

No specific requirements — standard markdown stripping with existing script patterns.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 24-content-cleanup-markdown-artifacts*
*Context gathered: 2026-04-04*
