# Quick Task 260328-gud: Re-scrape competitor sources with full content extraction and replace Sanity CMS data - Context

**Gathered:** 2026-03-28
**Status:** Ready for planning

<domain>
## Task Boundary

Re-scrape indochinatodaytravel.com and vietnamescapetours.com with full content extraction (titles, descriptions, highlights, itineraries, includes/excludes, images, pricing, duration, etc.) using Firecrawl. Then replace the entire Sanity CMS tour/cruise content with the freshly scraped data.

The initial scrape only grabbed slugs/URLs from listing pages — individual tour pages were never crawled for actual content. This task does the full deep scrape and CMS import.

</domain>

<decisions>
## Implementation Decisions

### Source Selection
- **Both sites**: Scrape Indochina (tours) + VietnamEscape (tours + cruises)
- Deduplicate by location + duration + attractions when overlap found, keeping the richer listing
- Filter out category/listing pages (already identified ~36 from VietnamEscape)

### Image Handling
- **Store URLs only**: Save source image URLs in a metadata field on each Sanity doc
- Render from source URLs initially; batch-upload to Sanity assets later as a separate task
- This means mainImage/gallery fields stay empty in Sanity for now — image URLs go in a separate field (e.g., `sourceImageUrls`)
- The site may need a temporary adapter to render from external URLs instead of Sanity image refs

### CMS Wipe Strategy
- **Staging dataset first**: Import scraped data to a separate Sanity dataset (e.g., "staging")
- Verify content looks correct in Sanity Studio pointed at staging
- Then swap to production (either copy dataset or point app at new dataset)
- Existing production data stays untouched until verified

### Claude's Discretion
- Scraping approach (Firecrawl extract vs crawl vs agent) — pick what works best per source
- Content normalization rules (Halong → Ha Long, tourists → travelers, etc.) — reuse existing patterns from scrape-sources.ts
- Region mapping logic — reuse from smart-match-tours.ts location dictionaries
- Schema for storing source image URLs — pick a clean approach

</decisions>

<specifics>
## Specific Ideas

- Existing scraper at `scripts/scrape-sources.ts` has normalization helpers worth reusing
- Smart matcher at `scripts/smart-match-tours.ts` has location/attraction dictionaries for region mapping
- Sanity schemas: `tour` + `tourTranslation` (parent-child), `cruise` + `cruiseTranslation` (parent-child with cabinTypes array)
- Tours need: internalName, slug, region, destinations, countries, tourType, durationDays, price, rating, groupSize
- Tour translations need: name, description, duration string, highlights[], includes[], excludes[], bestFor[], itinerary[], seo
- Cruises need: internalName, slug, location (Ha Long/Lan Ha/Bai Tu Long), launchYear, cabinCount, rating, price
- Cruise translations need: name, description, duration, guests, fullDescription (blockContent), itinerary with activities, bookingFeatures[], inclusions[], exclusions[], cabinTypes[] (with name, image, description, size, price, amenities[]), seo
- VietnamEscape cruise pages have cabin-level detail with photos — important to extract per-cabin data

</specifics>

<canonical_refs>
## Canonical References

- Sanity tour schema: `src/sanity/schemas/tour.ts`
- Sanity tour translation schema: `src/sanity/schemas/tour-translation.ts`
- Sanity cruise schema: `src/sanity/schemas/cruise.ts`
- Sanity cruise translation schema: `src/sanity/schemas/cruise-translation.ts`
- Existing scraper: `scripts/scrape-sources.ts`
- Smart matcher (location/attraction dictionaries): `scripts/smart-match-tours.ts`
- Scraped data: `scripts/output/scraped-indochina.json`, `scripts/output/scraped-vietnamescape-tours.json`, `scripts/output/scraped-vietnamescape-cruises.json`
- Enriched data with fetched titles: `scripts/output/enriched-scraped-tours.json`

</canonical_refs>
