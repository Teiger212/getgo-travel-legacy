/**
 * Cruise-Tour Migration Script
 *
 * Migrates 78 cruise products misclassified as Sanity tours into proper cruise documents.
 * Runs a 5-step pipeline: delete old tours → scrape → enrich via LLM → transform → import.
 *
 * Usage:
 *   pnpm exec tsx scripts/migrate-cruise-tours.ts --step delete    # Step 1: delete old tour docs
 *   pnpm exec tsx scripts/migrate-cruise-tours.ts --step scrape    # Step 2: re-scrape via Jina
 *   pnpm exec tsx scripts/migrate-cruise-tours.ts --step enrich    # Step 3: LLM extraction
 *   pnpm exec tsx scripts/migrate-cruise-tours.ts --step transform # Step 4: build NDJSON
 *   pnpm exec tsx scripts/migrate-cruise-tours.ts --step import    # Step 5: import to Sanity
 *   pnpm exec tsx scripts/migrate-cruise-tours.ts --step all       # Run all steps sequentially
 *   pnpm exec tsx scripts/migrate-cruise-tours.ts --step all --dry-run  # Validate without writes
 *   pnpm exec tsx scripts/migrate-cruise-tours.ts --step import --dataset production --confirm
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- Config ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const TOURS_FULL_PATH = resolve(OUT_DIR, "scraped-tours-full.json")
const SCRAPES_PATH = resolve(OUT_DIR, "migrated-cruise-scrapes.json")
const ENRICHED_PATH = resolve(OUT_DIR, "migrated-cruise-enriched.json")
const NDJSON_PATH = resolve(OUT_DIR, "migrated-cruises.ndjson")

const JINA_BASE = "https://r.jina.ai"
const REQUEST_DELAY_MS = 3000
const REQUEST_TIMEOUT_MS = 30_000
const LLM_DELAY_MS = 500
const BATCH_SIZE = 10
const BATCH_DELAY_MS = 200

mkdirSync(OUT_DIR, { recursive: true })

// --- CLI args ---

const args = process.argv.slice(2)
const stepIdx = args.indexOf("--step")
const step = stepIdx >= 0 ? args[stepIdx + 1] : undefined
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "staging"
const confirmed = args.includes("--confirm")

if (!step) {
  console.error(
    "Usage: pnpm exec tsx scripts/migrate-cruise-tours.ts --step <delete|scrape|enrich|transform|import|all> [--dry-run] [--dataset staging|production] [--confirm]",
  )
  process.exit(1)
}

const VALID_STEPS = ["delete", "scrape", "enrich", "transform", "import", "all"]
if (!VALID_STEPS.includes(step)) {
  console.error(`Invalid step: ${step}. Must be one of: ${VALID_STEPS.join(", ")}`)
  process.exit(1)
}

if (dataset === "production" && !confirmed) {
  console.error(
    "WARNING: You specified --dataset production. Pass --confirm to proceed.",
  )
  process.exit(1)
}

// --- Types ---

interface ScrapedTour {
  source: "indochina" | "vietnamescape"
  slug: string
  sourceUrl: string
  name: string
  price: number | null
  durationDays: number | null
  durationString: string | null
  description: string
  highlights: string[]
  includes: string[]
  excludes: string[]
  images: string[]
  itinerary: Array<{
    dayNumber: number
    title: string
    description: string
    meals?: string
    accommodation?: string
  }>
  groupSize: string | null
  rating: number | null
  reviewCount: number | null
  rawMarkdown: string | null
}

interface CruiseScrapeResult {
  slug: string
  source: string
  sourceUrl: string
  markdown: string | null
  scrapedAt: string
}

interface CabinType {
  name: string
  description: string
  price: number | null
  size: string | null
  amenities: string[]
}

interface LLMEnrichedCruise {
  slug: string
  source: string
  location: string | null
  cabinCount: number | null
  launchYear: number | null
  durationNights: number | null
  cabinTypes: CabinType[]
  guests: string | null
  duration: string | null
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity documents use dynamic structure for NDJSON output
interface SanityDoc extends Record<string, unknown> {
  _id: string
  _type: string
}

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

// --- Key generation ---

let keyCounter = 0
function makeKey(prefix: string): string {
  keyCounter++
  return `${prefix}-${keyCounter}`
}

// --- Cruise filter: identify tours that are actually cruises ---

function isCruiseLike(tour: ScrapedTour): boolean {
  return (
    (tour.name?.toLowerCase().includes("cruise") ?? false) ||
    (tour.slug?.includes("cruise") ?? false)
  )
}

// --- Location detection for cruise context ---

function detectCruiseLocation(text: string): string | null {
  const lower = text.toLowerCase()
  if (lower.includes("mekong")) return "Mekong Delta"
  if (lower.includes("lan ha")) return "Lan Ha Bay"
  if (lower.includes("bai tu long")) return "Bai Tu Long Bay"
  if (lower.includes("ha long") || lower.includes("halong")) return "Ha Long Bay"
  return null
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

// --- Step 1: Delete misclassified tour documents ---

async function stepDelete(): Promise<void> {
  console.log("=== Step 1: Delete Misclassified Tour Documents ===\n")

  const tourData = JSON.parse(readFileSync(TOURS_FULL_PATH, "utf-8"))
  const allTours: ScrapedTour[] = tourData.tours ?? []
  const cruiseTours = allTours.filter(isCruiseLike)

  console.log(`Found ${cruiseTours.length} cruise-like tours to delete`)

  if (cruiseTours.length === 0) {
    console.log("No cruise-like tours found. Nothing to delete.")
    return
  }

  // Build document IDs
  const docsToDelete: Array<{ id: string; label: string }> = []
  for (const tour of cruiseTours) {
    const parentId = `imported-tour-${tour.source}-${tour.slug}`
    const translationId = `imported-tourTranslation-${tour.source}-${tour.slug}-en`
    docsToDelete.push({ id: parentId, label: `tour:${tour.name || tour.slug}` })
    docsToDelete.push({ id: translationId, label: `tourTranslation:${tour.slug}` })
  }

  console.log(`\nTotal documents to delete: ${docsToDelete.length}`)
  console.log(`  ${cruiseTours.length} parent tour documents`)
  console.log(`  ${cruiseTours.length} translation documents`)

  if (dryRun) {
    console.log("\n--- DRY RUN: Documents that would be deleted ---")
    for (const doc of docsToDelete.slice(0, 10)) {
      console.log(`  ${doc.id}`)
    }
    if (docsToDelete.length > 10) {
      console.log(`  ... and ${docsToDelete.length - 10} more`)
    }
    console.log("\nDry run complete. No documents deleted.")
    return
  }

  const client = makeSanityClient(dataset)

  let deleted = 0
  let failed = 0

  for (let i = 0; i < docsToDelete.length; i += BATCH_SIZE) {
    const batch = docsToDelete.slice(i, i + BATCH_SIZE)
    const batchNum = Math.floor(i / BATCH_SIZE) + 1
    const totalBatches = Math.ceil(docsToDelete.length / BATCH_SIZE)

    try {
      const tx = client.transaction()
      for (const doc of batch) {
        tx.delete(doc.id)
      }
      await tx.commit({ visibility: "deferred" })
      deleted += batch.length
      console.log(
        `  Batch ${batchNum}/${totalBatches}: deleted ${batch.length} docs`,
      )
    } catch (err) {
      failed += batch.length
      console.error(`  Batch ${batchNum}/${totalBatches}: FAILED - ${err}`)
      for (const doc of batch) {
        console.error(`    - ${doc.id}`)
      }
    }

    if (i + BATCH_SIZE < docsToDelete.length) {
      await delay(BATCH_DELAY_MS)
    }
  }

  console.log(`\n=== Delete Complete ===`)
  console.log(`Deleted: ${deleted}`)
  console.log(`Failed: ${failed}`)
}

// --- Step 2: Re-scrape URLs via Jina Reader ---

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

async function stepScrape(): Promise<void> {
  console.log("=== Step 2: Re-scrape URLs via Jina Reader ===\n")

  const tourData = JSON.parse(readFileSync(TOURS_FULL_PATH, "utf-8"))
  const allTours: ScrapedTour[] = tourData.tours ?? []
  const cruiseTours = allTours.filter(isCruiseLike)

  console.log(`Found ${cruiseTours.length} cruise-like tours to scrape`)

  if (dryRun) {
    console.log("\n--- DRY RUN: Would scrape these URLs ---")
    for (const tour of cruiseTours.slice(0, 5)) {
      console.log(`  ${tour.sourceUrl}`)
    }
    if (cruiseTours.length > 5) {
      console.log(`  ... and ${cruiseTours.length - 5} more`)
    }
    console.log("\nDry run complete. No requests made.")
    return
  }

  // Resume support: load existing scrapes if present
  let existingScrapes: CruiseScrapeResult[] = []
  if (existsSync(SCRAPES_PATH)) {
    const existing = JSON.parse(readFileSync(SCRAPES_PATH, "utf-8"))
    existingScrapes = existing.scrapes ?? []
    console.log(`Resuming: ${existingScrapes.length} scrapes already done`)
  }

  const existingSlugs = new Set(existingScrapes.map((s) => `${s.source}:${s.slug}`))
  const remaining = cruiseTours.filter(
    (t) => !existingSlugs.has(`${t.source}:${t.slug}`),
  )

  console.log(`Scraping ${remaining.length} remaining URLs...\n`)

  const scrapes: CruiseScrapeResult[] = [...existingScrapes]
  let successful = 0
  let failed = 0

  for (let i = 0; i < remaining.length; i++) {
    const tour = remaining[i]
    process.stdout.write(`  [${i + 1}/${remaining.length}] ${tour.slug}... `)

    const markdown = await fetchJinaMarkdown(tour.sourceUrl)

    if (!markdown) {
      console.log("FAILED")
      failed++
    } else {
      console.log(`OK (${markdown.length} chars)`)
      successful++
    }

    scrapes.push({
      slug: tour.slug,
      source: tour.source,
      sourceUrl: tour.sourceUrl,
      markdown,
      scrapedAt: new Date().toISOString(),
    })

    // Save progress after each scrape
    writeFileSync(SCRAPES_PATH, JSON.stringify({ scrapes }, null, 2))

    if (i < remaining.length - 1) {
      await delay(REQUEST_DELAY_MS)
    }
  }

  console.log(`\n=== Scrape Complete ===`)
  console.log(`Successful: ${successful + existingScrapes.length}`)
  console.log(`Failed: ${failed}`)
  console.log(`Output: ${SCRAPES_PATH}`)
}

// --- Step 3: LLM enrichment via Gemini Flash ---

async function stepEnrich(): Promise<void> {
  console.log("=== Step 3: LLM Enrichment via Gemini Flash ===\n")

  if (!existsSync(SCRAPES_PATH)) {
    console.error(`Missing scrapes file: ${SCRAPES_PATH}`)
    console.error("Run --step scrape first")
    process.exit(1)
  }

  const scrapeData = JSON.parse(readFileSync(SCRAPES_PATH, "utf-8"))
  const scrapes: CruiseScrapeResult[] = scrapeData.scrapes ?? []

  console.log(`Found ${scrapes.length} scrapes to enrich`)

  if (dryRun) {
    console.log("\n--- DRY RUN: Would enrich these entries ---")
    for (const s of scrapes.slice(0, 5)) {
      console.log(`  ${s.source}:${s.slug} (markdown: ${s.markdown ? s.markdown.length + " chars" : "null"})`)
    }
    if (scrapes.length > 5) {
      console.log(`  ... and ${scrapes.length - 5} more`)
    }
    console.log("\nDry run complete. No LLM calls made.")
    return
  }

  const apiKey = process.env.GOOGLE_API_KEY
  if (!apiKey) {
    console.error("Missing GOOGLE_API_KEY in .env.local")
    process.exit(1)
  }

  const { GoogleGenerativeAI } = await import("@google/generative-ai")
  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" })

  // Resume support: load existing enrichments
  let existingEnriched: LLMEnrichedCruise[] = []
  if (existsSync(ENRICHED_PATH)) {
    const existing = JSON.parse(readFileSync(ENRICHED_PATH, "utf-8"))
    existingEnriched = existing.enriched ?? []
    console.log(`Resuming: ${existingEnriched.length} enrichments already done`)
  }

  const existingSlugs = new Set(existingEnriched.map((e) => `${e.source}:${e.slug}`))
  const remaining = scrapes.filter(
    (s) => !existingSlugs.has(`${s.source}:${s.slug}`),
  )

  console.log(`Enriching ${remaining.length} remaining entries...\n`)

  const enriched: LLMEnrichedCruise[] = [...existingEnriched]
  let successful = 0
  let failed = 0

  for (let i = 0; i < remaining.length; i++) {
    const scrape = remaining[i]
    process.stdout.write(`  [${i + 1}/${remaining.length}] ${scrape.slug}... `)

    if (!scrape.markdown) {
      console.log("SKIP (no markdown)")
      enriched.push({
        slug: scrape.slug,
        source: scrape.source,
        location: null,
        cabinCount: null,
        launchYear: null,
        durationNights: null,
        cabinTypes: [],
        guests: null,
        duration: null,
      })
      writeFileSync(ENRICHED_PATH, JSON.stringify({ enriched }, null, 2))
      continue
    }

    const truncatedMarkdown = scrape.markdown.slice(0, 8000)

    const prompt = `Extract cruise-specific fields from this page content. Return JSON with these fields:
- location: one of "Ha Long Bay", "Lan Ha Bay", "Bai Tu Long Bay", "Mekong Delta", or null
- cabinCount: number or null
- launchYear: number or null (year the ship was built/launched, between 1990-2030)
- durationNights: number or null (nights, not days)
- cabinTypes: array of { name, description, price, size, amenities[] } or empty array
- guests: string describing capacity (e.g., "50 guests") or null
- duration: string (e.g., "2 Days / 1 Night") or null

If a field cannot be determined from the content, use null. Do not guess.

Page content:
${truncatedMarkdown}`

    try {
      const result = await model.generateContent({
        systemInstruction:
          "You are a data extraction assistant. Extract structured cruise ship data from travel listing pages. Return ONLY valid JSON, no markdown code blocks, no explanation.",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      })

      const responseText = result.response.text().trim()

      // Strip markdown code block if present
      const cleanJson = responseText
        .replace(/^```(?:json)?\n?/i, "")
        .replace(/\n?```$/i, "")
        .trim()

      const extracted = JSON.parse(cleanJson)

      // Validate location against allowed values
      const validLocations = ["Ha Long Bay", "Lan Ha Bay", "Bai Tu Long Bay", "Mekong Delta"]
      const location =
        typeof extracted.location === "string" && validLocations.includes(extracted.location)
          ? extracted.location
          : null

      // Validate numeric ranges
      const cabinCount =
        typeof extracted.cabinCount === "number" &&
        extracted.cabinCount > 0 &&
        extracted.cabinCount < 500
          ? extracted.cabinCount
          : null

      const launchYear =
        typeof extracted.launchYear === "number" &&
        extracted.launchYear >= 1990 &&
        extracted.launchYear <= 2030
          ? extracted.launchYear
          : null

      const durationNights =
        typeof extracted.durationNights === "number" &&
        extracted.durationNights > 0 &&
        extracted.durationNights < 30
          ? extracted.durationNights
          : null

      // Validate cabinTypes array
      const cabinTypes: CabinType[] = Array.isArray(extracted.cabinTypes)
        ? extracted.cabinTypes
            .filter(
              (c: unknown) =>
                typeof c === "object" && c !== null && typeof (c as CabinType).name === "string",
            )
            .map((c: CabinType) => ({
              name: String(c.name || ""),
              description: String(c.description || ""),
              price: typeof c.price === "number" ? c.price : null,
              size: typeof c.size === "string" ? c.size : null,
              amenities: Array.isArray(c.amenities)
                ? c.amenities.map((a: unknown) => String(a))
                : [],
            }))
        : []

      const guests =
        typeof extracted.guests === "string" && extracted.guests.length < 100
          ? extracted.guests
          : null

      const duration =
        typeof extracted.duration === "string" && extracted.duration.length < 100
          ? extracted.duration
          : null

      enriched.push({
        slug: scrape.slug,
        source: scrape.source,
        location,
        cabinCount,
        launchYear,
        durationNights,
        cabinTypes,
        guests,
        duration,
      })

      console.log(
        `OK (loc: ${location ?? "null"}, cabins: ${cabinCount ?? "null"}, year: ${launchYear ?? "null"})`,
      )
      successful++
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.warn(`FAILED: ${msg}`)
      enriched.push({
        slug: scrape.slug,
        source: scrape.source,
        location: null,
        cabinCount: null,
        launchYear: null,
        durationNights: null,
        cabinTypes: [],
        guests: null,
        duration: null,
      })
      failed++
    }

    // Save progress after each enrichment
    writeFileSync(ENRICHED_PATH, JSON.stringify({ enriched }, null, 2))

    if (i < remaining.length - 1) {
      await delay(LLM_DELAY_MS)
    }
  }

  console.log(`\n=== Enrichment Complete ===`)
  console.log(`Successful: ${successful + existingEnriched.length}`)
  console.log(`Failed/skipped: ${failed}`)
  console.log(`Output: ${ENRICHED_PATH}`)
}

// --- Step 4: Transform to NDJSON ---

async function stepTransform(): Promise<void> {
  console.log("=== Step 4: Transform to NDJSON ===\n")

  const tourData = JSON.parse(readFileSync(TOURS_FULL_PATH, "utf-8"))
  const allTours: ScrapedTour[] = tourData.tours ?? []
  const cruiseTours = allTours.filter(isCruiseLike)

  console.log(`Loaded ${cruiseTours.length} cruise-like tours`)

  // Load enrichment data (optional)
  let enrichedMap = new Map<string, LLMEnrichedCruise>()
  if (existsSync(ENRICHED_PATH)) {
    const enrichedData = JSON.parse(readFileSync(ENRICHED_PATH, "utf-8"))
    const enrichedList: LLMEnrichedCruise[] = enrichedData.enriched ?? []
    for (const e of enrichedList) {
      enrichedMap.set(`${e.source}:${e.slug}`, e)
    }
    console.log(`Loaded ${enrichedList.length} enrichment entries`)
  } else {
    console.log("No enrichment data found — using fallback location detection only")
  }

  // Reset key counter for deterministic output
  keyCounter = 0

  const docs: SanityDoc[] = []
  const parents: SanityDoc[] = []
  const translations: SanityDoc[] = []

  for (const tour of cruiseTours) {
    const slug = tour.slug
    const source = tour.source
    const cruiseId = `imported-cruise-${source}-${slug}`
    const translationId = `imported-cruiseTranslation-${source}-${slug}-en`

    // Get LLM enrichment
    const enriched = enrichedMap.get(`${source}:${slug}`)

    // Determine location: LLM result > fallback text detection
    let location = enriched?.location ?? null
    if (!location) {
      const searchText = [slug, tour.name, tour.description, ...(tour.highlights ?? [])].join(" ")
      location = detectCruiseLocation(searchText)
    }

    // Determine durationNights: LLM result > derive from durationDays
    let durationNights = enriched?.durationNights ?? null
    if (!durationNights && tour.durationDays) {
      durationNights = Math.max(tour.durationDays - 1, 1)
    }

    // Determine duration string: LLM result > derive from tour data
    let durationString = enriched?.duration ?? null
    if (!durationString && tour.durationString) {
      durationString = tour.durationString
    }
    if (!durationString && durationNights) {
      const days = durationNights + 1
      durationString = `${days} Days / ${durationNights} ${durationNights === 1 ? "Night" : "Nights"}`
    }

    // Parent document
    const parentDoc: SanityDoc = {
      _id: cruiseId,
      _type: "cruise",
      internalName: normalizeContent(tour.name) || slug,
      slug: { _type: "slug", current: slug },
      price: tour.price ?? undefined,
      rating: tour.rating ?? undefined,
      reviewCount: tour.reviewCount ?? undefined,
    }

    if (location) parentDoc.location = location
    if (durationNights) parentDoc.durationNights = durationNights
    if (enriched?.cabinCount) parentDoc.cabinCount = enriched.cabinCount
    if (enriched?.launchYear) parentDoc.launchYear = enriched.launchYear

    parents.push(parentDoc)

    // Translation document
    const translationDoc: SanityDoc = {
      _id: translationId,
      _type: "cruiseTranslation",
      cruise: { _type: "reference", _ref: cruiseId },
      language: "en",
      name: normalizeContent(tour.name),
      description: normalizeContent(tour.description),
      duration: durationString ?? undefined,
      guests: enriched?.guests ?? undefined,
    }

    // Highlights
    if (tour.highlights?.length) {
      translationDoc.highlights = tour.highlights.map((h) => normalizeContent(h))
    }

    // Inclusions (from tour includes)
    if (tour.includes?.length) {
      translationDoc.includes = tour.includes.map((i) => normalizeContent(i))
    }

    // Exclusions (from tour excludes)
    if (tour.excludes?.length) {
      translationDoc.excludes = tour.excludes.map((e) => normalizeContent(e))
    }

    // Itinerary: convert tour format to cruise translation format
    // Tour: { dayNumber, title, description, meals } → Cruise: { _key, _type: "day", title, description }
    if (tour.itinerary?.length) {
      translationDoc.itinerary = tour.itinerary.map((day) => ({
        _key: makeKey("day"),
        _type: "day",
        title: normalizeContent(day.title),
        description: normalizeContent(day.description) || undefined,
      }))
    }

    // Cabin types from LLM
    if (enriched?.cabinTypes?.length) {
      translationDoc.cabinTypes = enriched.cabinTypes.map((cabin) => ({
        _key: makeKey("cabin"),
        _type: "cabin",
        name: normalizeContent(cabin.name),
        slug: {
          _type: "slug",
          current: cabin.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
        },
        description: normalizeContent(cabin.description) || undefined,
        size: cabin.size ?? undefined,
        price: cabin.price ?? undefined,
        amenities: cabin.amenities?.length
          ? cabin.amenities.map((a) => normalizeContent(a))
          : undefined,
      }))
    }

    // SEO
    const metaTitle = `${normalizeContent(tour.name)} | GetGo Travel`
    const metaDescription = normalizeContent(tour.description)?.slice(0, 160) || ""
    if (metaTitle.length > 15 || metaDescription.length > 10) {
      translationDoc.seo = { metaTitle, metaDescription }
    }

    translations.push(translationDoc)
  }

  // Write NDJSON — parents first, then translations
  const allDocs = [...parents, ...translations]
  const ndjson = allDocs.map((doc) => JSON.stringify(doc)).join("\n")

  if (dryRun) {
    console.log("\n--- DRY RUN: Transform results ---")
    console.log(`Would generate ${parents.length} cruise parent docs`)
    console.log(`Would generate ${translations.length} cruise translation docs`)
    console.log(`Total: ${allDocs.length} documents`)

    // Validate IDs
    const ids = allDocs.map((d) => d._id as string)
    const uniqueIds = new Set(ids)
    if (uniqueIds.size < ids.length) {
      console.warn(`WARNING: ${ids.length - uniqueIds.size} duplicate _id values`)
    } else {
      console.log("ID uniqueness: PASSED")
    }

    // Validate references
    const parentIds = new Set(parents.map((p) => p._id as string))
    const orphans = translations.filter((t) => {
      const ref = (t.cruise as { _ref: string })?._ref
      return ref && !parentIds.has(ref)
    })
    if (orphans.length > 0) {
      console.warn(`WARNING: ${orphans.length} orphan translations`)
    } else {
      console.log("Reference integrity: PASSED")
    }

    // Check for location coverage
    const withLocation = parents.filter((p) => p.location).length
    console.log(`\nLocation coverage: ${withLocation}/${parents.length} docs have location`)

    console.log("\nDry run complete. No file written.")
    return
  }

  writeFileSync(NDJSON_PATH, ndjson)

  console.log(`\n=== Transform Complete ===`)
  console.log(`Cruise parent docs: ${parents.length}`)
  console.log(`Cruise translation docs: ${translations.length}`)
  console.log(`Total documents: ${allDocs.length}`)
  console.log(`Output: ${NDJSON_PATH}`)

  // Content quality report
  const withLocation = parents.filter((p) => p.location).length
  const withCabinCount = parents.filter((p) => p.cabinCount).length
  const withLaunchYear = parents.filter((p) => p.launchYear).length
  const withItinerary = translations.filter((t) => Array.isArray(t.itinerary) && t.itinerary.length > 0).length
  const withCabinTypes = translations.filter((t) => Array.isArray(t.cabinTypes) && t.cabinTypes.length > 0).length

  console.log(`\n--- Data Completeness ---`)
  console.log(`Location set:    ${withLocation}/${parents.length}`)
  console.log(`Cabin count:     ${withCabinCount}/${parents.length}`)
  console.log(`Launch year:     ${withLaunchYear}/${parents.length}`)
  console.log(`Has itinerary:   ${withItinerary}/${translations.length}`)
  console.log(`Has cabin types: ${withCabinTypes}/${translations.length}`)

  // Content normalization check
  const allText = ndjson.toLowerCase()
  const issues: string[] = []
  if (allText.includes("halong") && !allText.includes("ha long")) {
    issues.push("WARNING: Found 'halong' without 'Ha Long' normalization")
  }
  if (allText.includes("tourists")) {
    issues.push("WARNING: Found 'tourists' -- should be 'travelers'")
  }
  if (allText.includes("customers")) {
    issues.push("WARNING: Found 'customers' -- should be 'guests'")
  }

  if (issues.length > 0) {
    console.log("\nContent normalization issues:")
    for (const issue of issues) {
      console.log(`  ${issue}`)
    }
  } else {
    console.log("\nContent normalization: PASSED")
  }
}

// --- Step 5: Import to Sanity ---

async function stepImport(): Promise<void> {
  console.log("=== Step 5: Import to Sanity ===\n")

  if (!existsSync(NDJSON_PATH)) {
    console.error(`Missing NDJSON file: ${NDJSON_PATH}`)
    console.error("Run --step transform first")
    process.exit(1)
  }

  const content = readFileSync(NDJSON_PATH, "utf-8")
  const lines = content.split("\n").filter((line) => line.trim().length > 0)
  const docs: SanityDoc[] = []
  const errors: string[] = []

  for (let i = 0; i < lines.length; i++) {
    try {
      const doc = JSON.parse(lines[i])
      if (!doc._id) {
        errors.push(`Line ${i + 1}: missing _id`)
        continue
      }
      if (!doc._type) {
        errors.push(`Line ${i + 1}: missing _type (id: ${doc._id})`)
        continue
      }
      docs.push(doc)
    } catch (err) {
      errors.push(`Line ${i + 1}: invalid JSON - ${err}`)
    }
  }

  if (errors.length > 0) {
    console.warn(`Validation warnings (${errors.length}):`)
    for (const err of errors.slice(0, 10)) {
      console.warn(`  ${err}`)
    }
  }

  console.log(`Parsed ${docs.length} valid documents`)

  // Report by type
  const typeCounts: Record<string, number> = {}
  for (const doc of docs) {
    typeCounts[doc._type] = (typeCounts[doc._type] || 0) + 1
  }
  console.log("Document types:")
  for (const [type, count] of Object.entries(typeCounts).sort()) {
    console.log(`  ${type}: ${count}`)
  }

  if (dryRun) {
    console.log("\n--- DRY RUN: Validation ---")

    // Check for duplicate IDs
    const ids = docs.map((d) => d._id as string)
    const uniqueIds = new Set(ids)
    if (uniqueIds.size < ids.length) {
      console.warn(`WARNING: ${ids.length - uniqueIds.size} duplicate _id values`)
      const dupes = ids.filter((id, i) => ids.indexOf(id) !== i)
      for (const dupe of [...new Set(dupes)].slice(0, 5)) {
        console.warn(`  Duplicate: ${dupe}`)
      }
    } else {
      console.log("ID uniqueness: PASSED")
    }

    // Check for orphan translations
    const parentIds = new Set(
      docs.filter((d) => d._type === "cruise").map((d) => d._id as string),
    )
    const orphans = docs.filter((d) => {
      if (d._type === "cruiseTranslation") {
        const ref = (d.cruise as { _ref: string })?._ref
        return ref && !parentIds.has(ref)
      }
      return false
    })
    if (orphans.length > 0) {
      console.warn(`WARNING: ${orphans.length} orphan translations`)
      for (const o of orphans.slice(0, 5)) {
        console.warn(`  ${o._id}`)
      }
    } else {
      console.log("Reference integrity: PASSED")
    }

    console.log(`\nWould import ${docs.length} documents to dataset "${dataset}"`)
    console.log("Validation complete.")
    return
  }

  const client = makeSanityClient(dataset)
  const totalBatches = Math.ceil(docs.length / BATCH_SIZE)
  let imported = 0
  let failed = 0
  const byType: Record<string, number> = {}

  console.log(`\nImporting ${docs.length} documents to "${dataset}"...`)
  const startTime = Date.now()

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE)
    const batchNum = Math.floor(i / BATCH_SIZE) + 1

    try {
      const tx = client.transaction()
      for (const doc of batch) {
        tx.createOrReplace(doc)
      }
      await tx.commit({ visibility: "deferred" })

      imported += batch.length
      for (const doc of batch) {
        byType[doc._type] = (byType[doc._type] || 0) + 1
      }

      const typeStr = Object.entries(
        batch.reduce(
          (acc, doc) => {
            acc[doc._type] = (acc[doc._type] || 0) + 1
            return acc
          },
          {} as Record<string, number>,
        ),
      )
        .map(([t, c]) => `${c} ${t}`)
        .join(", ")
      console.log(`  Batch ${batchNum}/${totalBatches}: imported ${batch.length} docs (${typeStr})`)
    } catch (err) {
      failed += batch.length
      console.error(`  Batch ${batchNum}/${totalBatches}: FAILED - ${err}`)
      for (const doc of batch) {
        console.error(`    - ${doc._id} (${doc._type})`)
      }
    }

    if (i + BATCH_SIZE < docs.length) {
      await delay(BATCH_DELAY_MS)
    }
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(1)

  console.log(`\n=== Import Complete ===`)
  console.log(`Duration: ${duration}s`)
  console.log(`Imported: ${imported}`)
  console.log(`Failed: ${failed}`)
  console.log("By type:")
  for (const [type, count] of Object.entries(byType).sort()) {
    console.log(`  ${type}: ${count}`)
  }
}

// --- Main ---

async function main(): Promise<void> {
  console.log(`=== Cruise-Tour Migration ===`)
  console.log(`Step: ${step}`)
  console.log(`Dataset: ${dataset}`)
  console.log(`Mode: ${dryRun ? "DRY RUN" : "LIVE"}\n`)

  const stepsToRun =
    step === "all"
      ? ["delete", "scrape", "enrich", "transform", "import"]
      : [step as string]

  for (const s of stepsToRun) {
    switch (s) {
      case "delete":
        await stepDelete()
        break
      case "scrape":
        await stepScrape()
        break
      case "enrich":
        await stepEnrich()
        break
      case "transform":
        await stepTransform()
        break
      case "import":
        await stepImport()
        break
    }
    if (stepsToRun.length > 1) {
      console.log()
    }
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
