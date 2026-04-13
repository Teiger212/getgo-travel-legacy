/**
 * Cabin Type Extraction Script (LLM-assisted)
 *
 * 1. Playwright visits each cruise page, extracts cabin-related text + image URLs
 * 2. Gemini Flash parses the raw text into structured cabin type JSON
 *
 * Usage:
 *   pnpm exec tsx scripts/extract-cabin-types.ts
 *   pnpm exec tsx scripts/extract-cabin-types.ts --dry-run
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { GoogleGenAI } from "@google/genai"

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const OUTPUT_PATH = resolve(OUT_DIR, "indochina-cabin-types.json")
const PAGE_DELAY_MS = 2000

const dryRun = process.argv.includes("--dry-run")

// --- Types ---

interface CabinType {
  name: string
  sizeSqm: number | null
  bedType: string | null
  viewType: string | null
  deckLocation: string | null
  description: string | null
  quantity: number | null
  amenities: string[]
  imageUrls: string[]
}

interface CruiseCabinData {
  slug: string
  sourceUrl: string
  extractedAt: string
  cabinTypes: CabinType[]
}

// --- Helpers ---

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function loadExisting(): CruiseCabinData[] {
  if (!existsSync(OUTPUT_PATH)) return []
  return JSON.parse(readFileSync(OUTPUT_PATH, "utf-8")).results ?? []
}

function save(results: CruiseCabinData[]): void {
  writeFileSync(
    OUTPUT_PATH,
    JSON.stringify({ updatedAt: new Date().toISOString(), results }, null, 2),
  )
}

// --- Playwright: extract cabin-relevant text + images ---

const EXTRACT_TEXT_JS = `(() => {
  var body = document.body.innerText;

  // Grab all image URLs that might be cabin-related (from src or data-src)
  var cabinImages = [];
  var imgs = document.querySelectorAll('img');
  for (var i = 0; i < imgs.length; i++) {
    var src = imgs[i].getAttribute('data-src') || imgs[i].getAttribute('src') || '';
    if (src.includes('lazy_placeholder') || src.includes('kksr') || !src.startsWith('http')) continue;
    var lower = src.toLowerCase();
    if (lower.includes('cabin') || lower.includes('suite') || lower.includes('room') ||
        lower.includes('deluxe') || lower.includes('premium') || lower.includes('junior') ||
        lower.includes('senior') || lower.includes('president') || lower.includes('family') ||
        lower.includes('honeymoon') || lower.includes('balcony') || lower.includes('terrace') ||
        lower.includes('triple') || lower.includes('double') || lower.includes('twin') ||
        lower.includes('ocean-') || lower.includes('panorama') || lower.includes('vip')) {
      cabinImages.push(src.replace(/-\\d+x\\d+\\./, '.'));
    }
  }
  // Deduplicate
  cabinImages = cabinImages.filter(function(v, i, a) { return a.indexOf(v) === i; });

  return { bodyText: body.slice(0, 12000), cabinImages: cabinImages };
})()`

// --- Gemini: parse cabin types from raw text ---

const SYSTEM_PROMPT = `You extract cabin/room type information from cruise ship product pages.

Given the raw text from a cruise product page, identify ALL distinct cabin/room types and extract structured data for each.

Return ONLY a JSON array. Each element:
{
  "name": "cabin type name (e.g. 'Ocean Deluxe Balcony Room')",
  "sizeSqm": number or null,
  "bedType": "e.g. Double/twin, King, etc." or null,
  "viewType": "e.g. Sea view, Private Balcony, etc." or null,
  "deckLocation": "e.g. Second Deck, First Floor, etc." or null,
  "description": "1-2 sentence description" or null,
  "quantity": number of this cabin type or null,
  "amenities": ["amenity1", "amenity2"] or []
}

Rules:
- Only include actual cabin/room types, NOT pricing tiers like "Single Cabin" or "Double/Twin" from price tables
- If the page has NO cabin type information (just generic mentions like "all cabins with..."), return []
- Clean up names: remove prefixes like the cruise name, remove trailing colons
- "Halong" → "Ha Long" in all text
- Return valid JSON only, no markdown fences`

async function extractWithLLM(
  ai: GoogleGenAI,
  bodyText: string,
  slug: string,
): Promise<CabinType[]> {
  const userPrompt = `Extract cabin types from this cruise page (${slug}):\n\n${bodyText}`

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: userPrompt,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      temperature: 0,
      maxOutputTokens: 4000,
    },
  })

  const text = response.text?.trim() || "[]"
  // Strip markdown fences if present
  const cleaned = text.replace(/^```json?\n?/i, "").replace(/\n?```$/i, "").trim()

  try {
    const parsed = JSON.parse(cleaned)
    if (!Array.isArray(parsed)) return []
    return parsed.map((c: Record<string, unknown>) => ({
      name: String(c.name || ""),
      sizeSqm: typeof c.sizeSqm === "number" ? c.sizeSqm : null,
      bedType: c.bedType ? String(c.bedType) : null,
      viewType: c.viewType ? String(c.viewType) : null,
      deckLocation: c.deckLocation ? String(c.deckLocation) : null,
      description: c.description ? String(c.description) : null,
      quantity: typeof c.quantity === "number" ? c.quantity : null,
      amenities: Array.isArray(c.amenities) ? c.amenities.map(String) : [],
      imageUrls: [], // populated later from image matching
    }))
  } catch {
    console.log(`  LLM JSON parse error for ${slug}`)
    return []
  }
}

// --- Match cabin images to cabin types by keyword matching ---

function matchImages(cabins: CabinType[], imageUrls: string[]): void {
  for (const cabin of cabins) {
    const keywords = cabin.name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 3 && !["with", "private", "room", "cabin", "the"].includes(w))

    for (const url of imageUrls) {
      const urlLower = url.toLowerCase()
      const matched = keywords.some((kw) => urlLower.includes(kw))
      if (matched && !cabin.imageUrls.includes(url)) {
        cabin.imageUrls.push(url)
      }
    }
  }
}

// --- Main ---

async function main() {
  console.log("=== Cabin Type Extraction (LLM) ===\n")

  const apiKey = process.env.GOOGLE_API_KEY
  if (!apiKey) {
    console.error("Missing GOOGLE_API_KEY in .env.local")
    process.exit(1)
  }

  const scrapedData = JSON.parse(readFileSync("scripts/output/scraped-tours-full.json", "utf-8"))
  const indoCruises = scrapedData.tours.filter(
    // biome-ignore lint/suspicious/noExplicitAny: scraped JSON
    (t: any) => t.source === "indochina" && t.slug?.includes("cruise"),
  )

  const slugToUrl = new Map<string, string>()
  // biome-ignore lint/suspicious/noExplicitAny: scraped JSON
  for (const t of indoCruises as any[]) {
    if (t.slug && t.sourceUrl) slugToUrl.set(t.slug, t.sourceUrl)
  }

  console.log(`Total cruise URLs: ${slugToUrl.size}`)

  if (dryRun) {
    console.log("\n--- DRY RUN ---")
    for (const [slug, url] of Array.from(slugToUrl.entries()).slice(0, 5)) {
      console.log(`  ${slug}: ${url}`)
    }
    return
  }

  const existing = loadExisting()
  const existingSlugs = new Set(existing.map((r) => r.slug))
  const remaining = Array.from(slugToUrl.entries()).filter(([slug]) => !existingSlugs.has(slug))

  console.log(`Already extracted: ${existingSlugs.size}`)
  console.log(`Remaining: ${remaining.length}\n`)

  if (remaining.length === 0) {
    console.log("All done.")
    printSummary(existing)
    return
  }

  const ai = new GoogleGenAI({ apiKey })

  const { chromium } = await import("@playwright/test")
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()

  const results = [...existing]
  let withCabins = 0
  let noCabins = 0
  let failed = 0

  try {
    for (let i = 0; i < remaining.length; i++) {
      const [slug, url] = remaining[i]
      process.stdout.write(`  [${i + 1}/${remaining.length}] ${slug}... `)

      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 })
        await delay(1500)

        const is404 = await page.evaluate(
          `document.body.innerText.includes("page can") && document.body.innerText.includes("found")`,
        )
        if (is404) {
          console.log("404")
          failed++
          continue
        }

        // Extract raw text + images via Playwright
        const raw = (await page.evaluate(EXTRACT_TEXT_JS)) as {
          bodyText: string
          cabinImages: string[]
        }

        // Send to Gemini Flash for structured extraction
        const cabins = await extractWithLLM(ai, raw.bodyText, slug)

        // Match images to cabin types
        if (cabins.length > 0) {
          matchImages(cabins, raw.cabinImages)
        }

        const entry: CruiseCabinData = {
          slug,
          sourceUrl: url,
          extractedAt: new Date().toISOString(),
          cabinTypes: cabins,
        }

        results.push(entry)

        if (cabins.length > 0) {
          withCabins++
          const names = cabins.map((c) => c.name).join(", ")
          console.log(`${cabins.length} cabin types: ${names.slice(0, 100)}`)
        } else {
          noCabins++
          console.log("no cabin data")
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.log(`FAILED: ${msg.slice(0, 100)}`)
        failed++
      }

      save(results)
      if (i < remaining.length - 1) await delay(PAGE_DELAY_MS)
    }
  } finally {
    await browser.close()
  }

  console.log(`\n=== Extraction Complete ===`)
  console.log(`With cabins: ${withCabins}, No data: ${noCabins}, Failed: ${failed}`)
  printSummary(results)
}

function printSummary(results: CruiseCabinData[]) {
  const withData = results.filter((r) => r.cabinTypes.length > 0)
  const totalTypes = withData.reduce((sum, r) => sum + r.cabinTypes.length, 0)
  const withSize = withData.reduce(
    (sum, r) => sum + r.cabinTypes.filter((c) => c.sizeSqm).length,
    0,
  )
  const withBed = withData.reduce(
    (sum, r) => sum + r.cabinTypes.filter((c) => c.bedType).length,
    0,
  )
  const withImages = withData.reduce(
    (sum, r) => sum + r.cabinTypes.filter((c) => c.imageUrls.length > 0).length,
    0,
  )

  console.log(`\n--- Summary ---`)
  console.log(`Total cruises: ${results.length}`)
  console.log(`Cruises with cabin data: ${withData.length}`)
  console.log(`Total cabin types: ${totalTypes}`)
  console.log(`  with size: ${withSize}/${totalTypes}`)
  console.log(`  with bed type: ${withBed}/${totalTypes}`)
  console.log(`  with images: ${withImages}/${totalTypes}`)

  if (withData.length > 0) {
    console.log(`\nCruises with cabin types:`)
    for (const r of withData) {
      const names = r.cabinTypes.map((c) => `${c.name}${c.sizeSqm ? ` (${c.sizeSqm}m²)` : ""}`).join(", ")
      console.log(`  ${r.slug}: ${names}`)
    }
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
