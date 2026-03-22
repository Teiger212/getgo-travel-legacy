# Quick Task 260322-h7m: Restructure remaining Sanity types - Context

**Gathered:** 2026-03-22
**Status:** Ready for planning

<domain>
## Task Boundary

Three actions:
1. Delete unused schemas: destinationHighlight, seasonalCard (dead code — no queries, no components, not rendered anywhere)
2. Migrate cruise, teamMember, testimonial to parent+child translation pattern (matching tour restructure)
3. Note blogPost for future migration

</domain>

<decisions>
## Implementation Decisions

### Scope
- **Cruise, teamMember, testimonial** get parent+child restructure
- **destinationHighlight, seasonalCard** get deleted (unused)
- **blogPost** deferred — note in backlog/AGENTS.md for future

### Cruise nested arrays
- **Whole arrays on child**: itinerary[] and cabinTypes[] go entirely on cruiseTranslation. Cabin prices/slugs are technically structural but splitting sub-fields across docs would require complex cross-doc array syncing. Trade-off: minor duplication of cabin prices across locales, but much simpler.

### Cruise field classification
**Parent (structural):** slug, internalName, mainImage, gallery, launchYear, cabinCount, rating, reviewCount, featured, price, location
**Child (translatable):** name, description, duration, badge, fullDescription, itinerary[], cabinTypes[], bookingFeatures[], seo
Note: `guests` moved to parent — "Max 40 guests" is vessel capacity, not translatable content

### TeamMember field classification
**Parent (structural):** photo, order
**Child (translatable):** name, role, bio

### Testimonial field classification
**Parent (structural):** location, rating, featured, order
**Child (translatable):** name, text

### Migration approach
- Same pattern as tour migration: one-shot script, dry-run default, EN source of truth, conflict logging
- Single script handles all 3 types
- Delete old docs after creating parent+child

### Pattern reference
- Follow exact pattern from tour restructure (tour.ts + tour-translation.ts + queries.ts rewrite)
- GROQ queries use explicit field listing in translation subquery (no wildcard spread)
- Sort by internalName on parent
- coalesce() EN fallback for missing translations

</decisions>

<specifics>
## Specific Ideas

- teamMember is referenced by blogPost as author — the reference field on blogPost currently points to `teamMember` type, which stays the same type name, so no change needed
- destinationHighlight and seasonalCard deletion should also remove them from LOCALIZED_TYPES in sanity.config.ts and schemaTypes in index.ts
- Cruise has `location` as an enum (Ha Long Bay, Lan Ha Bay, Bai Tu Long Bay) — keep on parent since it's a fixed set

</specifics>

<canonical_refs>
## Canonical References

- `src/sanity/schemas/tour.ts` + `tour-translation.ts` — pattern to follow
- `scripts/migrate-tours-parent-child.ts` — migration script pattern
- `src/sanity/lib/queries.ts` — query rewrite pattern with translationSubquery helper
- `.planning/quick/260322-g5b-*/` — tour restructure planning docs

</canonical_refs>
