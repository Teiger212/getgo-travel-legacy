# Phase 5+6: Content Sourcing + Blog Migration — Research (Enrichment Phase)

**Researched:** 2026-03-29
**Domain:** Cruise data enrichment (Jina + Gemini Flash), Sanity schema extension, gallery image pipeline, completeness audit
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**D-12:** Scrape ALL vietnamescape `/cruise/` pages — both existing 34 and 8 migration equivalents. Start from listing page `https://www.vietnamescapetours.com/cruise/halong-bay-cruises`, then enter each individual cruise page.

**D-13:** Use Jina Reader + LLM as primary extraction method. Fall back to Playwright `evaluate` with targeted JS for gaps where Jina misses structured data (icon-based fields like bed type, max occupancy).

**D-14:** Star rating from vietnamescape (e.g., ★★★★) maps directly to existing `rating` field on cruise schema. No new starRating field. `rating` field validates `min(0).max(5)`.

**D-15:** Add new fields to existing inline cabin object on `cruiseTranslation.cabinTypes[]`:
- `bedType` (string) — e.g., "Double/twin", "King bed"
- `viewType` (string) — e.g., "Ocean view"
- `hasBalcony` (boolean)
- `maxOccupancy` (number) — derived from person icons

**D-16:** Keep cabin data as inline objects on cruiseTranslation (no promotion to separate document type).

**D-17:** Gallery scope: cruise gallery images + cabin/room type photos + tour gallery images. All go through Sanity asset pipeline.

**D-18:** Build download+upload script now, user runs later when on wifi. Script must support resume (track what's already uploaded).

**D-19:** Script that queries Sanity, checks each field per cruise/tour, outputs CSV report with completeness % per document. Rerunnable anytime.

**D-20:** Leave 70 indochina cruises as-is for now. Completeness audit will track gaps.

**D-21:** Vietnamese translations deferred.

**D-04:** Full Sanity upload for all images — LQIP auto-generated, served via cdn.sanity.io.

**D-08/D-09:** English first, Vietnamese AI-drafted later. zh/ko/ja get English fallback.

**D-10:** Deterministic Sanity document IDs for idempotent imports.

### Claude's Discretion
- Jina scraping concurrency and rate limiting
- LLM prompt design for cabin data extraction
- CSV report format and field ordering
- Gallery image download concurrency and error handling
- Whether to also check Lan Ha Bay and Bai Tu Long Bay listing pages on vietnamescape

### Deferred Ideas (OUT OF SCOPE)
- Vietnamese AI translations
- Indochina cruise enrichment from other sources
- Cabin photo upload execution (build script, defer running to wifi availability)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CONT-01 | New tours/destinations ingested from external source into Sanity CMS, rendering correctly across all pages and locales | Enrichment patches existing cruise docs via `client.patch()`; new cabin fields added to schema; gallery images uploaded via existing `client.assets.upload()` pipeline |
</phase_requirements>

---

## Summary

The original Phase 5+6 work (scraping, seeding, migration) is complete. The remaining work is four tightly coupled tasks: (1) enrich the 34 existing vietnamescape cruises with structured header data (star rating, launch year, cabin count) and richer cabin type data (bed type, view type, balcony, occupancy); (2) extend the `cruiseTranslation.cabinTypes[]` inline object schema with four new fields; (3) build a gallery image download+upload script extending the existing pipeline; and (4) build a data completeness audit CSV script.

The critical data gap is confirmed by direct inspection: `scraped-cruises-full.json` has 34 cruises with images and descriptions, but **zero have `rating` populated** and only **2 have `launchYear`**. The existing `parseCruiseMarkdown()` regex targets numeric "4.5/5" ratings but vietnamescape uses ★★★★ star symbols or "5-star" text. The enrichment scraper must use Gemini Flash to extract these fields reliably from the full markdown — matching the established pattern in `migrate-cruise-tours.ts`.

The schema extension is minimal and low-risk: four new optional fields on the existing inline cabin object. No migration of existing documents is required — they simply won't have the fields until patched. After schema changes, the GROQ query projection in `CRUISE_BY_SLUG_QUERY` must also be updated before running `pnpm typegen`.

**Primary recommendation:** Four atomic plans — schema extension + typegen, enrichment scraper + patch, gallery image pipeline, completeness audit.

---

## Standard Stack

### Core (all already installed — no new npm installs required)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@google/genai` | 1.47.0 | LLM extraction via Gemini Flash | Already used in `migrate-cruise-tours.ts`; `GoogleGenAI` class + `gemini-2.5-flash` model |
| `next-sanity` | current | Sanity client for schema mutations and patches | `createClient` pattern established in all scripts |
| `tsx` | 4.21.0 | TypeScript script runner | All scripts use `pnpm exec tsx scripts/*.ts` |
| `dotenv` | current | Load `.env.local` | `dotenv.config({ path: ".env.local" })` at top of every script |
| Node.js `fetch` | native | Jina Reader requests | Pattern: `fetch("https://r.jina.ai/{url}")` |
| Node.js `fs` | native | File I/O for manifests and output | Used throughout pipeline |

### Supporting (already available)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `sharp` | 0.34.5 | Image processing | Optional — existing pipeline works without it |
| `stream/promises` pipeline | native | Stream image download to file | Used in `download-and-upload-images.ts` |

---

## Architecture Patterns

### Established Script Patterns (must reuse exactly)

#### Gemini Flash extraction (`migrate-cruise-tours.ts` lines 434–511)
```typescript
const { GoogleGenAI } = await import("@google/genai")
const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY! })

const result = await ai.models.generateContent({
  model: "gemini-2.5-flash",
  config: {
    systemInstruction:
      "You are a data extraction assistant. Return ONLY valid JSON, no markdown code blocks, no explanation.",
  },
  contents: prompt,
})

const responseText = (result.text ?? "").trim()
const cleanJson = responseText
  .replace(/^```(?:json)?\n?/i, "")
  .replace(/\n?```$/i, "")
  .trim()
const extracted = JSON.parse(cleanJson)
```

#### Resume-safe progress (`migrate-cruise-tours.ts` lines 346–387)
```typescript
let existing: Result[] = []
if (existsSync(OUTPUT_PATH)) {
  const data = JSON.parse(readFileSync(OUTPUT_PATH, "utf-8"))
  existing = data.results ?? []
}
const existingSlugs = new Set(existing.map((e) => e.slug))
const remaining = allItems.filter((i) => !existingSlugs.has(i.slug))
// Save after EACH item for crash-safe progress
writeFileSync(OUTPUT_PATH, JSON.stringify({ results }, null, 2))
```

#### Jina fetch with retry (`scrape-cruises-jina.ts` lines 107–141)
```typescript
const JINA_BASE = "https://r.jina.ai"
const REQUEST_DELAY_MS = 3000
const REQUEST_TIMEOUT_MS = 30_000
// 2 attempts, abort on timeout, 1s between retries
```

#### Sanity client factory (`migrate-cruise-tours.ts` lines 178–198)
```typescript
function makeSanityClient(targetDataset: string) {
  return createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
    dataset: targetDataset,
    apiVersion: "2024-01-01",
    token: process.env.SANITY_API_TOKEN!,
    useCdn: false,
  })
}
```

#### Image upload (`download-and-upload-images.ts` lines 105–112)
```typescript
const asset = await client.assets.upload("image", createReadStream(localPath), { filename })
// Returns asset._id — store in manifest
```

### Recommended New Script File Structure

```
scripts/
├── enrich-cruise-data.ts          # NEW: 3-step pipeline (scrape → enrich → patch)
├── download-gallery-images.ts     # NEW: Extended gallery pipeline
├── audit-content-completeness.ts  # NEW: CSV completeness report
└── output/
    ├── cruise-enrichment.json     # Resume file: scrape + LLM results per slug
    ├── gallery-manifest.json      # Extended manifest (separate from image-manifest.json)
    └── completeness-report.csv    # Output report
```

### Enrichment Script: 3-Step Pipeline

```
--step scrape  → Jina fetch each cruise URL → save markdown to cruise-enrichment.json
--step enrich  → Gemini Flash extraction per markdown → add structured fields to cruise-enrichment.json
--step patch   → Read enriched data → patch Sanity cruise + translation docs
--step all     → Run all 3 steps sequentially
```

**Step 3 (patch) must use `client.patch().set().commit()`, NOT `createOrReplace()`.**
Existing translation docs already have names, descriptions, itineraries, inclusions. Only overwrite the new/empty fields.

### Cabin Type Field Merge Strategy

Existing cabinTypes in Sanity have: `name`, `slug`, `description`, `size`, `price`, `amenities`.
New fields to add: `bedType`, `viewType`, `hasBalcony`, `maxOccupancy`.

Pattern — fetch translation, match cabins by name (case-insensitive), merge, re-set array:

```typescript
const existing = await client.fetch(
  `*[_type == "cruiseTranslation" && cruise._ref == $ref && language == "en"][0]{
    _id, cabinTypes[]{ _key, _type, name, bedType, viewType, hasBalcony, maxOccupancy }
  }`,
  { ref: cruiseParentId }
)
if (existing?.cabinTypes) {
  const updated = existing.cabinTypes.map((cabin) => {
    const enrichedCabin = enriched.cabins?.find(
      (c) => c.name.toLowerCase() === (cabin.name ?? "").toLowerCase()
    )
    if (!enrichedCabin) return cabin
    return {
      ...cabin,
      bedType: enrichedCabin.bedType ?? cabin.bedType,
      viewType: enrichedCabin.viewType ?? cabin.viewType,
      hasBalcony: enrichedCabin.hasBalcony ?? cabin.hasBalcony,
      maxOccupancy: enrichedCabin.maxOccupancy ?? cabin.maxOccupancy,
    }
  })
  await client.patch(existing._id).set({ cabinTypes: updated }).commit()
}
```

### Gallery Script: Key Differences From Existing Pipeline

The existing `download-and-upload-images.ts` reads from `scraped-images.json`. The new gallery script reads cruise gallery URLs directly from `scraped-cruises-full.json`.

```typescript
interface GalleryJob {
  slug: string
  docId: string          // Sanity cruise parent ID for gallery patch
  translationId: string  // Sanity translation ID for cabin image patch
  role: "gallery" | "cabin"
  cabinKey?: string      // cabin._key for cabin image patching
  url: string
  localPath?: string
  sanityAssetId?: string
}
```

**Must check existing `image-manifest.json`** before building job list to avoid re-uploading images already uploaded in the original pipeline (126 cabin entries, 1,695 gallery entries already tracked).

Gallery images patch `gallery[]` on the cruise parent doc (uses `mediaFields`).
Cabin images patch `image` on the specific cabin inline object within the translation doc.

### GROQ Update Required Before typegen

After schema extension, update `CRUISE_BY_SLUG_QUERY` in `queries.ts`:

```typescript
// Before (existing):
cabinTypes[]{ ..., "imageLqip": image.asset->metadata.lqip }

// After (add new fields):
cabinTypes[]{ ..., bedType, viewType, hasBalcony, maxOccupancy, "imageLqip": image.asset->metadata.lqip }
```

Without this, `pnpm typegen` won't include the new fields in `SanityCruise.cabinTypes[]`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| LLM JSON parsing | Custom parser | Existing `cleanJson` strip + `JSON.parse` | Handles ` ```json ` wrapper already; copy from `migrate-cruise-tours.ts` |
| Sanity image upload | Custom HTTP | `client.assets.upload("image", stream, { filename })` | Handles chunking, LQIP generation, returns asset `_id` |
| Rate limiting | Token bucket | Simple `await delay(ms)` | 3s Jina, 500ms LLM calls; sufficient for 34 pages |
| Resume tracking | Database | JSON file with slug-indexed results | Established pattern across all 5 existing scripts |
| Slug extraction | URL parser library | Copy `extractSlugFromUrl()` from `scrape-cruises-jina.ts` | Already handles `.html` suffix |
| Content normalization | New function | Copy `normalizeContent()` from any existing script | "Ha Long" / "travelers" fixes already defined |
| Cabin name matching | Fuzzy search library | Simple `toLowerCase()` equality | Cabin names are short and consistent across scrape + Sanity |

---

## Runtime State Inventory

This is a data enrichment phase, not a rename/refactor. The inventory focuses on existing Sanity documents that will be patched.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Sanity cruise parent docs | ~34 vietnamescape + ~70 indochina cruises | Patch vietnamescape only; IDs: `imported-cruise-vietnamescape-{slug}`. D-20: skip indochina. |
| Sanity cruiseTranslation docs | ~34 with `language: "en"` | Patch cabinTypes array to add new fields. Fetch-merge-set pattern. |
| `scripts/output/image-manifest.json` | 2,213 entries (confirmed by inspection) | Gallery script must check this before building new upload jobs. Use separate `gallery-manifest.json`. |
| `scripts/output/scraped-cruises-full.json` | 34 entries (scraped 2026-03-28) | Re-scrape via Jina for enrichment — this file exists but the Jina markdown will be re-fetched fresh. |
| `scripts/output/cruise-urls.txt` | 34 URLs | Input for enrichment scraper. |
| `src/sanity/types.generated.ts` | Auto-generated | Must regenerate after cabin schema extension + GROQ update. |
| Stored data | None beyond Sanity | — |
| OS-registered state | None | — |
| Secrets/env vars | `GOOGLE_API_KEY`, `SANITY_API_TOKEN`, `NEXT_PUBLIC_SANITY_PROJECT_ID` in `.env.local` | No changes to keys. |
| Build artifacts | `types.generated.ts` | Run `pnpm typegen` after schema + GROQ update. |

**Data gaps confirmed by inspection:**
- `rating`: 0/34 cruises populated (regex misses ★ symbol format)
- `launchYear`: 2/34 cruises populated
- `cabinTypes`: 14/34 cruises have any cabin types
- `cabinTypes[].images`: 0/43 cabin types have images (all empty arrays)

---

## Common Pitfalls

### Pitfall 1: createOrReplace Wipes Existing Content
**What goes wrong:** Using `createOrReplace` on `cruiseTranslation` docs destroys existing cabin names, descriptions, sizes, amenities, itineraries.
**Why it happens:** The enrichment data is a partial set of fields; treating it as the full document overwrites everything.
**How to avoid:** Always use `client.patch(id).set(partialFields).commit()`. For cabinTypes array, fetch-merge-set (never direct replace).
**Warning signs:** Cabin count drops in Sanity Studio; descriptions disappear after running the enrichment script.

### Pitfall 2: Star Rating Regex Misses ★ Symbol Format
**What goes wrong:** The existing `parseCruiseMarkdown()` regex (`(\d+(?:\.\d+)?)\s*\/\s*5`) only matches numeric ratings. vietnamescape uses ★★★★ symbols or "5 Star" text.
**Why it happens:** Regex targets TripAdvisor-style numeric ratings; vietnamescape uses hotel-style star classifications.
**How to avoid:** Pass raw markdown to Gemini Flash with explicit instruction: "rating: integer 1-5 from ★ symbols (count them) or 'X-star' text, or null if not found."
**Warning signs:** All 34 cruises still have `rating: null` after running enrichment.

### Pitfall 3: Gallery Script Overwrites Existing Manifest
**What goes wrong:** New gallery script writes to `image-manifest.json`, destroying the 2,213-entry existing manifest that tracks which images are already uploaded.
**Why it happens:** Copy-pasting the output path from `download-and-upload-images.ts`.
**How to avoid:** Use `scripts/output/gallery-manifest.json` as a separate output file for new gallery work.

### Pitfall 4: typegen Without GROQ Update Misses New Fields
**What goes wrong:** Running `pnpm typegen` after schema extension but before updating `CRUISE_BY_SLUG_QUERY` produces types without `bedType`, `viewType`, etc. in `SanityCruise.cabinTypes[]`.
**Why it happens:** TypeGen generates types from GROQ queries, not schemas. If the query doesn't project a field, it won't appear in the generated type.
**How to avoid:** Update `CRUISE_BY_SLUG_QUERY` cabinTypes projection to include new fields before running `pnpm typegen`.

### Pitfall 5: Cabin Name Matching Fails on Case/Whitespace Differences
**What goes wrong:** LLM extracts "Deluxe balcony cabin" but Sanity has "Deluxe Balcony Cabin" — case mismatch causes no merge.
**Why it happens:** LLM normalizes case differently than the original scraper.
**How to avoid:** Use `toLowerCase().trim()` on both sides when matching cabin names. If no exact match, try substring matching as fallback. Log unmatched cabins as warnings.

### Pitfall 6: Jina Misses Structured Header Data
**What goes wrong:** `rating`, `launchYear`, and `cabinCount` all return null from LLM even though the page has them — because Jina doesn't render the fixed header JS component.
**Why it happens:** vietnamescape renders cruise specs in a JavaScript-driven sticky header.
**How to avoid:** D-13 specifies Playwright `evaluate` as fallback. Track which cruises have all three spec fields null after LLM enrichment; flag them for Playwright re-scrape. Playwright `evaluate` extracts the DOM text of specific selectors.

### Pitfall 7: Completeness Audit Conflates Sources
**What goes wrong:** Audit CSV shows indochina cruises as incomplete (no rating, no cabins), making the report misleading about enrichment progress.
**Why it happens:** No `source` field on Sanity docs; both sources mixed in the same query.
**How to avoid:** Derive source from `_id`: docs starting with `imported-cruise-vietnamescape-` are from vietnamescape, others from indochina. Include `source` column in CSV.

---

## Code Examples

### Schema Extension (cabin inline object fields to add)
```typescript
// In cruise-translation.ts, inside the cabin defineArrayMember fields array:
defineField({
  name: "bedType",
  title: "Bed Type",
  type: "string",
  description: 'e.g. "Double/twin", "King bed"',
}),
defineField({
  name: "viewType",
  title: "View Type",
  type: "string",
  description: 'e.g. "Ocean view", "Garden view"',
}),
defineField({
  name: "hasBalcony",
  title: "Has Balcony",
  type: "boolean",
}),
defineField({
  name: "maxOccupancy",
  title: "Max Occupancy",
  type: "number",
  description: "Maximum guests (from person count icons on source page)",
}),
```

### GROQ Projection Update (queries.ts)
```typescript
// Update both coalesce branches in CRUISE_BY_SLUG_QUERY:
cabinTypes[]{ ..., bedType, viewType, hasBalcony, maxOccupancy, "imageLqip": image.asset->metadata.lqip }
```

### LLM Prompt for Enrichment
```typescript
const prompt = `Extract cruise ship data from this Vietnam travel page. Return JSON:
{
  "rating": <integer 1-5 from star symbols ★ or "X-star" text, null if absent>,
  "launchYear": <integer year ship was built, 1990-2030, null if absent>,
  "cabinCount": <total cabin count integer, null if absent>,
  "cabins": [
    {
      "name": "<cabin type name>",
      "bedType": "<'King bed' | 'Double/twin beds' | 'Twin beds' | 'Bunk beds' | null>",
      "viewType": "<'Ocean view' | 'Bay view' | 'Garden view' | null>",
      "hasBalcony": <true | false | null>,
      "maxOccupancy": <integer or null>
    }
  ]
}

Rules: Do not guess. Use null when not specified. Count ★ symbols literally for rating.

Page content (first 8000 chars):
${markdown.slice(0, 8000)}`
```

### Sanity Patch for Cruise Parent Fields
```typescript
await client.patch(cruiseParentId)
  .set({
    ...(enriched.rating != null && { rating: enriched.rating }),
    ...(enriched.launchYear != null && { launchYear: enriched.launchYear }),
    ...(enriched.cabinCount != null && { cabinCount: enriched.cabinCount }),
  })
  .commit()
```

### Cabin Merge and Patch
```typescript
const existing = await client.fetch(
  `*[_type == "cruiseTranslation" && cruise._ref == $ref && language == "en"][0]{
    _id, cabinTypes[]{ _key, _type, name }
  }`,
  { ref: cruiseParentId }
)
if (existing?._id && existing.cabinTypes) {
  const updated = existing.cabinTypes.map((cabin) => {
    const match = enriched.cabins?.find(
      (c) => c.name.toLowerCase().trim() === (cabin.name ?? "").toLowerCase().trim()
    )
    if (!match) return cabin
    return {
      ...cabin,
      ...(match.bedType != null && { bedType: match.bedType }),
      ...(match.viewType != null && { viewType: match.viewType }),
      ...(match.hasBalcony != null && { hasBalcony: match.hasBalcony }),
      ...(match.maxOccupancy != null && { maxOccupancy: match.maxOccupancy }),
    }
  })
  await client.patch(existing._id).set({ cabinTypes: updated }).commit()
}
```

### CSV Completeness Report Column Structure
```
type, slug, name, source,
has_main_image, has_gallery, has_location, has_rating, has_launch_year,
has_cabin_count, has_price, cabin_types_count,
cabins_with_bed_type, cabins_with_view_type, cabins_with_balcony_field, cabins_with_image,
completeness_pct
```

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| `@google/genai` | LLM enrichment | ✓ | 1.47.0 | — |
| `GOOGLE_API_KEY` | Gemini Flash | Assumed in `.env.local` | — | — |
| `SANITY_API_TOKEN` | Sanity writes | Assumed in `.env.local` | — | — |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Sanity client | Assumed in `.env.local` | — |  — |
| `next-sanity` (createClient) | Sanity patches | ✓ | current | — |
| `tsx` | Script runner | ✓ | 4.21.0 | — |
| Node.js fetch | Jina requests | ✓ | native | — |
| `pnpm typegen` | Type regeneration | ✓ | current | — |
| Playwright + Chromium | Fallback scraping (D-13) | ✓ | 1.58.2 | Not needed if Jina+LLM catches all 34 |

**No missing dependencies.** All required libraries are already installed.

---

## Validation Architecture

nyquist_validation is enabled (absent = treat as enabled).

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Playwright 1.58.2 (E2E, `./e2e/`) + Vitest (unit) |
| Config file | `playwright.config.ts` / `vitest.config.ts` |
| Quick run command | `pnpm exec tsc --noEmit` |
| Full suite command | `pnpm exec playwright test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CONT-01 | TypeScript compiles after schema + GROQ updates | Type check | `pnpm exec tsc --noEmit` | ✅ |
| CONT-01 | Next.js build succeeds with new Sanity types | Build | `pnpm build` | ✅ |
| CONT-01 | Gallery images render on cruise detail page | E2E | `pnpm exec playwright test e2e/image-gallery.spec.ts` | ✅ |
| CONT-01 | Smoke test: cruise detail page loads | E2E | `pnpm exec playwright test e2e/smoke.spec.ts` | ✅ |
| CONT-01 | Completeness script runs without error | Script | `pnpm exec tsx scripts/audit-content-completeness.ts --dry-run` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `pnpm exec tsc --noEmit`
- **Per wave merge:** `pnpm exec playwright test e2e/smoke.spec.ts e2e/image-gallery.spec.ts`
- **Phase gate:** `pnpm build` green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `scripts/audit-content-completeness.ts` — needs `--dry-run` flag that skips Sanity API call for CI use

---

## Sources

### Primary (HIGH confidence)
- Direct code inspection: `scripts/scrape-cruises-jina.ts` — Jina fetch, `parseCruiseMarkdown()`, cabin extraction, confirmed rating regex gap
- Direct code inspection: `scripts/migrate-cruise-tours.ts` — Gemini Flash integration pattern, resume pattern, LLM prompt structure
- Direct code inspection: `scripts/download-and-upload-images.ts` — image pipeline, manifest tracking, `client.assets.upload()` usage
- Direct code inspection: `src/sanity/schemas/cruise-translation.ts` — existing cabin inline object fields confirmed
- Direct code inspection: `src/sanity/schemas/cruise.ts` — parent schema fields confirmed
- Direct code inspection: `src/sanity/lib/queries.ts` — cabinTypes GROQ projection pattern confirmed
- Runtime inspection: `scripts/output/scraped-cruises-full.json` — data gaps confirmed (0/34 rating, 2/34 launchYear)
- Runtime inspection: `scripts/output/image-manifest.json` — 2,213 entries confirmed; 0 cabin images uploaded

### Secondary (MEDIUM confidence)
- CONTEXT.md decisions D-12 through D-21 — directly constrain all implementation choices
- `@google/genai` v1.47.0 confirmed installed — `GoogleGenAI` class API matches existing script usage

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries confirmed installed, no new dependencies
- Architecture patterns: HIGH — all patterns directly lifted from working scripts in the repo
- Data state: HIGH — gaps confirmed by inspecting actual output files with Node.js
- Schema extension: HIGH — four optional fields on an existing inline array type; no migration needed
- Pitfalls: HIGH — data gaps confirmed empirically; type pitfall confirmed by reading GROQ projection

**Research date:** 2026-03-29
**Valid until:** 2026-04-28 (stable tech; no fast-moving dependencies)
