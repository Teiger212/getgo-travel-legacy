# Quick Task 260329-b42: Research

## Pipeline Design

### Step 1: Delete misclassified tours from Sanity
- Identify 78 tours by matching slugs from `scraped-tours-full.json` where name/slug contains "cruise"
- Each tour has a parent doc (`_type: "tour"`, `_id: "imported-tour-{source}-{slug}"`) and translation (`_type: "tourTranslation"`, `_id: "imported-tourTranslation-{source}-{slug}-en"`)
- Use Sanity client `transaction().delete()` in batches
- Total deletions: ~156 documents (78 parents + 78 translations)

### Step 2: Re-scrape via Jina Reader
- 78 sourceUrls from 2 sources: 70 indochina, 8 vietnamescape
- Use `r.jina.ai/{url}` — same pattern as `scrape-cruises-jina.ts`
- Existing script has 3s delay between requests, 30s timeout, 2 retries
- Estimated time: ~4 minutes for 78 URLs

### Step 3: LLM extraction for cruise-specific fields
- Tour data already has: name, price, durationDays, description, highlights, includes, excludes, images, itinerary, rating, reviewCount
- Need LLM to extract from re-scraped markdown: **location** (bay), **cabinCount**, **launchYear**, **durationNights**, **cabinTypes**, **guests**
- Use Google Generative AI SDK (`@google/generative-ai` already in dependencies) with Gemini Flash
- Structured JSON output with schema validation
- Cost: ~$0.05-0.15 for 78 pages at Gemini Flash rates

### Step 4: Transform to Sanity NDJSON
- Reuse `transformCruises()` pattern from `transform-to-sanity.ts`
- Merge tour fields (description, highlights, includes, excludes, itinerary) with LLM-extracted cruise fields
- Use deterministic IDs: `imported-cruise-{source}-{slug}` (add source prefix to avoid conflicts with existing 34 cruises which use `imported-cruise-{slug}`)
- Generate both parent cruise doc + cruiseTranslation doc

### Step 5: Import to Sanity
- Reuse `import-to-sanity.ts` pattern with batch transactions
- Write to separate NDJSON file to avoid overwriting existing import data

## Schema Change
- Add `{ title: "Mekong Delta", value: "Mekong Delta" }` to cruise.ts location field options

## Field Mapping: Tour → Cruise

| Tour field | Cruise field | Source |
|---|---|---|
| name | internalName | Direct |
| slug | slug | Direct |
| - | location | LLM extract |
| - | cabinCount | LLM extract |
| - | launchYear | LLM extract |
| durationDays | durationNights | LLM extract (prefer nights) |
| price | price | Direct |
| rating | rating | Direct |
| reviewCount | reviewCount | Direct |
| description | description (translation) | Direct |
| highlights | highlights (translation) | Direct |
| includes | includes (translation) | Direct |
| excludes | excludes (translation) | Direct |
| itinerary | itinerary (translation) | Reformat |
| - | cabinTypes (translation) | LLM extract |
| - | guests (translation) | LLM extract |
| - | duration (translation) | LLM extract (e.g. "2 Days / 1 Night") |

## Existing Patterns to Reuse
- `scrape-cruises-jina.ts`: Jina fetch with retry, markdown parsing, content normalization
- `transform-to-sanity.ts`: `transformCruises()`, `normalizeContent()`, `makeKey()`
- `import-to-sanity.ts`: Batch transaction import with dry-run support

## Risks
- Some source URLs may be dead (sites change). Fallback: use existing tour data fields where scrape fails.
- LLM may hallucinate cabinCount/launchYear. Mitigation: validate ranges, leave null if uncertain.
- Indochina source pages are tour-formatted, not cruise-formatted — LLM extraction quality may vary vs vietnamescape cruise pages.
