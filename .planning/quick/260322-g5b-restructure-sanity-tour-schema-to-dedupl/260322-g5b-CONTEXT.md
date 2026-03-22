# Quick Task 260322-g5b: Restructure Sanity tour schema to deduplicate structural fields across locales - Context

**Gathered:** 2026-03-22
**Status:** Ready for planning

<domain>
## Task Boundary

Restructure Sanity tour schema to eliminate per-locale duplication of structural fields. Currently each tour has 5 separate documents (one per locale) with duplicated region, destinations, countries, tourType, durationDays, price, rating, reviewCount, featured, groupSize, mainImage, gallery, slug. Only translatable content (name, description, highlights, includes, excludes, itinerary day text, duration string, badge, priceNote, seo) should vary per locale. Goal: single source of truth for structural attributes so changes like region fixes only need to happen once.

</domain>

<decisions>
## Implementation Decisions

### Schema Architecture
- **Parent + child docs**: One `tour` doc with structural fields + separate `tourTranslation` docs referencing it
- Parent holds: slug, internalName, region, destinations, countries, tourType, durationDays, price, rating, reviewCount, featured, groupSize, mainImage, gallery
- Child holds: language, name, description, duration (formatted string — needs localization), badge (display text — "Best Seller" etc.), priceNote (needs localization), highlights, includes, excludes, itinerary, seo + reference to parent tour
- Note: badge, duration, and priceNote are in the "details"/"pricing" schema groups but contain human-readable text requiring translation, so they belong on the child
- ID convention: parent `tour-{slug}`, child `tour-{slug}-{locale}`

### Migration Strategy
- One-shot migration script: reads all 5 locale docs per slug, creates 1 parent + 5 translation children, deletes originals
- Extract shared fields from EN doc as source of truth
- Log conflicts where structural fields differ across locales (e.g. region drift like the Cao Bang case)
- Reversible with Sanity dataset backup

### Sequencing (decided in discussion)
1. Schema restructure + migration (this task)
2. Update GROQ queries and frontend to join parent+child
3. Add @sanity/document-internationalization plugin for Studio UX (separate task)

</decisions>

<specifics>
## Specific Ideas

- The `cruise` type has the same 5-docs-per-locale pattern — consider applying the same restructure, but scope this task to tours first as proof of concept
- Existing audit pipeline in `scripts/` can be adapted for validation post-migration
- Current GROQ queries all use `langFilter` pattern — will need refactoring to join tour+tourTranslation

</specifics>

<canonical_refs>
## Canonical References

- `src/sanity/schemas/tour.ts` — current tour schema
- `src/sanity/schemas/fields/language.ts` — current language field implementation
- `src/sanity/lib/queries.ts` — all GROQ queries with langFilter pattern
- `sanity.config.ts` — Studio structure with LOCALIZED_TYPES and LANGUAGES arrays
- `plans/fix-tour-regions.md` — documents the region drift problem that motivated this restructure

</canonical_refs>
