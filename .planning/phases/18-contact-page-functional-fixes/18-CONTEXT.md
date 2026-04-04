# Phase 18: Contact Page Functional Fixes - Context

**Gathered:** 2026-04-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Remove non-functional stubs and inaccurate data from the contact page and site-wide footer. Replace generic social links with real accounts, replace fabricated aggregate rating with CMS-driven real data.

</domain>

<decisions>
## Implementation Decisions

### Social Links
- **D-01:** Replace footer fallback social URLs with real accounts: Facebook (`https://www.facebook.com/GetGoTravel/`) and TripAdvisor (`https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html`)
- **D-02:** Hide Instagram and YouTube from footer — keep the code (icons, mapping) but conditionally skip rendering when no real URL exists. When accounts are created later, adding the URL to Sanity siteSettings re-enables them.
- **D-03:** Google Maps link NOT added to footer social links — already embedded on contact page
- **D-04:** Update `sameAs` array in JSON-LD (`structured-data.ts`) to only include real social URLs (Facebook + TripAdvisor). Remove generic platform URLs.

### Aggregate Rating
- **D-05:** Add aggregate rating fields to Sanity `siteSettings` schema: `ratingValue` (number), `ratingCount` (number), `bestRating` (number, default 5)
- **D-06:** Contact page `LocalBusinessJsonLd` and `generateOrganizationJsonLd()` in `structured-data.ts` read rating from Sanity siteSettings instead of hardcoded values
- **D-07:** If Sanity rating fields are empty/null, omit `aggregateRating` from JSON-LD entirely — never fabricate data

### Claude's Discretion
- Update `fallbackSocialLinks` array or remove it (real URLs should come from Sanity, fallback can be the two known accounts)
- Schema field descriptions and validation in Sanity Studio
- Whether to fetch siteSettings once and pass down or use existing `getCachedSiteSettings` pattern

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Real Account URLs
- Facebook: `https://www.facebook.com/GetGoTravel/`
- TripAdvisor: `https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html`
- Google Maps: `https://share.google/QSfiv3wetvoGBC8DV` (for reference, not used in footer)

### Code Files
- `src/components/layout/footer.tsx` — footer social links with fallback URLs
- `src/lib/structured-data.ts` — `generateOrganizationJsonLd()` with hardcoded aggregateRating and sameAs
- `src/app/[locale]/(site)/contact/page.tsx` — `LocalBusinessJsonLd` with hardcoded aggregateRating
- `src/sanity/schemas/siteSettings.ts` — Sanity schema (needs rating fields added)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `getCachedSiteSettings()` in `src/sanity/lib/fetch.ts` — already fetches siteSettings with caching
- `socialIconMap` in footer.tsx — maps platform names to icons (Facebook, Instagram, YouTube, TripAdvisor)
- `SITE_SETTINGS_QUERY` in `src/sanity/lib/queries.ts` — GROQ query for siteSettings
- `SanitySiteSettings` type in `src/sanity/types.ts`

### Established Patterns
- Footer reads `settings?.socialLinks` from Sanity, falls back to `fallbackSocialLinks` array
- `sameAs` in structured-data.ts merges social URLs with TripAdvisor fallback
- Contact page already fetches siteSettings via `sanityFetch`

### Integration Points
- Sanity siteSettings schema → GROQ query → footer + contact page + structured-data.ts
- `pnpm typegen` needed after schema changes to regenerate types

</code_context>

<specifics>
## Specific Ideas

- For hiding Instagram/YouTube: check `social.url` isn't a bare platform domain before rendering. This way Sanity controls visibility — add a real URL to show, leave empty to hide.
- Rating fields in Sanity should have clear descriptions so non-technical editors know to update them when new reviews come in.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 18-contact-page-functional-fixes*
*Context gathered: 2026-04-03*
