/**
 * Cruise Data Enrichment Script
 *
 * 2-step pipeline:
 *   1. Extract structured data from vietnamescape cruise pages via Playwright evaluate
 *   2. Patch existing Sanity documents using client.patch()
 *
 * Playwright extracts directly from the DOM — no LLM needed. The vietnamescape
 * cruise pages render cabin specs (bed type, view, balcony, occupancy) as static HTML
 * with FontAwesome icons (.fa-star, .fa-eye, .fa-bed, .fa-user, .fa-retweet).
 *
 * NEVER uses createOrReplace() — only client.patch().set().commit() to preserve
 * existing cruise data (names, descriptions, itineraries, etc.).
 *
 * Usage:
 *   pnpm exec tsx scripts/enrich-cruise-data.ts --step extract     # Step 1: Playwright extraction
 *   pnpm exec tsx scripts/enrich-cruise-data.ts --step patch       # Step 2: patch Sanity
 *   pnpm exec tsx scripts/enrich-cruise-data.ts --step all         # Both steps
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

const PAGE_LOAD_DELAY_MS = 2000
const PAGE_TIMEOUT_MS = 30_000

// Listing pages for URL discovery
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

const VALID_STEPS = ["extract", "patch", "all"]

if (!step) {
  console.error(
    "Usage: pnpm exec tsx scripts/enrich-cruise-data.ts --step <extract|patch|all> [--dry-run] [--dataset staging|production] [--confirm]",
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
  enriched: EnrichedFields | null
  extractedAt: string | null
}

interface EnrichedFields {
  rating: number | null
  launchYear: number | null
  cabinCount: number | null
  cabins: EnrichedCabin[]
  amenities: Record<string, string[]>
  overview: string | null
}

interface EnrichedCabin {
  name: string
  bedType: string | null
  viewType: string | null
  hasBalcony: boolean | null
  maxOccupancy: number | null
  size: number | null
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity query returns dynamic structure
type SanityRecord = Record<string, any>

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

// --- Playwright extraction function (runs in browser context) ---

/**
 * This function is serialized and executed inside the browser via page.evaluate().
 * It extracts all structured cruise data from the vietnamescape DOM.
 */
function extractCruiseDataFromDOM(): EnrichedFields {
  // --- Star rating: count .fa-star icons in the header area ---
  const starContainer = document.querySelector(".fa-star")?.closest("div, span, p, ul")
  const starCount = starContainer ? starContainer.querySelectorAll(".fa-star").length : 0
  const rating = starCount >= 1 && starCount <= 5 ? starCount : null

  // --- Launch year: "Launched in YYYY" pattern ---
  const bodyText = document.body.innerText
  const launchMatch = bodyText.match(/Launch(?:ed)?\s+(?:in\s+)?(\d{4})/i)
  const launchYear = launchMatch ? parseInt(launchMatch[1]) : null

  // --- Cabin count: "NN cabin" pattern ---
  const cabinCountMatch = bodyText.match(/(\d+)\s*cabin/i)
  const cabinCount = cabinCountMatch ? parseInt(cabinCountMatch[1]) : null

  // --- Room types: extract from .detail-info elements ---
  const detailInfos = document.querySelectorAll<HTMLElement>(".detail-info")
  const cabins: EnrichedCabin[] = []
  const seen = new Set<string>()

  for (const di of detailInfos) {
    const row = di.closest(".row")
    if (!row) continue

    // Room name from modal link (skip "More Info" links)
    const links = di.querySelectorAll('a[data-toggle="modal"]')
    let name: string | null = null
    for (const l of links) {
      const t = (l.textContent || "").trim()
      if (t && t !== "More Info" && t !== "More info") {
        name = t
        break
      }
    }
    if (!name || seen.has(name)) continue
    seen.add(name)

    const text = di.innerText

    // Balcony badge
    const hasBalcony = text.toLowerCase().includes("balcony")

    // View type (text next to .fa-eye icon)
    const viewEl = di.querySelector(".fa-eye")
    const viewType = viewEl?.parentElement?.textContent?.trim() || null

    // Bed type (text next to .fa-bed icon)
    const bedEl = di.querySelector(".fa-bed")
    const bedType = bedEl?.parentElement?.textContent?.trim() || null

    // Room size (text next to .fa-retweet icon, e.g. "40 m²")
    const sizeEl = di.querySelector(".fa-retweet")
    const sizeText = sizeEl?.parentElement?.textContent?.trim() || ""
    const sizeMatch = sizeText.match(/(\d+)\s*m²/)
    const size = sizeMatch ? parseInt(sizeMatch[1]) : null

    // Max occupancy: count .fa-user icons in sibling .col-md-2 within same .row
    const personIcons = row.querySelectorAll(".col-md-2 .fa-user")
    const maxOccupancy = personIcons.length > 0 ? personIcons.length : null

    cabins.push({ name, hasBalcony, viewType, bedType, size, maxOccupancy })
  }

  // --- Ship amenities: h4 category headings under Overview tab ---
  const amenityCategories = [
    "Languages spoken",
    "Internet access",
    "Things to do",
    "Dining, drinking",
    "Services and conveniences",
    "For the kids",
    "Access",
    "Getting around",
    "Available in all rooms",
  ]

  const amenities: Record<string, string[]> = {}
  const allH4s = document.querySelectorAll("h4")

  for (const h4 of allH4s) {
    const title = (h4.textContent || "").trim()
    const matched = amenityCategories.find((c) => title.startsWith(c))
    if (!matched) continue

    const items: string[] = []
    let el = h4.nextElementSibling
    while (el && el.tagName !== "H4" && el.tagName !== "H3") {
      const children = el.querySelectorAll("div, span, li, p")
      if (children.length > 0) {
        for (const child of children) {
          const t = (child as HTMLElement).textContent?.trim()
          if (t && t.length > 1 && t.length < 100) items.push(t)
        }
      } else {
        const lines = ((el as HTMLElement).textContent || "")
          .split("\n")
          .map((l: string) => l.trim())
          .filter((l: string) => l.length > 1 && l.length < 100)
        items.push(...lines)
      }
      el = el.nextElementSibling
    }

    amenities[title] = [...new Set(items)]
  }

  // --- Overview text from Overview tab ---
  const overviewH3 = Array.from(document.querySelectorAll("h3")).find(
    (h) => h.textContent?.trim() === "Overview",
  )
  let overview: string | null = null
  if (overviewH3) {
    let container = overviewH3.parentElement
    for (let i = 0; i < 3; i++) {
      if (!container) break
      const ps = container.querySelectorAll("p")
      if (ps.length > 2) {
        overview = Array.from(ps)
          .map((p) => (p as HTMLElement).textContent?.trim())
          .filter(Boolean)
          .join("\n\n")
        break
      }
      container = container.parentElement
    }
  }

  return { rating, launchYear, cabinCount, cabins, amenities, overview }
}

// --- Step 1: Extract data via Playwright ---

async function stepExtract(): Promise<void> {
  console.log("=== Step 1: Extract Cruise Data via Playwright ===\n")

  // Load URLs from cruise-urls.txt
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

  // Deduplicate by slug
  const slugToUrl = new Map<string, string>()
  for (const url of fileUrls) {
    if (isCruiseCategoryPage(url)) continue
    const slug = extractSlugFromUrl(url)
    if (!slugToUrl.has(slug)) {
      slugToUrl.set(slug, url)
    }
  }

  console.log(`Total unique cruise URLs: ${slugToUrl.size}\n`)

  if (dryRun) {
    console.log("--- DRY RUN: Would extract from these URLs ---")
    for (const [slug, url] of Array.from(slugToUrl.entries()).slice(0, 5)) {
      console.log(`  ${slug}: ${url}`)
    }
    if (slugToUrl.size > 5) console.log(`  ... and ${slugToUrl.size - 5} more`)
    console.log("\nDry run complete. No browser launched.")
    return
  }

  // Load existing results for resume support
  let results = loadEnrichmentData()
  const existingSlugs = new Set(
    results.filter((r) => r.enriched != null).map((r) => r.slug),
  )
  const remaining = Array.from(slugToUrl.entries()).filter(
    ([slug]) => !existingSlugs.has(slug),
  )

  console.log(
    `Extracting ${remaining.length} remaining (${existingSlugs.size} already done, skipping)...\n`,
  )

  if (remaining.length === 0) {
    console.log("All cruises already extracted. Nothing to do.")
    return
  }

  // Launch Playwright
  const { chromium } = await import("@playwright/test")
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()

  let successful = 0
  let failed = 0

  try {
    for (let i = 0; i < remaining.length; i++) {
      const [slug, url] = remaining[i]
      process.stdout.write(`  [${i + 1}/${remaining.length}] ${slug}... `)

      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: PAGE_TIMEOUT_MS })
        // Wait for room section to render
        await page.waitForSelector(".detail-info", { timeout: 5000 }).catch(() => {})

        const enriched = await page.evaluate(extractCruiseDataFromDOM)

        // Validate extracted data
        const validRating =
          enriched.rating != null && enriched.rating >= 1 && enriched.rating <= 5
            ? enriched.rating
            : null
        const validYear =
          enriched.launchYear != null &&
          enriched.launchYear >= 1990 &&
          enriched.launchYear <= 2030
            ? enriched.launchYear
            : null
        const validCabinCount =
          enriched.cabinCount != null && enriched.cabinCount > 0 && enriched.cabinCount < 1000
            ? enriched.cabinCount
            : null

        const validated: EnrichedFields = {
          rating: validRating,
          launchYear: validYear,
          cabinCount: validCabinCount,
          cabins: enriched.cabins,
          amenities: enriched.amenities,
          overview: enriched.overview,
        }

        // Update or add result
        const existingIdx = results.findIndex((r) => r.slug === slug)
        const entry: EnrichmentResult = {
          slug,
          sourceUrl: url,
          enriched: validated,
          extractedAt: new Date().toISOString(),
        }
        if (existingIdx >= 0) {
          results[existingIdx] = entry
        } else {
          results.push(entry)
        }

        console.log(
          `OK (rating: ${validRating ?? "-"}, year: ${validYear ?? "-"}, cabins: ${validCabinCount ?? "-"}, types: ${enriched.cabins.length})`,
        )
        successful++
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.log(`FAILED: ${msg}`)
        failed++

        // Still record the failure
        const existingIdx = results.findIndex((r) => r.slug === slug)
        const entry: EnrichmentResult = {
          slug,
          sourceUrl: url,
          enriched: null,
          extractedAt: new Date().toISOString(),
        }
        if (existingIdx >= 0) {
          results[existingIdx] = entry
        } else {
          results.push(entry)
        }
      }

      // Save after each page (resume-safe)
      saveEnrichmentData(results)

      if (i < remaining.length - 1) {
        await delay(PAGE_LOAD_DELAY_MS)
      }
    }
  } finally {
    await browser.close()
  }

  // Summary
  results = loadEnrichmentData()
  const withRating = results.filter((r) => r.enriched?.rating != null).length
  const withYear = results.filter((r) => r.enriched?.launchYear != null).length
  const withCabinCount = results.filter((r) => r.enriched?.cabinCount != null).length
  const withCabinTypes = results.filter((r) => (r.enriched?.cabins?.length ?? 0) > 0).length

  console.log(`\n=== Extraction Complete ===`)
  console.log(`Successful: ${successful}`)
  console.log(`Failed: ${failed}`)
  console.log(`\n--- Field Coverage ---`)
  console.log(`rating:      ${withRating}/${results.length}`)
  console.log(`launchYear:  ${withYear}/${results.length}`)
  console.log(`cabinCount:  ${withCabinCount}/${results.length}`)
  console.log(`cabin types: ${withCabinTypes}/${results.length}`)
  console.log(`Output: ${ENRICHMENT_PATH}`)
}

// --- Step 2: Patch Sanity documents ---

async function stepPatch(): Promise<void> {
  console.log(
    `=== Step 2: Patch Sanity Documents (dataset: ${dataset}${dryRun ? ", DRY RUN" : ""}) ===\n`,
  )

  const results = loadEnrichmentData()
  const enrichedResults = results.filter((r) => r.enriched != null)

  if (enrichedResults.length === 0) {
    console.error("No enriched data found. Run --step extract first.")
    process.exit(1)
  }

  console.log(`Found ${enrichedResults.length} enriched results to patch\n`)

  if (dryRun) {
    console.log("--- DRY RUN: Would patch these Sanity documents ---")
    for (const r of enrichedResults.slice(0, 5)) {
      const id = `imported-cruise-${r.slug}`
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

    // Try both ID formats (original imports vs migrated cruise-tours)
    const candidateIds = [
      `imported-cruise-${result.slug}`,
      `imported-cruise-vietnamescape-${result.slug}`,
    ]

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
      console.warn(
        `  SKIP: No Sanity doc found for slug "${result.slug}" (tried: ${candidateIds.join(", ")})`,
      )
      parentSkipped++
      translationSkipped++
      continue
    }

    // --- Patch cruise parent (rating, launchYear, cabinCount) ---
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

    // --- Patch cruiseTranslation (cabins, amenities, description) ---
    try {
      const existing: SanityRecord | null = await client.fetch(
        `*[_type == "cruiseTranslation" && cruise._ref == $ref && language == "en"][0]{
          _id,
          description,
          amenities,
          cabinTypes[]{ _key, _type, name, bedType, viewType, hasBalcony, maxOccupancy }
        }`,
        { ref: parentId },
      )

      if (!existing?._id) {
        console.warn(`  WARN: No English translation found for ${parentId}`)
        translationSkipped++
        continue
      }

      // biome-ignore lint/suspicious/noExplicitAny: building dynamic patch
      const translationPatch: Record<string, any> = {}
      const patchNotes: string[] = []

      // 1. Cabin types
      if (enriched.cabins && enriched.cabins.length > 0) {
        if (existing.cabinTypes && existing.cabinTypes.length > 0) {
          let matchCount = 0
          const updated = (existing.cabinTypes as SanityRecord[]).map(
            (cabin: SanityRecord) => {
              const match =
                enriched.cabins.find(
                  (c) =>
                    c.name.toLowerCase().trim() ===
                    ((cabin.name as string) ?? "").toLowerCase().trim(),
                ) ||
                enriched.cabins.find(
                  (c) =>
                    c.name
                      .toLowerCase()
                      .trim()
                      .includes(((cabin.name as string) ?? "").toLowerCase().trim()) ||
                    ((cabin.name as string) ?? "")
                      .toLowerCase()
                      .trim()
                      .includes(c.name.toLowerCase().trim()),
                )
              if (!match) return cabin
              matchCount++
              return {
                ...cabin,
                ...(match.bedType != null &&
                  cabin.bedType == null && { bedType: match.bedType }),
                ...(match.viewType != null &&
                  cabin.viewType == null && { viewType: match.viewType }),
                ...(match.hasBalcony != null &&
                  cabin.hasBalcony == null && { hasBalcony: match.hasBalcony }),
                ...(match.maxOccupancy != null &&
                  cabin.maxOccupancy == null && { maxOccupancy: match.maxOccupancy }),
              }
            },
          )
          if (matchCount > 0) {
            translationPatch.cabinTypes = updated
            patchNotes.push(`${matchCount} cabins matched`)
          }
        } else {
          translationPatch.cabinTypes = enriched.cabins.map((c, i) => ({
            _key: `enriched-cabin-${i}`,
            _type: "object",
            name: c.name,
            bedType: c.bedType,
            viewType: c.viewType,
            hasBalcony: c.hasBalcony,
            maxOccupancy: c.maxOccupancy,
          }))
          patchNotes.push(`${enriched.cabins.length} cabins inserted`)
        }
      }

      // 2. Amenities — only set if not already populated
      const amenityEntries = Object.entries(enriched.amenities || {}).filter(
        ([, items]) => items.length > 0,
      )
      if (amenityEntries.length > 0 && !existing.amenities?.length) {
        translationPatch.amenities = amenityEntries.map(([category, items], i) => ({
          _key: `amenity-${i}`,
          _type: "amenityCategory",
          category,
          items,
        }))
        patchNotes.push(`${amenityEntries.length} amenity categories`)
      }

      // 3. Description — only fill if empty
      if (enriched.overview && !existing.description) {
        translationPatch.description = enriched.overview
        patchNotes.push("description")
      }

      if (Object.keys(translationPatch).length > 0) {
        await client.patch(existing._id).set(translationPatch).commit()
        translationPatched++
        console.log(`  Patched translation: ${existing._id} (${patchNotes.join(", ")})`)
      } else {
        translationSkipped++
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`  ERROR patching translation for ${result.slug}: ${msg}`)
      errors++
    }
  }

  // Post-patch validation
  console.log("\n=== Post-patch Validation ===")
  console.log("Querying Sanity for enrichment summary...\n")

  try {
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

  if (step === "extract" || step === "all") {
    await stepExtract()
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
