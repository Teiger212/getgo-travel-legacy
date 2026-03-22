# Quick Task 260322-v6d: Phase 0 follow-up — Context

**Gathered:** 2026-03-22
**Status:** Ready for planning

<domain>
## Task Boundary

Fix Biome warnings (unused imports + missing button types) and research sanity-typegen fix.

</domain>

<decisions>
## Implementation Decisions

### Biome warnings scope
- Fix unused imports (1 auto-fixable)
- Add type="button" to all button elements missing it (~8 fixes)
- Leave array-index-key and a11y label warnings as-is (warn-level by design)
- Do NOT touch shadcn/ui component files

### Sanity-typegen
- Research only — investigate creating sanity.cli.ts to work around "use client" blocker
- Document findings but do not commit generated types or wire them up

### Shared ProductFilterBar
- SKIP — not worth the abstraction cost for 2 consumers. Revisit when packages arrive.

</decisions>

<specifics>
## Specific Ideas

No specific requirements — standard approaches.

</specifics>
