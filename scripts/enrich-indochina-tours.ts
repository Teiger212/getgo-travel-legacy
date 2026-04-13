/**
 * Indochina Tour Enrichment Script
 *
 * Extracts missing includes, excludes, and itinerary from
 * indochinatodaytravel.com product pages via Playwright evaluate.
 * Only patches fields that are currently empty in Sanity.
 *
 * DOM patterns (confirmed via exploration):
 * - Itinerary summary: <table> rows with day titles + meals in parentheses
 * - Itinerary detail: "Day N Title (Meals)" patterns in body text with prose after
 * - Includes: "INCLUDED" heading followed by list items
 * - Excludes: "EXCLUDED" heading followed by list items
 *
 * Usage:
 *   pnpm exec tsx scripts/enrich-indochina-tours.ts                          # Extract + patch staging
 *   pnpm exec tsx scripts/enrich-indochina-tours.ts --dry-run                # Extract only
 *   pnpm exec tsx scripts/enrich-indochina-tours.ts --dataset production --confirm
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- CLI args ---

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "staging"
const confirmed = args.includes("--confirm")

if (dataset === "production" && !confirmed) {
  console.error("WARNING: --dataset production requires --confirm")
  process.exit(1)
}

// --- Config ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const ENRICHMENT_PATH = resolve(OUT_DIR, "indochina-tour-enrichment.json")
const PAGE_DELAY_MS = 2000

// --- Types ---

interface TourEnrichment {
  slug: string
  sourceUrl: string
  extractedAt: string
  includes: string[]
  excludes: string[]
  itinerary: { dayNumber: number; title: string; meals: string }[]
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity query returns dynamic structure
type SanityRecord = Record<string, any>

// --- Content normalization ---

function normalizeContent(text: string): string {
  return text
    .replace(/\bHalong\b/g, "Ha Long")
    .replace(/\bhalong\b/g, "ha long")
    .replace(/\bHALONG\b/g, "HA LONG")
    .replace(/\btourists\b/gi, "travelers")
    .replace(/\btourist\b/gi, "traveler")
    .replace(/\bcustomers\b/gi, "guests")
    .replace(/\bcustomer\b/gi, "guest")
}

// --- Helpers ---

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function loadEnrichmentData(): TourEnrichment[] {
  if (!existsSync(ENRICHMENT_PATH)) return []
  return JSON.parse(readFileSync(ENRICHMENT_PATH, "utf-8")).results ?? []
}

function saveEnrichmentData(results: TourEnrichment[]): void {
  writeFileSync(
    ENRICHMENT_PATH,
    JSON.stringify({ updatedAt: new Date().toISOString(), results }, null, 2),
  )
}

// --- Extraction JS (passed as string to page.evaluate to avoid tsx __name issue) ---

// Extraction patterns confirmed by inspecting 3 indochina pages:
// - Itinerary: first <table> with >3 rows, cells: [Day N, Destination, Meals]
// - Includes: "INCLUDED" or "TOUR INCLUDED" text, newline-separated items until EXCLUDED
// - Excludes: "EXCLUDED" or "TOUR EXCLUDED" text, newline-separated items until next section
const EXTRACT_JS = `(() => {
  var body = document.body.innerText;

  // --- Itinerary: 3-column table [Day, Destinations, Meals] ---
  var itinerary = [];
  var tables = document.querySelectorAll('table');
  for (var t = 0; t < tables.length; t++) {
    var rows = tables[t].querySelectorAll('tr');
    if (rows.length < 4) continue; // Skip rating/metadata tables (3 rows)
    // Check if first row is header with "Day" column
    var firstCells = rows[0].querySelectorAll('td, th');
    if (firstCells.length < 2) continue;
    var firstText = firstCells[0].textContent.trim();
    if (firstText !== 'Day' && !/^Day$/i.test(firstText)) continue;
    // Parse data rows (skip header)
    for (var r = 1; r < rows.length; r++) {
      var cells = rows[r].querySelectorAll('td');
      if (cells.length < 2) continue;
      var dayText = cells[0].textContent.trim();
      var dayMatch = dayText.match(/Day\\s+(\\d+)/i);
      var dayNum = dayMatch ? parseInt(dayMatch[1]) : r;
      var title = cells[1].textContent.trim();
      var meals = cells.length >= 3 ? cells[2].textContent.trim().replace(/^\\(|\\)$/g, '') : '';
      if (title.length > 2) itinerary.push({ dayNumber: dayNum, title: title, meals: meals });
    }
    break; // Use first matching table
  }

  // --- Helper: extract newline-separated items from text block ---
  var cleanLines = function(text) {
    return text.split('\\n')
      .map(function(l) { return l.replace(/^[–\\-•·]\\s*/, '').trim(); })
      .filter(function(l) {
        return l.length > 5 && l.length < 300
          && !/^[:\\s|]+$/.test(l)
          && !/^(Include|Exclude|TOUR|TERM|POLICY)/i.test(l);
      });
  };

  // --- Includes: find INCLUDED/TOUR INCLUDED, grab lines until EXCLUDED ---
  var includes = [];
  var incMatch = body.match(/(?:TOUR\\s+)?INCLUDED[:\\s]*\\n/i);
  if (incMatch) {
    var incStart = body.indexOf(incMatch[0]) + incMatch[0].length;
    var afterInc = body.slice(incStart, incStart + 1500);
    var excCut = afterInc.search(/(?:TOUR\\s+)?EXCLUDED|NOT\\s+INCLUDED/i);
    if (excCut > 0) afterInc = afterInc.slice(0, excCut);
    includes = cleanLines(afterInc);
  }

  // --- Excludes: find EXCLUDED/TOUR EXCLUDED, grab lines until next section ---
  var excludes = [];
  var excMatch = body.match(/(?:TOUR\\s+)?EXCLUDED[:\\s]*\\n/i);
  if (!excMatch) excMatch = body.match(/NOT\\s+INCLUDED[:\\s]*\\n/i);
  if (excMatch) {
    var excStart = body.indexOf(excMatch[0]) + excMatch[0].length;
    var afterExc = body.slice(excStart, excStart + 1500);
    var sectionCut = afterExc.search(/CHILDREN|SPECIAL\\s+NOTE|CANCEL|Want to read|DETAIL\\s+ITINERARY|Tailor|Customize|Related|You may also/i);
    if (sectionCut > 0) afterExc = afterExc.slice(0, sectionCut);
    excludes = cleanLines(afterExc);
  }

  return { includes: includes, excludes: excludes, itinerary: itinerary };
})()`

// --- Main ---

async function main(): Promise<void> {
  console.log("=== Indochina Tour Enrichment ===\n")
  console.log(`Dataset: ${dataset}`)
  if (dryRun) console.log("Mode: DRY RUN")

  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const apiToken = process.env.SANITY_API_TOKEN
  if (!projectId || !apiToken) {
    console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_TOKEN")
    process.exit(1)
  }

  const client = createClient({
    projectId,
    dataset,
    apiVersion: "2024-01-01",
    token: apiToken,
    useCdn: false,
  })

  // Query for indochina tours with any missing fields
  const toursWithGaps: SanityRecord[] = await client.fetch(
    `*[_type == "tourTranslation" && language == "en" && !(_id in path("drafts.**"))
      && string::startsWith(tour._ref, "imported-tour-indochina-")
      && (
        !defined(includes) || count(includes) == 0
        || !defined(excludes) || count(excludes) == 0
        || !defined(itinerary) || count(itinerary) == 0
      )
    ]{
      _id,
      "slug": tour->slug.current,
      "hasItinerary": defined(itinerary) && count(itinerary) > 0,
      "hasIncludes": defined(includes) && count(includes) > 0,
      "hasExcludes": defined(excludes) && count(excludes) > 0
    }`,
  )

  console.log(`Tours with gaps: ${toursWithGaps.length}\n`)

  if (toursWithGaps.length === 0) {
    console.log("All indochina tours are fully populated. Nothing to do.")
    return
  }

  // Load source URLs
  const scrapedData = JSON.parse(readFileSync("scripts/output/scraped-tours-full.json", "utf-8"))
  const indoTours = scrapedData.tours.filter((t: SanityRecord) => t.source === "indochina")
  const slugToUrl = new Map<string, string>()
  for (const t of indoTours) {
    if (t.slug && t.sourceUrl) slugToUrl.set(t.slug, t.sourceUrl)
  }

  const toEnrich: { id: string; slug: string; url: string; gaps: string[] }[] = []
  for (const tour of toursWithGaps) {
    const url = slugToUrl.get(tour.slug)
    if (!url) continue
    const gaps: string[] = []
    if (!tour.hasIncludes) gaps.push("includes")
    if (!tour.hasExcludes) gaps.push("excludes")
    if (!tour.hasItinerary) gaps.push("itinerary")
    toEnrich.push({ id: tour._id, slug: tour.slug, url, gaps })
  }

  console.log(`Matched to source URLs: ${toEnrich.length}/${toursWithGaps.length}`)
  if (toEnrich.length < toursWithGaps.length) {
    console.log(`Unmatched: ${toursWithGaps.length - toEnrich.length}`)
  }
  console.log()

  // Load existing results for resume
  let results = loadEnrichmentData()
  const existingSlugs = new Set(results.map((r) => r.slug))
  const remaining = toEnrich.filter((t) => !existingSlugs.has(t.slug))

  console.log(`Extracting ${remaining.length} remaining (${existingSlugs.size} already done)...\n`)

  if (remaining.length > 0 && !dryRun) {
    const { chromium } = await import("@playwright/test")
    const browser = await chromium.launch({ headless: true })
    const page = await browser.newPage()

    let successful = 0
    let failed = 0

    try {
      for (let i = 0; i < remaining.length; i++) {
        const { slug, url, gaps } = remaining[i]
        process.stdout.write(`  [${i + 1}/${remaining.length}] ${slug} (${gaps.join(",")})... `)

        try {
          await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 })
          await delay(2000)

          const data = (await page.evaluate(EXTRACT_JS)) as {
            includes: string[]
            excludes: string[]
            itinerary: { dayNumber: number; title: string; meals: string }[]
          }

          results.push({
            slug,
            sourceUrl: url,
            extractedAt: new Date().toISOString(),
            includes: data.includes.map(normalizeContent),
            excludes: data.excludes.map(normalizeContent),
            itinerary: data.itinerary.map((d) => ({
              ...d,
              title: normalizeContent(d.title),
            })),
          })

          successful++
          console.log(
            `OK (inc:${data.includes.length} exc:${data.excludes.length} itin:${data.itinerary.length})`,
          )
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err)
          console.log(`FAILED: ${msg.slice(0, 80)}`)
          failed++
        }

        // Save after each page
        saveEnrichmentData(results)
        if (i < remaining.length - 1) await delay(PAGE_DELAY_MS)
      }
    } finally {
      await browser.close()
    }

    console.log(`\nExtracted: ${successful}, Failed: ${failed}`)
  }

  if (dryRun) {
    console.log("Dry run complete.")
    return
  }

  // Patch Sanity
  console.log("\n--- Patching Sanity ---\n")

  results = loadEnrichmentData()
  let patched = 0
  let skipped = 0

  for (const data of results) {
    const tour = toEnrich.find((t) => t.slug === data.slug)
    if (!tour) continue

    // biome-ignore lint/suspicious/noExplicitAny: building dynamic patch
    const patch: Record<string, any> = {}
    const notes: string[] = []

    if (tour.gaps.includes("includes") && data.includes.length > 0) {
      patch.includes = data.includes
      notes.push(`${data.includes.length} includes`)
    }
    if (tour.gaps.includes("excludes") && data.excludes.length > 0) {
      patch.excludes = data.excludes
      notes.push(`${data.excludes.length} excludes`)
    }
    if (tour.gaps.includes("itinerary") && data.itinerary.length > 0) {
      patch.itinerary = data.itinerary.map((d, i) => ({
        _key: `day-${i}`,
        _type: "day",
        dayNumber: d.dayNumber,
        title: d.title,
        meals: d.meals || undefined,
      }))
      notes.push(`${data.itinerary.length}-day itinerary`)
    }

    if (Object.keys(patch).length > 0) {
      try {
        await client.patch(tour.id).set(patch).commit()
        patched++
        console.log(`  Patched: ${data.slug} (${notes.join(", ")})`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(`  ERROR: ${data.slug}: ${msg}`)
      }
    } else {
      skipped++
    }
  }

  console.log(`\n=== Complete ===`)
  console.log(`Patched: ${patched}`)
  console.log(`Skipped: ${skipped} (no extractable data)`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
