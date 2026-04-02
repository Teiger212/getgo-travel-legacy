# Phase 13: Blog-to-Catalog Contextual Links — Decisions

**Rescoped from:** Full blog page polish (already done in blog infra phase)
**New scope:** Contextual catalog links at the end of every blog post

## Locked Decisions

1. **Cruise posts** → link to unfiltered `/cruises`
2. **Tour/region posts** → link to `/tours?region={comma-separated regions}` (multi-region supported)
3. **CTA style** → replace current generic hardcoded CtaSection with contextual editorial CTA based on `category` + `regions`
4. **No product cards** → catalog link only, no individual `relatedProducts` cards for now
5. **Query fix** → add `regions` to `BLOG_POST_BY_SLUG_QUERY` projection (currently only in list query)

## Implementation Approach

Use existing Sanity fields (Approach A from research):
- `category === "cruise-reviews"` → link to `/cruises`
- `regions` present → link to `/tours?region={regions.join(",")}`
- Both → show both links
- Neither → fall back to generic CTA

No schema changes needed. No Sanity Studio work.

## Research

See `13-SCOPE-RESEARCH.md` in this directory for full research on available fields, filter params, and alternative approaches.

## Open for Claude's Discretion

- Editorial tone/copy for the contextual CTA (should feel like a recommendation, not a button)
- Visual treatment of the CTA (keep existing CtaSection pattern or go more inline/editorial)
- Fallback CTA copy when no category/region matches
