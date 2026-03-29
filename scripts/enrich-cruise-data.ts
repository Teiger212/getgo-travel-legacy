/**
 * Cruise Data Enrichment Script
 *
 * 3-step pipeline that re-scrapes all vietnamescape cruise pages via Jina Reader,
 * extracts structured fields (star rating, launch year, cabin count, cabin details)
 * via Gemini Flash, and patches existing Sanity documents using client.patch().
 *
 * NEVER uses createOrReplace() — only client.patch().set().commit() to preserve
 * existing cruise data (names, descriptions, itineraries, etc.).
 *
 * Usage:
 *   pnpm exec tsx scripts/enrich-cruise-data.ts --step scrape    # Step 1: scrape
 *   pnpm exec tsx scripts/enrich-cruise-data.ts --step enrich    # Step 2: LLM enrichment
 *   pnpm exec tsx scripts/enrich-cruise-data.ts --step patch     # Step 3: patch Sanity
 *   pnpm exec tsx scripts/enrich-cruise-data.ts --step all       # All 3 steps
 *   pnpm exec tsx scripts/enrich-cruise-data.ts --step patch --dataset production --confirm
 *   pnpm exec tsx scripts/enrich-cruise-data.ts --step all --dry-run
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- Config ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const CRUISE_URLS_PATH = resolve(OUT_DIR, "cruise-urls.txt")
const ENRICHMENT_PATH = resolve(OUT_DIR, "cruise-enrichment.json")

const JINA_BASE = "https://r.jina.ai"
const REQUEST_DELAY_MS = 3000
const REQUEST_TIMEOUT_MS = 30_000
const LLM_DELAY_MS = 500

// Listing pages to re-scrape for URL discovery
const LISTING_PAGES = [
  "https://www.vietnamescapetours.com/cruise/halong-bay-cruises",
]

mkdirSync(OUT_DIR, { recursive: true })

// --- CLI args ---

const args = process.argv.slice(2)
const stepIdx = args.indexOf("--step")
const step = stepIdx >= 0 ? args[stepIdx + 1] : undefined
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "staging"
const confirmed = args.includes("--confirm")

const VALID_STEPS = ["scrape", "enrich", "patch", "all"]

if (!step) {
  console.error(
    "Usage: pnpm exec tsx scripts/enrich-cruise-data.ts --step <scrape|enrich|patch|all> [--dry-run] [--dataset staging|production] [--confirm]",
  )
  process.exit(1)
}

if (!VALID_STEPS.includes(step)) {
  console.error(`Invalid step: ${step}. Must be one of: ${VALID_STEPS.join(", ")}`)
  process.exit(1)
}

if (dataset === "production" && !confirmed) {
  console.error("WARNING: You specified --dataset production. Pass --confirm to proceed.")
  process.exit(1)
}

// --- Types ---

interface EnrichmentResult {
  slug: string
  sourceUrl: string
  markdown: string | null
  scrapedAt: string | null
  enriched: EnrichedFields | null
  enrichedAt: string | null
}

interface EnrichedFields {
  rating: number | null
  launchYear: number | null
  cabinCount: number | null
  cabins: EnrichedCabin[]
}

interface EnrichedCabin {
  name: string
  bedType: string | null
  viewType: string | null
  hasBalcony: boolean | null
  maxOccupancy: number | null
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity query returns dynamic structure
type SanityRecord = Record<string, any>

// --- Content normalization ---

function normalizeContent(text: string | undefined | null): string {
  if (!text) return ""
  return text
    .replace(/\bHalong\b/g, "Ha Long")
    .replace(/\bhalong\b/g, "ha long")
    .replace(/\bHALONG\b/g, "HA LONG")
    .replace(/\btourists\b/gi, "travelers")
    .replace(/\btourist\b/gi, "traveler")
    .replace(/\bcustomers\b/gi, "guests")
    .replace(/\bcustomer\b/gi, "guest")
}

// --- Slug extraction ---

function extractSlugFromUrl(url: string): string {
  try {
    const parsed = new URL(url)
    const parts = parsed.pathname
      .replace(/\/$/, "")
      .replace(/\.html$/, "")
      .split("/")
      .filter(Boolean)
    return parts[parts.length - 1] || url
  } catch {
    return url
  }
}

// --- Category/listing page detection ---

const CRUISE_CATEGORY_PATTERNS = [
  /\/cruise\/?$/,
  /\/cruise\/halong-bay-cruises\/?$/,
  /\/cruise\/lan-ha-bay-cruises\/?$/,
  /\/cruise\/bai-tu-long-bay-cruises\/?$/,
  /\/cruise\/[^/]+-cruises\/?$/,
  /\/cruise\/halong-bay-luxury-cruises\/?$/,
  /\/cruise\/halong-bay-honeymoon-cruises\/?$/,
  /\/page\/\d+/,
  /\?/,
]

function isCruiseCategoryPage(url: string): boolean {
  try {
    const path = new URL(url).pathname
    return CRUISE_CATEGORY_PATTERNS.some((pattern) => pattern.test(path))
  } catch {
    return false
  }
}

// --- Sanity client factory ---

function makeSanityClient(targetDataset: string) {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const apiToken = process.env.SANITY_API_TOKEN

  if (!projectId) {
    console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
    process.exit(1)
  }
  if (!apiToken) {
    console.error("Missing SANITY_API_TOKEN in .env.local")
    process.exit(1)
  }

  return createClient({
    projectId,
    dataset: targetDataset,
    apiVersion: "2024-01-01",
    token: apiToken,
    useCdn: false,
  })
}

// --- Delay helper ---

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

// --- Jina fetch with retry ---

async function fetchJinaMarkdown(url: string): Promise<string | null> {
  const jinaUrl = `${JINA_BASE}/${url}`

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

      const response = await fetch(jinaUrl, {
        signal: controller.signal,
      })

      clearTimeout(timeout)

      if (!response.ok) {
        console.warn(`    HTTP ${response.status} for ${url} (attempt ${attempt + 1})`)
        if (attempt === 0) {
          await delay(1000)
          continue
        }
        return null
      }

      return await response.text()
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.warn(`    Fetch error for ${url}: ${msg} (attempt ${attempt + 1})`)
      if (attempt === 0) {
        await delay(1000)
        continue
      }
      return null
    }
  }
  return null
}

// --- Load/save enrichment data ---

function loadEnrichmentData(): EnrichmentResult[] {
  if (!existsSync(ENRICHMENT_PATH)) return []
  const data = JSON.parse(readFileSync(ENRICHMENT_PATH, "utf-8"))
  return data.results ?? []
}

function saveEnrichmentData(results: EnrichmentResult[]): void {
  writeFileSync(
    ENRICHMENT_PATH,
    JSON.stringify({ updatedAt: new Date().toISOString(), results }, null, 2),
  )
}

// --- Step 1: Scrape cruise URLs via Jina Reader ---

async function stepScrape(): Promise<void> {
  console.log("=== Step 1: Scrape Cruise Pages via Jina Reader ===\n")

  // Load existing URLs from cruise-urls.txt
  let fileUrls: string[] = []
  if (existsSync(CRUISE_URLS_PATH)) {
    const content = readFileSync(CRUISE_URLS_PATH, "utf-8")
    fileUrls = content
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith("#"))
    console.log(`Loaded ${fileUrls.length} URLs from cruise-urls.txt`)
  } else {
    console.warn(`  cruise-urls.txt not found at ${CRUISE_URLS_PATH}`)
  }

  // Discover additional URLs from listing pages via Jina
  const discoveredUrls: string[] = []
  console.log(`\nDiscovering URLs from ${LISTING_PAGES.length} listing page(s)...`)
  for (const listingUrl of LISTING_PAGES) {
    console.log(`  Fetching listing: ${listingUrl}`)
    const markdown = await fetchJinaMarkdown(listingUrl)
    if (!markdown) {
      console.warn("  FAILED to fetch listing page")
    } else {
      // Extract cruise detail URLs from markdown
      const urlRegex = /https?:\/\/www\.vietnamescapetours\.com\/cruise\/[^\s)"]+\.html/g
      const matches = markdown.match(urlRegex) ?? []
      const newUrls = matches.filter(
        (url) => !isCruiseCategoryPage(url) && !fileUrls.includes(url),
      )
      console.log(
        `  Found ${matches.length} cruise URLs, ${newUrls.length} new (not in cruise-urls.txt)`,
      )
      discoveredUrls.push(...newUrls)
    }
    await delay(REQUEST_DELAY_MS)
  }

  // Combine and deduplicate by slug
  const allUrls = [...fileUrls, ...discoveredUrls]
  const slugToUrl = new Map<string, string>()
  for (const url of allUrls) {
    const slug = extractSlugFromUrl(url)
    if (!slugToUrl.has(slug)) {
      slugToUrl.set(slug, url)
    }
  }

  console.log(
    `\nTotal unique cruise URLs: ${slugToUrl.size} (${fileUrls.length} from file + ${discoveredUrls.length} newly discovered)`,
  )

  if (dryRun) {
    console.log("\n--- DRY RUN: Would scrape these URLs ---")
    for (const [slug, url] of Array.from(slugToUrl.entries()).slice(0, 5)) {
      console.log(`  ${slug}: ${url}`)
    }
    if (slugToUrl.size > 5) console.log(`  ... and ${slugToUrl.size - 5} more`)
    console.log("\nDry run complete. No requests made.")
    return
  }

  // Load existing scrapes for resume support
  let results = loadEnrichmentData()
  const existingSlugs = new Set(results.map((r) => r.slug))
  const remaining = Array.from(slugToUrl.entries()).filter(([slug]) => !existingSlugs.has(slug))

  console.log(
    `Scraping ${remaining.length} remaining (${existingSlugs.size} already scraped, skipping)...\n`,
  )

  let successful = 0
  let failed = 0

  for (let i = 0; i < remaining.length; i++) {
    const [slug, url] = remaining[i]
    process.stdout.write(`  [${i + 1}/${remaining.length}] ${slug}... `)

    const markdown = await fetchJinaMarkdown(url)

    if (!markdown) {
      console.log("FAILED")
      failed++
      results.push({
        slug,
        sourceUrl: url,
        markdown: null,
        scrapedAt: new Date().toISOString(),
        enriched: null,
        enrichedAt: null,
      })
    } else {
      const normalized = normalizeContent(markdown)
      console.log(`OK (${normalized.length} chars)`)
      successful++
      results.push({
        slug,
        sourceUrl: url,
        markdown: normalized,
        scrapedAt: new Date().toISOString(),
        enriched: null,
        enrichedAt: null,
      })
    }

    // Save after each scrape (resume-safe)
    saveEnrichmentData(results)

    if (i < remaining.length - 1) {
      await delay(REQUEST_DELAY_MS)
    }
  }

  console.log(`\n=== Scrape Complete ===`)
  console.log(`Successful: ${successful + existingSlugs.size}`)
  console.log(`Failed: ${failed}`)
  console.log(`Output: ${ENRICHMENT_PATH}`)
}

// --- Step 2: LLM enrichment via Gemini Flash ---

async function stepEnrich(): Promise<void> {
  console.log("=== Step 2: LLM Enrichment via Gemini Flash ===\n")

  let results = loadEnrichmentData()

  if (results.length === 0) {
    console.error("No scrape data found. Run --step scrape first.")
    process.exit(1)
  }

  if (dryRun) {
    console.log("--- DRY RUN: Would enrich these entries ---")
    const toEnrich = results.filter((r) => r.markdown && !r.enriched)
    for (const r of toEnrich.slice(0, 5)) {
      console.log(`  ${r.slug} (${r.markdown?.length ?? 0} chars)`)
    }
    if (toEnrich.length > 5) console.log(`  ... and ${toEnrich.length - 5} more`)
    console.log("\nDry run complete. No LLM calls made.")
    return
  }

  const apiKey = process.env.GOOGLE_API_KEY
  if (!apiKey) {
    console.error("Missing GOOGLE_API_KEY in .env.local")
    process.exit(1)
  }

  const { GoogleGenAI } = await import("@google/genai")
  const ai = new GoogleGenAI({ apiKey })

  const remaining = results.filter((r) => r.markdown && !r.enriched)

  console.log(
    `Found ${results.length} total scrapes, ${remaining.length} need enrichment (${results.length - remaining.length} already enriched or no markdown)\n`,
  )

  let successful = 0
  let failed = 0

  for (let i = 0; i < remaining.length; i++) {
    const item = remaining[i]
    process.stdout.write(`  [${i + 1}/${remaining.length}] ${item.slug}... `)

    const markdown = item.markdown!
    const truncatedMarkdown = markdown.slice(0, 8000)

    const prompt = `Extract cruise ship data from this Vietnam travel page. Return JSON:
{
  "rating": <integer 1-5 from star symbols (count them) or "X-star" text, null if absent>,
  "launchYear": <integer year ship was built, 1990-2030, null if absent>,
  "cabinCount": <total cabin count integer, null if absent>,
  "cabins": [
    {
      "name": "<cabin type name>",
      "bedType": "<bed configuration description or null>",
      "viewType": "<view type description or null>",
      "hasBalcony": <true | false | null>,
      "maxOccupancy": <integer or null>
    }
  ]
}

Rules: Do not guess. Use null when data is not explicitly on the page. Count star symbols literally for rating.

Page content (first 8000 chars):
${truncatedMarkdown}`

    try {
      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        config: {
          systemInstruction:
            "You are a data extraction assistant. Return ONLY valid JSON, no markdown code blocks, no explanation.",
        },
        contents: prompt,
      })

      const responseText = (result.text ?? "").trim()

      // Strip markdown code block if present
      const cleanJson = responseText
        .replace(/^```(?:json)?\n?/i, "")
        .replace(/\n?```$/i, "")
        .trim()

      const extracted = JSON.parse(cleanJson)

      // Validate rating: integer 1-5
      const rating =
        typeof extracted.rating === "number" &&
        Number.isInteger(extracted.rating) &&
        extracted.rating >= 1 &&
        extracted.rating <= 5
          ? extracted.rating
          : null

      // Validate launchYear: 1990-2030
      const launchYear =
        typeof extracted.launchYear === "number" &&
        extracted.launchYear >= 1990 &&
        extracted.launchYear <= 2030
          ? extracted.launchYear
          : null

      // Validate cabinCount: positive integer
      const cabinCount =
        typeof extracted.cabinCount === "number" &&
        extracted.cabinCount > 0 &&
        extracted.cabinCount < 1000
          ? extracted.cabinCount
          : null

      // Validate cabin array
      const cabins: EnrichedCabin[] = Array.isArray(extracted.cabins)
        ? extracted.cabins
            .filter(
              (c: unknown) =>
                typeof c === "object" &&
                c !== null &&
                typeof (c as EnrichedCabin).name === "string",
            )
            .map((c: EnrichedCabin) => ({
              name: String(c.name || "").trim(),
              bedType: typeof c.bedType === "string" ? c.bedType : null,
              viewType: typeof c.viewType === "string" ? c.viewType : null,
              hasBalcony: typeof c.hasBalcony === "boolean" ? c.hasBalcony : null,
              maxOccupancy:
                typeof c.maxOccupancy === "number" && c.maxOccupancy > 0
                  ? c.maxOccupancy
                  : null,
            }))
        : []

      // Update result in-place (preserve markdown)
      const idx = results.findIndex((r) => r.slug === item.slug)
      if (idx >= 0) {
        results[idx].enriched = { rating, launchYear, cabinCount, cabins }
        results[idx].enrichedAt = new Date().toISOString()
      }

      console.log(
        `OK (rating: ${rating ?? "null"}, year: ${launchYear ?? "null"}, cabins: ${cabinCount ?? "null"}, cabin types: ${cabins.length})`,
      )
      successful++
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.warn(`FAILED: ${msg}`)
      failed++
    }

    // Save after each item (resume-safe)
    saveEnrichmentData(results)

    if (i < remaining.length - 1) {
      await delay(LLM_DELAY_MS)
    }
  }

  // Re-load fresh results for summary
  results = loadEnrichmentData()
  const withRating = results.filter((r) => r.enriched?.rating != null).length
  const withYear = results.filter((r) => r.enriched?.launchYear != null).length
  const withCabinCount = results.filter((r) => r.enriched?.cabinCount != null).length
  const allNull = results.filter(
    (r) =>
      r.enriched != null &&
      r.enriched.rating == null &&
      r.enriched.launchYear == null &&
      r.enriched.cabinCount == null,
  )

  console.log(`\n=== Enrichment Complete ===`)
  console.log(`Successful: ${successful}`)
  console.log(`Failed: ${failed}`)
  console.log(`\n--- Field Coverage Summary ---`)
  console.log(`rating:     ${withRating}/${results.length} cruises`)
  console.log(`launchYear: ${withYear}/${results.length} cruises`)
  console.log(`cabinCount: ${withCabinCount}/${results.length} cruises`)

  if (allNull.length > 0) {
    console.log(
      `\n--- Candidates for Playwright fallback (all 3 header fields null after LLM): ---`,
    )
    for (const r of allNull) {
      console.log(`  ${r.slug}`)
    }
    console.log(
      `  Note: These ${allNull.length} cruises may have JS-rendered structured data that Jina missed.`,
    )
    console.log(`  Consider Playwright evaluate() fallback per D-13.`)
  }
}

// --- Step 3: Patch Sanity documents ---

async function stepPatch(): Promise<void> {
  console.log(
    `=== Step 3: Patch Sanity Documents (dataset: ${dataset}${dryRun ? ", DRY RUN" : ""}) ===\n`,
  )

  const results = loadEnrichmentData()
  const enrichedResults = results.filter((r) => r.enriched != null)

  if (enrichedResults.length === 0) {
    console.error("No enriched data found. Run --step enrich first.")
    process.exit(1)
  }

  console.log(`Found ${enrichedResults.length} enriched results to patch\n`)

  if (dryRun) {
    console.log("--- DRY RUN: Would patch these Sanity documents ---")
    for (const r of enrichedResults.slice(0, 5)) {
      const id = `imported-cruise-${r.slug} (or imported-cruise-vietnamescape-${r.slug})`
      console.log(`  Parent: ${id}`)
      console.log(
        `    rating=${r.enriched?.rating ?? "null"}, launchYear=${r.enriched?.launchYear ?? "null"}, cabinCount=${r.enriched?.cabinCount ?? "null"}`,
      )
      console.log(`    cabin types: ${r.enriched?.cabins?.length ?? 0}`)
    }
    if (enrichedResults.length > 5) console.log(`  ... and ${enrichedResults.length - 5} more`)
    console.log("\nDry run complete. No Sanity writes made.")
    return
  }

  const client = makeSanityClient(dataset)

  let parentPatched = 0
  let parentSkipped = 0
  let translationPatched = 0
  let translationSkipped = 0
  let errors = 0

  for (const result of enrichedResults) {
    const enriched = result.enriched!

    // Per D-20: only patch vietnamescape cruises. The 34 original cruise scrapes were
    // imported with ID format `imported-cruise-{slug}` (no source prefix). The 8 that
    // were migrated from cruise-tours use `imported-cruise-vietnamescape-{slug}`.
    // Try both ID formats to find the actual document.
    const candidateIds = [
      `imported-cruise-${result.slug}`,
      `imported-cruise-vietnamescape-${result.slug}`,
    ]

    // Resolve the actual parent ID by checking which one exists in Sanity
    let parentId: string | null = null
    for (const candidateId of candidateIds) {
      const exists: boolean = await client
        .fetch(`defined(*[_id == $id][0]._id)`, { id: candidateId })
        .catch(() => false)
      if (exists) {
        parentId = candidateId
        break
      }
    }

    if (!parentId) {
      console.warn(`  SKIP: No Sanity doc found for slug "${result.slug}" (tried: ${candidateIds.join(", ")})`)
      parentSkipped++
      translationSkipped++
      continue
    }

    // Build the partial update for cruise parent
    const parentPatch: Record<string, number> = {}
    if (enriched.rating != null) parentPatch.rating = enriched.rating
    if (enriched.launchYear != null) parentPatch.launchYear = enriched.launchYear
    if (enriched.cabinCount != null) parentPatch.cabinCount = enriched.cabinCount

    if (Object.keys(parentPatch).length > 0) {
      try {
        await client.patch(parentId).set(parentPatch).commit()
        parentPatched++
        console.log(
          `  Patched parent: ${parentId} (${Object.keys(parentPatch).join(", ")})`,
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(`  ERROR patching parent ${parentId}: ${msg}`)
        errors++
      }
    } else {
      parentSkipped++
    }

    // Patch cruiseTranslation cabinTypes if we have cabin enrichment data
    if (enriched.cabins && enriched.cabins.length > 0) {
      try {
        // Fetch existing translation doc with full cabin data
        const existing: SanityRecord | null = await client.fetch(
          `*[_type == "cruiseTranslation" && cruise._ref == $ref && language == "en"][0]{
            _id,
            cabinTypes[]{ _key, _type, name, bedType, viewType, hasBalcony, maxOccupancy }
          }`,
          { ref: parentId },
        )

        if (!existing?._id || !existing?.cabinTypes) {
          translationSkipped++
          continue
        }

        let matchCount = 0
        let unmatchedCount = 0

        const updated = (existing.cabinTypes as SanityRecord[]).map((cabin: SanityRecord) => {
          const match = enriched.cabins.find(
            (c) =>
              c.name.toLowerCase().trim() === ((cabin.name as string) ?? "").toLowerCase().trim(),
          )
          if (!match) {
            // Try partial match (substring) as fallback
            const partialMatch = enriched.cabins.find(
              (c) =>
                c.name.toLowerCase().trim().includes(((cabin.name as string) ?? "").toLowerCase().trim()) ||
                ((cabin.name as string) ?? "")
                  .toLowerCase()
                  .trim()
                  .includes(c.name.toLowerCase().trim()),
            )
            if (!partialMatch) {
              unmatchedCount++
              return cabin
            }
            matchCount++
            return {
              ...cabin,
              ...(partialMatch.bedType != null &&
                cabin.bedType == null && { bedType: partialMatch.bedType }),
              ...(partialMatch.viewType != null &&
                cabin.viewType == null && { viewType: partialMatch.viewType }),
              ...(partialMatch.hasBalcony != null &&
                cabin.hasBalcony == null && { hasBalcony: partialMatch.hasBalcony }),
              ...(partialMatch.maxOccupancy != null &&
                cabin.maxOccupancy == null && { maxOccupancy: partialMatch.maxOccupancy }),
            }
          }
          matchCount++
          return {
            ...cabin,
            // Only overwrite if enriched value is non-null AND existing is null/undefined (preserve existing data)
            ...(match.bedType != null && cabin.bedType == null && { bedType: match.bedType }),
            ...(match.viewType != null && cabin.viewType == null && { viewType: match.viewType }),
            ...(match.hasBalcony != null &&
              cabin.hasBalcony == null && { hasBalcony: match.hasBalcony }),
            ...(match.maxOccupancy != null &&
              cabin.maxOccupancy == null && { maxOccupancy: match.maxOccupancy }),
          }
        })

        if (unmatchedCount > 0) {
          console.warn(
            `  WARN: ${unmatchedCount} unmatched cabin(s) for ${result.slug} (${matchCount} matched)`,
          )
        }

        await client.patch(existing._id).set({ cabinTypes: updated }).commit()
        translationPatched++
        console.log(
          `  Patched translation: ${existing._id} (${matchCount} cabin matches, ${unmatchedCount} unmatched)`,
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(`  ERROR patching translation for ${result.slug}: ${msg}`)
        errors++
      }
    } else {
      translationSkipped++
    }
  }

  // Post-patch validation
  console.log("\n=== Post-patch Validation ===")
  console.log("Querying Sanity for enrichment summary...\n")

  try {
    // Query for all vietnamescape cruises (both ID formats):
    // - imported-cruise-{slug} (original 34 from transform-to-sanity.ts)
    // - imported-cruise-vietnamescape-{slug} (8 migrated from cruise-tours)
    // Exclude indochina cruises (imported-cruise-indochina-*)
    const allVietnamescapeCruises: SanityRecord[] = await client.fetch(
      `*[_type == "cruise" && (
        (string::startsWith(_id, "imported-cruise-") && !string::startsWith(_id, "imported-cruise-indochina-") && !string::startsWith(_id, "imported-cruise-vietnamescape-"))
        || string::startsWith(_id, "imported-cruise-vietnamescape-")
      )]{
        _id,
        rating,
        launchYear,
        cabinCount
      }`,
    )

    const total = allVietnamescapeCruises.length
    const withRating = allVietnamescapeCruises.filter((c) => c.rating != null).length
    const withYear = allVietnamescapeCruises.filter((c) => c.launchYear != null).length
    const withCount = allVietnamescapeCruises.filter((c) => c.cabinCount != null).length

    console.log(`Vietnamescape cruises in Sanity: ${total}`)
    console.log(`  rating populated:     ${withRating}/${total}`)
    console.log(`  launchYear populated: ${withYear}/${total}`)
    console.log(`  cabinCount populated: ${withCount}/${total}`)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`  ERROR running post-patch validation: ${msg}`)
  }

  console.log("\n=== Patch Complete ===")
  console.log(`Parent docs patched:      ${parentPatched}`)
  console.log(`Parent docs skipped:      ${parentSkipped} (no enriched header fields)`)
  console.log(`Translation docs patched: ${translationPatched}`)
  console.log(`Translation docs skipped: ${translationSkipped} (no cabin enrichment or no match)`)
  console.log(`Errors:                   ${errors}`)
}

// --- Main ---

async function main(): Promise<void> {
  console.log("=== Cruise Data Enrichment Pipeline ===\n")
  console.log(`Dataset: ${dataset}`)
  console.log(`Step:    ${step}`)
  if (dryRun) console.log("Mode:    DRY RUN")
  console.log()

  if (step === "scrape" || step === "all") {
    await stepScrape()
    console.log()
  }

  if (step === "enrich" || step === "all") {
    await stepEnrich()
    console.log()
  }

  if (step === "patch" || step === "all") {
    await stepPatch()
    console.log()
  }

  console.log("=== Pipeline Complete ===")
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
