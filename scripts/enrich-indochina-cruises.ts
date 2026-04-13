/**
 * Indochina Cruise Enrichment Script
 *
 * Extracts structured data from indochinatodaytravel.com cruise product pages
 * via Playwright evaluate. Handles 2 page templates:
 *
 * TABBED (new): .tab.has-icon tabs with Inclusions/Exclusions panel, price table,
 *   itinerary in sub-tab panels, star rating from h1
 * OLD (flat): INCLUDED/EXCLUDED in body text, 3-column itinerary table
 *
 * Patches existing Sanity cruise documents using client.patch().
 *
 * Usage:
 *   pnpm exec tsx scripts/enrich-indochina-cruises.ts --step extract
 *   pnpm exec tsx scripts/enrich-indochina-cruises.ts --step patch
 *   pnpm exec tsx scripts/enrich-indochina-cruises.ts --step all
 *   pnpm exec tsx scripts/enrich-indochina-cruises.ts --step all --dry-run
 *   pnpm exec tsx scripts/enrich-indochina-cruises.ts --step patch --dataset production --confirm
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- Config ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const ENRICHMENT_PATH = resolve(OUT_DIR, "indochina-cruise-enrichment.json")
const PAGE_DELAY_MS = 3000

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
    "Usage: pnpm exec tsx scripts/enrich-indochina-cruises.ts --step <extract|patch|all> [--dry-run] [--dataset staging|production] [--confirm]",
  )
  process.exit(1)
}
if (!VALID_STEPS.includes(step)) {
  console.error(`Invalid step: ${step}. Must be one of: ${VALID_STEPS.join(", ")}`)
  process.exit(1)
}
if (dataset === "production" && !confirmed) {
  console.error("WARNING: --dataset production requires --confirm")
  process.exit(1)
}

// --- Types ---

interface CruiseEnrichment {
  slug: string
  sourceUrl: string
  extractedAt: string
  template: "tabbed" | "old" | "unknown"
  starRating: number | null
  includes: string[]
  excludes: string[]
  itinerary: { dayNumber: number; title: string; meals: string }[]
  cabinPricing: { roomClass: string; prices: Record<string, string> }[]
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity query returns dynamic structure
type SanityRecord = Record<string, any>

// --- Helpers ---

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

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

function loadEnrichmentData(): CruiseEnrichment[] {
  if (!existsSync(ENRICHMENT_PATH)) return []
  return JSON.parse(readFileSync(ENRICHMENT_PATH, "utf-8")).results ?? []
}

function saveEnrichmentData(results: CruiseEnrichment[]): void {
  writeFileSync(
    ENRICHMENT_PATH,
    JSON.stringify({ updatedAt: new Date().toISOString(), results }, null, 2),
  )
}

// --- Extraction JS (string to avoid tsx __name bug) ---
// Detects template type, then extracts data accordingly.

const EXTRACT_JS = `(() => {
  var body = document.body.innerText;
  var h1 = (document.querySelector('h1') || {}).textContent || '';

  // --- Detect template ---
  var tabbedTabs = document.querySelectorAll('.tab.has-icon');
  var isTabbed = tabbedTabs.length > 3;

  // --- Star rating from h1 title (e.g. "Rita 5 Star Cruise") ---
  var starMatch = h1.match(/(\\d)\\s*[Ss]tar/);
  var starRating = starMatch ? parseInt(starMatch[1]) : null;

  // --- TABBED template extraction ---
  if (isTabbed) {
    // Inclusions/Exclusions from .panel.entry-content that contains "Inclusions:"
    var includes = [];
    var excludes = [];
    var panels = document.querySelectorAll('.panel.entry-content');
    for (var p = 0; p < panels.length; p++) {
      var pText = panels[p].textContent || '';
      if (pText.indexOf('Inclusions') < 0 && pText.indexOf('Inclusion') < 0) continue;
      // Extract from DOM child elements (items are in li, p, span, or plain divs)
      var allEls = panels[p].querySelectorAll('li, p, span, div');
      var inInc = false;
      var inExc = false;
      for (var e = 0; e < allEls.length; e++) {
        var elText = (allEls[e].textContent || '').trim();
        if (!elText || elText.length < 3) continue;
        if (/^Inclusions?:?$/i.test(elText)) { inInc = true; inExc = false; continue; }
        if (/^Exclusions?:?$/i.test(elText)) { inExc = true; inInc = false; continue; }
        if (elText.indexOf('Inclusions') >= 0 && elText.indexOf('Exclusions') >= 0) continue;
        if (elText.length > 300) continue;
        if (inInc) includes.push(elText);
        if (inExc) excludes.push(elText);
      }
      // Deduplicate (nested DOM elements repeat parent text)
      includes = includes.filter(function(v, i, a) { return a.indexOf(v) === i; });
      excludes = excludes.filter(function(v, i, a) { return a.indexOf(v) === i; });
      break;
    }

    // Itinerary from sub-tab panels (Day N: TITLE (MEALS))
    var itinerary = [];
    var dayPattern = /DAY\\s+(\\d+)\\s*[:\\s]\\s*([^\\n(]+)(?:\\(([^)]+)\\))?/gi;
    var allPanels = document.querySelectorAll('.panel.entry-content');
    var itinPanel = allPanels.length > 0 ? allPanels[0] : null;
    if (itinPanel) {
      var itinText = itinPanel.textContent || '';
      var m;
      while ((m = dayPattern.exec(itinText)) !== null) {
        var dn = parseInt(m[1]);
        if (!itinerary.some(function(d) { return d.dayNumber === dn; })) {
          itinerary.push({ dayNumber: dn, title: m[2].trim(), meals: (m[3] || '').trim() });
        }
      }
    }

    // Cabin pricing from price table
    var cabinPricing = [];
    var tables = document.querySelectorAll('table');
    for (var t = 0; t < tables.length; t++) {
      var tText = tables[t].textContent || '';
      if (!tText.includes('Room Class') && !tText.includes('US$')) continue;
      var rows = tables[t].querySelectorAll('tr');
      var durations = [];
      for (var r = 0; r < rows.length; r++) {
        var cells = rows[r].querySelectorAll('td, th');
        var cellTexts = [];
        for (var c = 0; c < cells.length; c++) cellTexts.push(cells[c].textContent.trim());
        if (cellTexts[0] === 'Room Class' || cellTexts[0] === 'Cabin Type') {
          durations = cellTexts.slice(1);
        } else if (cellTexts.length > 1 && cellTexts[1].includes('US$')) {
          var prices = {};
          for (var d = 0; d < durations.length && d < cellTexts.length - 1; d++) {
            prices[durations[d]] = cellTexts[d + 1];
          }
          cabinPricing.push({ roomClass: cellTexts[0], prices: prices });
        }
      }
      break;
    }

    return {
      template: 'tabbed',
      starRating: starRating,
      includes: includes,
      excludes: excludes,
      itinerary: itinerary,
      cabinPricing: cabinPricing
    };
  }

  // --- OLD template extraction ---
  var cleanLines2 = function(text) {
    return text.split('\\n').map(function(l) { return l.replace(/^[\\u2013\\-\\u2022\\u00b7]\\s*/, '').trim(); })
      .filter(function(l) { return l.length > 5 && l.length < 300 && !/^[:\\s|]+$/.test(l) && !/^(Include|Exclude|TOUR|TERM|POLICY)/i.test(l); });
  };

  var includes2 = [];
  var incMatch2 = body.match(/(?:TOUR\\s+)?INCLUDED[:\\s]*\\n/i);
  if (incMatch2) {
    var incStart2 = body.indexOf(incMatch2[0]) + incMatch2[0].length;
    var afterInc2 = body.slice(incStart2, incStart2 + 1500);
    var excCut2 = afterInc2.search(/(?:TOUR\\s+)?EXCLUDED|NOT\\s+INCLUDED/i);
    if (excCut2 > 0) afterInc2 = afterInc2.slice(0, excCut2);
    includes2 = cleanLines2(afterInc2);
  }

  var excludes2 = [];
  var excMatch3 = body.match(/(?:TOUR\\s+)?EXCLUDED[:\\s]*\\n/i);
  if (!excMatch3) excMatch3 = body.match(/NOT\\s+INCLUDED[:\\s]*\\n/i);
  if (excMatch3) {
    var excStart2 = body.indexOf(excMatch3[0]) + excMatch3[0].length;
    var afterExc2 = body.slice(excStart2, excStart2 + 1500);
    var sectionCut2 = afterExc2.search(/CHILDREN|SPECIAL\\s+NOTE|CANCEL|Want to read|DETAIL|Tailor|Customize|Related|You may also/i);
    if (sectionCut2 > 0) afterExc2 = afterExc2.slice(0, sectionCut2);
    excludes2 = cleanLines2(afterExc2);
  }

  var itinerary2 = [];
  var tables2 = document.querySelectorAll('table');
  for (var t2 = 0; t2 < tables2.length; t2++) {
    var rows2 = tables2[t2].querySelectorAll('tr');
    if (rows2.length < 4) continue;
    var firstCells2 = rows2[0].querySelectorAll('td, th');
    if (firstCells2.length < 2) continue;
    if (firstCells2[0].textContent.trim() !== 'Day') continue;
    for (var r2 = 1; r2 < rows2.length; r2++) {
      var cells2 = rows2[r2].querySelectorAll('td');
      if (cells2.length < 2) continue;
      var dayMatch2 = cells2[0].textContent.trim().match(/Day\\s+(\\d+)/i);
      var dn2 = dayMatch2 ? parseInt(dayMatch2[1]) : r2;
      var title2 = cells2[1].textContent.trim();
      var meals2 = cells2.length >= 3 ? cells2[2].textContent.trim().replace(/^\\(|\\)$/g, '') : '';
      if (title2.length > 2) itinerary2.push({ dayNumber: dn2, title: title2, meals: meals2 });
    }
    break;
  }

  return {
    template: 'old',
    starRating: starRating,
    includes: includes2,
    excludes: excludes2,
    itinerary: itinerary2,
    cabinPricing: []
  };
})()`

// --- Step 1: Extract ---

async function stepExtract(): Promise<void> {
  console.log("=== Step 1: Extract Indochina Cruise Data via Playwright ===\n")

  const scrapedData = JSON.parse(readFileSync("scripts/output/scraped-tours-full.json", "utf-8"))
  const indoCruises = scrapedData.tours.filter(
    (t: SanityRecord) => t.source === "indochina" && t.slug?.includes("cruise"),
  )

  const slugToUrl = new Map<string, string>()
  for (const t of indoCruises) {
    if (t.slug && t.sourceUrl) slugToUrl.set(t.slug, t.sourceUrl)
  }

  console.log(`Source URLs: ${slugToUrl.size}\n`)

  if (dryRun) {
    console.log("--- DRY RUN ---")
    for (const [slug, url] of Array.from(slugToUrl.entries()).slice(0, 5)) {
      console.log(`  ${slug}: ${url}`)
    }
    if (slugToUrl.size > 5) console.log(`  ... and ${slugToUrl.size - 5} more`)
    return
  }

  let results = loadEnrichmentData()
  const existingSlugs = new Set(results.map((r) => r.slug))
  const remaining = Array.from(slugToUrl.entries()).filter(
    ([slug]) => !existingSlugs.has(slug),
  )

  console.log(
    `Extracting ${remaining.length} remaining (${existingSlugs.size} already done)...\n`,
  )

  if (remaining.length === 0) {
    console.log("All already extracted.")
    return
  }

  const { chromium } = await import("@playwright/test")
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()

  let successful = 0
  let failed = 0
  let tabbed = 0
  let old = 0

  try {
    for (let i = 0; i < remaining.length; i++) {
      const [slug, url] = remaining[i]
      process.stdout.write(`  [${i + 1}/${remaining.length}] ${slug}... `)

      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 })
        await delay(2000)

        const is404 = await page.evaluate(
          `document.body.innerText.includes("page can") && document.body.innerText.includes("found")`,
        )
        if (is404) {
          console.log("404 - skipped")
          failed++
          saveEnrichmentData(results)
          if (i < remaining.length - 1) await delay(PAGE_DELAY_MS)
          continue
        }

        const data = (await page.evaluate(EXTRACT_JS)) as {
          template: string
          starRating: number | null
          includes: string[]
          excludes: string[]
          itinerary: { dayNumber: number; title: string; meals: string }[]
          cabinPricing: { roomClass: string; prices: Record<string, string> }[]
        }

        if (data.template === "tabbed") tabbed++
        else old++

        const entry: CruiseEnrichment = {
          slug,
          sourceUrl: url,
          extractedAt: new Date().toISOString(),
          template: data.template as "tabbed" | "old",
          starRating:
            data.starRating && data.starRating >= 1 && data.starRating <= 6
              ? data.starRating
              : null,
          includes: data.includes.map(normalizeContent),
          excludes: data.excludes.map(normalizeContent),
          itinerary: data.itinerary.map((d) => ({
            ...d,
            title: normalizeContent(d.title),
          })),
          cabinPricing: data.cabinPricing,
        }

        results.push(entry)
        successful++

        console.log(
          `${data.template.toUpperCase()} (star:${entry.starRating ?? "-"} inc:${data.includes.length} exc:${data.excludes.length} itin:${data.itinerary.length} pricing:${data.cabinPricing.length})`,
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.log(`FAILED: ${msg.slice(0, 80)}`)
        failed++
      }

      saveEnrichmentData(results)
      if (i < remaining.length - 1) await delay(PAGE_DELAY_MS)
    }
  } finally {
    await browser.close()
  }

  console.log(`\n=== Extraction Complete ===`)
  console.log(`Successful: ${successful} (${tabbed} tabbed, ${old} old)`)
  console.log(`Failed: ${failed}`)

  results = loadEnrichmentData()
  const withStar = results.filter((r) => r.starRating != null).length
  const withInc = results.filter((r) => r.includes.length > 0).length
  const withExc = results.filter((r) => r.excludes.length > 0).length
  const withItin = results.filter((r) => r.itinerary.length > 0).length
  const withPricing = results.filter((r) => r.cabinPricing.length > 0).length
  console.log(`\n--- Field Coverage ---`)
  console.log(`star rating:   ${withStar}/${results.length}`)
  console.log(`includes:      ${withInc}/${results.length}`)
  console.log(`excludes:      ${withExc}/${results.length}`)
  console.log(`itinerary:     ${withItin}/${results.length}`)
  console.log(`cabin pricing: ${withPricing}/${results.length}`)
}

// --- Step 2: Patch ---

async function stepPatch(): Promise<void> {
  console.log(
    `=== Step 2: Patch Sanity (${dataset}${dryRun ? ", DRY RUN" : ""}) ===\n`,
  )

  const results = loadEnrichmentData()
  if (results.length === 0) {
    console.error("No data. Run --step extract first.")
    process.exit(1)
  }

  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const apiToken = process.env.SANITY_API_TOKEN
  if (!projectId || !apiToken) {
    console.error("Missing env vars")
    process.exit(1)
  }

  const client = createClient({
    projectId,
    dataset,
    apiVersion: "2024-01-01",
    token: apiToken,
    useCdn: false,
  })

  const cruises: SanityRecord[] = await client.fetch(
    `*[_type == "cruise" && string::startsWith(_id, "imported-cruise-indochina-") && !(_id in path("drafts.**"))]{
      _id,
      "slug": slug.current,
      rating,
      "trans": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0]{
        _id,
        "hasIncludes": defined(includes) && count(includes) > 0,
        "hasExcludes": defined(excludes) && count(excludes) > 0,
        "hasItinerary": defined(itinerary) && count(itinerary) > 0
      }
    }`,
  )

  const cruiseBySlug = new Map<string, SanityRecord>()
  for (const c of cruises) cruiseBySlug.set(c.slug, c)

  console.log(`Sanity cruises: ${cruises.length}, Enrichment data: ${results.length}\n`)

  if (dryRun) {
    let wouldPatch = 0
    for (const data of results) {
      const cruise = cruiseBySlug.get(data.slug)
      if (!cruise) continue
      const hasSomething =
        (data.starRating != null && cruise.rating == null) ||
        (data.includes.length > 0 && !cruise.trans?.hasIncludes) ||
        (data.excludes.length > 0 && !cruise.trans?.hasExcludes) ||
        (data.itinerary.length > 0 && !cruise.trans?.hasItinerary)
      if (hasSomething) wouldPatch++
    }
    console.log(`Would patch: ${wouldPatch} cruises`)
    return
  }

  let parentPatched = 0
  let transPatched = 0
  let skipped = 0

  for (const data of results) {
    const cruise = cruiseBySlug.get(data.slug)
    if (!cruise) continue

    // --- Patch parent: rating ---
    if (data.starRating != null && cruise.rating == null) {
      try {
        await client.patch(cruise._id).set({ rating: data.starRating }).commit()
        parentPatched++
        console.log(`  Parent: ${cruise._id} (rating: ${data.starRating})`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(`  ERROR parent ${cruise._id}: ${msg}`)
      }
    }

    // --- Patch translation ---
    if (!cruise.trans?._id) {
      skipped++
      continue
    }

    // biome-ignore lint/suspicious/noExplicitAny: dynamic patch
    const patch: Record<string, any> = {}
    const notes: string[] = []

    if (data.includes.length > 0 && !cruise.trans.hasIncludes) {
      patch.includes = data.includes
      notes.push(`${data.includes.length} includes`)
    }
    if (data.excludes.length > 0 && !cruise.trans.hasExcludes) {
      patch.excludes = data.excludes
      notes.push(`${data.excludes.length} excludes`)
    }
    if (data.itinerary.length > 0 && !cruise.trans.hasItinerary) {
      patch.itinerary = data.itinerary.map((d, i) => ({
        _key: `day-${i}`,
        _type: "day",
        title: `Day ${d.dayNumber}: ${d.title}`,
        description: "",
        activities: d.meals
          ? [
              {
                _key: `meals-${i}`,
                _type: "activity",
                time: "",
                activity: `Meals: ${d.meals}`,
              },
            ]
          : [],
      }))
      notes.push(`${data.itinerary.length}-day itinerary`)
    }

    if (Object.keys(patch).length > 0) {
      try {
        await client.patch(cruise.trans._id).set(patch).commit()
        transPatched++
        console.log(`  Trans: ${data.slug} (${notes.join(", ")})`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(`  ERROR trans ${data.slug}: ${msg}`)
      }
    } else {
      skipped++
    }
  }

  console.log("\n=== Post-patch Summary ===")
  const updated: SanityRecord[] = await client.fetch(
    `*[_type == "cruise" && string::startsWith(_id, "imported-cruise-indochina-") && !(_id in path("drafts.**"))]{ rating }`,
  )
  console.log(
    `Rating populated: ${updated.filter((c) => c.rating != null).length}/${updated.length}`,
  )
  console.log(`Parents patched: ${parentPatched}`)
  console.log(`Translations patched: ${transPatched}`)
  console.log(`Skipped: ${skipped}`)
}

// --- Main ---

async function main(): Promise<void> {
  console.log("=== Indochina Cruise Enrichment ===\n")
  console.log(`Dataset: ${dataset}`)
  console.log(`Step: ${step}`)
  if (dryRun) console.log("Mode: DRY RUN")
  console.log()

  if (step === "extract" || step === "all") {
    await stepExtract()
    console.log()
  }
  if (step === "patch" || step === "all") {
    await stepPatch()
    console.log()
  }
  console.log("=== Done ===")
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
