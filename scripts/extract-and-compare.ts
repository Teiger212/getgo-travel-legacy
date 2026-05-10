/**
 * Source-Compare Extraction Engine
 *
 * Re-extracts product content from source URLs using LLM (Gemini Flash)
 * and compares against current CMS data to find missing content and junk.
 *
 * Pipeline: Source URL → Firecrawl (markdown) → LLM extraction → Compare to CMS → Report
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/extract-and-compare.ts --slug halong-bay-luxury-day-cruise --report-only
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/extract-and-compare.ts --type cruise --limit 10
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/extract-and-compare.ts --source indochina --type tour --limit 5
 */

import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { GoogleGenAI } from "@google/genai"
import FirecrawlApp from "@mendable/firecrawl-js"
import { type ArrayDiff, diffScalar, diffStringArrays, type ScalarDiff } from "./lib/content-differ"
import {
  createAuditClient,
  fetchCruiseTranslations,
  fetchTourTranslations,
  type TranslationDoc,
} from "./lib/sanity-audit-client"

// --- CLI ---

const args = process.argv.slice(2)
const arg = (name: string, fallback?: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}

const slugFilter = arg("--slug")
const typeFilter = arg("--type") as "cruise" | "tour" | undefined
const sourceFilter = arg("--source") as "indochina" | "vietnamescape" | undefined
const limit = arg("--limit") ? Number.parseInt(arg("--limit")!) : undefined
const skipFetch = args.includes("--skip-fetch")
const reportOnly = args.includes("--report-only")
const dataset = arg("--dataset", "staging") ?? "staging"
const verbose = args.includes("--verbose")

// --- Paths ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const CACHE_DIR = resolve(OUT_DIR, "source-cache")
const SOURCE_MAP_PATH = resolve(OUT_DIR, "source-url-map.json")
const PROMPT_PATH = resolve(process.cwd(), "scripts/prompts/extract-product-content.md")

mkdirSync(CACHE_DIR, { recursive: true })

// --- Types ---

interface SourceMapEntry {
  slug: string
  type: "cruise" | "tour"
  url: string
  source: "indochina" | "vietnamescape"
}

export interface ExtractedItineraryActivity {
  time: string
  activity: string
}

export interface ExtractedItineraryDay {
  dayNumber: number
  title: string
  description: string | null
  meals: string | null
  accommodation: string | null
  activities: ExtractedItineraryActivity[] | null
}

export interface ExtractedCabin {
  name: string
  description: string
  amenities: string[]
  priceUsd: number | null
}

interface ExtractedContent {
  name: string | null
  description: string | null
  fullDescription: string | null
  price: number | null
  rating: number | null
  reviewCount: number | null
  durationDays: number | null
  durationNights: number | null
  includes: string[] | null
  excludes: string[] | null
  highlights: string[] | null
  itinerary: ExtractedItineraryDay[] | null
  cabinTypes: ExtractedCabin[] | null
}

/**
 * Rich diff: carries the raw source value for fields the apply step
 * decides how to merge (Portable Text, object arrays). `cmsHasValue` lets
 * append-only callers short-circuit without computing a structural diff.
 */
export interface RichDiff {
  source: unknown
  cmsHasValue: boolean
}

interface CompareResult {
  slug: string
  productType: "cruise" | "tour"
  sourceUrl: string
  source: "indochina" | "vietnamescape"
  fetchStatus: "ok" | "404" | "error" | "cached"
  extractionStatus: "ok" | "error"
  fields: {
    name?: ScalarDiff | null
    description?: ScalarDiff | null
    fullDescription?: RichDiff | null
    price?: ScalarDiff | null
    rating?: ScalarDiff | null
    durationDays?: ScalarDiff | null
    durationNights?: ScalarDiff | null
    includes?: ArrayDiff | null
    excludes?: ArrayDiff | null
    highlights?: ArrayDiff | null
    itinerary?: RichDiff | null
    cabinTypes?: RichDiff | null
  }
  summary: {
    totalMissing: number
    totalNeedsReview: number
    totalMatched: number
    fieldsCompared: number
    fieldsSkipped: number
  }
  error?: string
}

// --- Load source map ---

function loadSourceMap(): SourceMapEntry[] {
  const raw = JSON.parse(readFileSync(SOURCE_MAP_PATH, "utf-8")) as Record<string, string>
  const entries: SourceMapEntry[] = []
  for (const [key, url] of Object.entries(raw)) {
    const [type, ...slugParts] = key.split(":")
    const slug = slugParts.join(":")
    const source = url.includes("vietnamescape") ? "vietnamescape" : "indochina"
    entries.push({ slug, type: type as "cruise" | "tour", url, source })
  }
  return entries
}

// --- Fetch markdown via Firecrawl ---

async function fetchMarkdown(
  firecrawl: FirecrawlApp,
  url: string,
  slug: string,
): Promise<{ markdown: string; status: "ok" | "404" | "error" | "cached" }> {
  const cachePath = resolve(CACHE_DIR, `${slug}.md`)

  // Check cache
  if (skipFetch && existsSync(cachePath)) {
    return { markdown: readFileSync(cachePath, "utf-8"), status: "cached" }
  }

  try {
    // Ensure trailing slash for indochina URLs
    const fetchUrl = url.includes("indochinatodaytravel") && !url.endsWith("/") ? `${url}/` : url

    const result = await firecrawl.scrape(fetchUrl, {
      formats: ["markdown"],
      timeout: 30000,
      onlyMainContent: true,
      waitFor: 2000,
    })

    if (!result.markdown) {
      return { markdown: "", status: "error" }
    }

    // Cache the markdown
    writeFileSync(cachePath, result.markdown)
    return { markdown: result.markdown, status: "ok" }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg.includes("404") || msg.includes("not found")) {
      return { markdown: "", status: "404" }
    }
    return { markdown: "", status: "error" }
  }
}

// --- Playwright fallback for indochina accordion pages ---

let _playwrightBrowser: import("@playwright/test").Browser | null = null

async function getPlaywrightBrowser(): Promise<import("@playwright/test").Browser> {
  if (_playwrightBrowser) return _playwrightBrowser
  const { chromium } = await import("@playwright/test")
  _playwrightBrowser = await chromium.launch({ headless: true })
  return _playwrightBrowser
}

async function fetchWithPlaywright(
  url: string,
  slug: string,
): Promise<{ markdown: string; status: "ok" | "error" }> {
  const cachePath = resolve(CACHE_DIR, `${slug}.md`)

  try {
    const browser = await getPlaywrightBrowser()
    const page = await browser.newPage()
    const fetchUrl = url.endsWith("/") ? url : `${url}/`

    await page.goto(fetchUrl, { waitUntil: "networkidle", timeout: 30000 })

    // Click all accordion triggers to expand hidden content
    const accordionItems = page.locator(
      '.accordion-item, [class*="accordion"] summary, [class*="tab"] a, .tab.has-icon',
    )
    const count = await accordionItems.count()
    for (let i = 0; i < count; i++) {
      try {
        await accordionItems.nth(i).click({ timeout: 1000 })
        await page.waitForTimeout(300)
      } catch {
        // Some items may not be clickable
      }
    }

    // Wait for accordion content to render
    await page.waitForTimeout(500)

    // Extract page text as structured markdown
    const markdown = await page.evaluate(() => {
      const main =
        document.querySelector("main, .entry-content, #content, article") || document.body
      return (main as HTMLElement).innerText
    })

    await page.close()

    if (markdown) {
      writeFileSync(cachePath, markdown)
      return { markdown, status: "ok" }
    }
    return { markdown: "", status: "error" }
  } catch {
    return { markdown: "", status: "error" }
  }
}

async function closePlaywright(): Promise<void> {
  if (_playwrightBrowser) {
    await _playwrightBrowser.close()
    _playwrightBrowser = null
  }
}

// --- LLM extraction ---

function loadPromptTemplate(): string {
  return readFileSync(PROMPT_PATH, "utf-8")
}

function buildExtractionPrompt(
  template: string,
  productType: "cruise" | "tour",
  productName: string,
  markdown: string,
): string {
  // Strip the YAML-like header
  let prompt = template.replace(/^#.*\n\nVersion:.*\nModel:.*\nTemperature:.*\nThinking:.*\n/m, "")

  // Truncate to 60K chars. Gemini 2.5 Flash has 1M token context; 60K leaves
  // headroom for prompt + thinking + output and captures itinerary sections
  // that sit deep in indochina pages (Day 1 sometimes starts past 30KB after
  // the SEO-heavy header/sidebar).
  const truncatedMarkdown =
    markdown.length > 60000 ? `${markdown.slice(0, 60000)}\n\n[... truncated ...]` : markdown

  prompt = prompt
    .replace(/\{\{productType\}\}/g, productType)
    .replace(/\{\{productName\}\}/g, productName)
    .replace(/\{\{sourceMarkdown\}\}/g, truncatedMarkdown)

  return prompt
}

async function extractContent(
  ai: GoogleGenAI,
  productType: "cruise" | "tour",
  productName: string,
  markdown: string,
): Promise<ExtractedContent | null> {
  const template = loadPromptTemplate()
  const prompt = buildExtractionPrompt(template, productType, productName, markdown)

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        temperature: 0,
        thinkingConfig: { thinkingBudget: 0 },
        maxOutputTokens: 12000,
        responseMimeType: "application/json",
      },
    })

    const text = (response.text || "")
      .trim()
      .replace(/^```json?\n?/i, "")
      .replace(/\n?```$/i, "")
    const parsed = JSON.parse(text) as ExtractedContent
    return normalizeExtracted(parsed)
  } catch (e) {
    if (verbose) {
      console.error(`  extract error: ${e instanceof Error ? e.message : String(e)}`)
    }
    return null
  }
}

// --- Content normalization ---
// Brand/style rules from CLAUDE.md and docs/DESIGN.md.
// Applied to every extracted string before diffing/applying so we never
// write competitor-page spelling into our CMS.

const TEXT_REPLACEMENTS: Array<[RegExp, string]> = [
  // "Halong"/"halong" → "Ha Long" (two-word, both capitalized).
  // Already-correct "Ha Long" is unchanged. We require a leading non-letter
  // so words like "Mahalong" (none in practice) wouldn't be touched.
  [/(^|[^a-zA-Z])halong/g, "$1Ha Long"],
  [/(^|[^a-zA-Z])Halong/g, "$1Ha Long"],
  [/Ha long/g, "Ha Long"],
  // "tourist(s)" / "customer(s)" → "traveler(s)" per content rules.
  [/\btourists\b/g, "travelers"],
  [/\bTourists\b/g, "Travelers"],
  [/\btourist\b/g, "traveler"],
  [/\bTourist\b/g, "Traveler"],
  [/\bcustomers\b/g, "guests"],
  [/\bCustomers\b/g, "Guests"],
  [/\bcustomer\b/g, "guest"],
  [/\bCustomer\b/g, "Guest"],
]

function normalizeText(s: string | null): string | null {
  if (s === null || s === undefined) return s
  let out = s
  for (const [pattern, replacement] of TEXT_REPLACEMENTS) {
    out = out.replace(pattern, replacement)
  }
  return out
}

function normalizeArray(a: string[] | null): string[] | null {
  if (a === null) return null
  return a.map((s) => normalizeText(s) ?? s)
}

function normalizeExtracted(c: ExtractedContent): ExtractedContent {
  return {
    ...c,
    name: normalizeText(c.name),
    description: normalizeText(c.description),
    fullDescription: normalizeText(c.fullDescription),
    includes: normalizeArray(c.includes),
    excludes: normalizeArray(c.excludes),
    highlights: normalizeArray(c.highlights),
    itinerary:
      c.itinerary?.map((d) => ({
        ...d,
        title: normalizeText(d.title) ?? d.title,
        description: normalizeText(d.description),
        meals: normalizeText(d.meals),
        accommodation: normalizeText(d.accommodation),
        activities:
          d.activities?.map((a) => ({
            time: a.time,
            activity: normalizeText(a.activity) ?? a.activity,
          })) ?? null,
      })) ?? null,
    cabinTypes:
      c.cabinTypes?.map((cb) => ({
        ...cb,
        name: normalizeText(cb.name) ?? cb.name,
        description: normalizeText(cb.description) ?? cb.description,
        amenities: normalizeArray(cb.amenities) ?? cb.amenities,
      })) ?? null,
  }
}

// --- Compare extracted vs CMS ---

function richDiff(source: unknown, cmsHasValue: boolean): RichDiff | null {
  if (source === null || source === undefined) return null
  if (Array.isArray(source) && source.length === 0) return null
  if (typeof source === "string" && source.trim() === "") return null
  return { source, cmsHasValue }
}

function compareContent(
  extracted: ExtractedContent,
  cms: TranslationDoc,
): CompareResult["fields"] & { _summary: CompareResult["summary"] } {
  const fields: CompareResult["fields"] = {}
  let totalMissing = 0
  let totalNeedsReview = 0
  let totalMatched = 0
  let fieldsCompared = 0
  let fieldsSkipped = 0

  // Array fields (string arrays)
  for (const field of ["includes", "excludes", "highlights"] as const) {
    const diff = diffStringArrays(
      extracted[field],
      cms[field as keyof TranslationDoc] as string[] | null,
    )
    fields[field] = diff
    if (diff) {
      totalMissing += diff.missingFromCms.length
      totalNeedsReview += diff.cmsOnlyNeedsReview.length
      totalMatched += diff.matched.length
      fieldsCompared++
    } else {
      fieldsSkipped++
    }
  }

  // Scalar fields on translation doc
  fields.name = diffScalar(extracted.name, cms.name ?? null)
  fields.description = diffScalar(extracted.description, cms.description)
  fields.price = diffScalar(extracted.price, null) // price lives on parent doc, not translation
  fields.rating = diffScalar(extracted.rating, null)

  // Scalar fields on parent doc (cruise/tour, not translation)
  fields.durationDays = diffScalar(extracted.durationDays, cms.parentDurationDays)
  fields.durationNights = diffScalar(extracted.durationNights, cms.parentDurationNights)

  // Rich fields — append-only apply step decides what to merge
  fields.fullDescription = richDiff(extracted.fullDescription, cms.hasFullDescription)
  fields.itinerary = richDiff(
    extracted.itinerary,
    Array.isArray(cms.itinerary) && cms.itinerary.length > 0,
  )
  fields.cabinTypes = richDiff(
    extracted.cabinTypes,
    Array.isArray(cms.cabinTypes) && cms.cabinTypes.length > 0,
  )

  for (const f of [
    fields.name,
    fields.description,
    fields.fullDescription,
    fields.durationDays,
    fields.durationNights,
    fields.itinerary,
    fields.cabinTypes,
  ]) {
    if (f) fieldsCompared++
    else fieldsSkipped++
  }

  return {
    ...fields,
    _summary: { totalMissing, totalNeedsReview, totalMatched, fieldsCompared, fieldsSkipped },
  }
}

// --- Main ---

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

async function main() {
  console.log("=== Source-Compare Extraction Engine ===")
  console.log(`Dataset: ${dataset}`)
  if (slugFilter) console.log(`Slug: ${slugFilter}`)
  if (typeFilter) console.log(`Type: ${typeFilter}`)
  if (sourceFilter) console.log(`Source: ${sourceFilter}`)
  if (limit) console.log(`Limit: ${limit}`)
  if (skipFetch) console.log(`Using cached markdown`)
  console.log()

  // Init services
  const firecrawlKey = process.env.FIRECRAWL_API_KEY
  if (!firecrawlKey && !skipFetch) {
    console.error("Missing FIRECRAWL_API_KEY (set in .env.local or use --skip-fetch)")
    process.exit(1)
  }
  const firecrawl = firecrawlKey ? new FirecrawlApp({ apiKey: firecrawlKey }) : null

  const googleKey = process.env.GOOGLE_API_KEY
  if (!googleKey) {
    console.error("Missing GOOGLE_API_KEY")
    process.exit(1)
  }
  const ai = new GoogleGenAI({ apiKey: googleKey })

  const client = createAuditClient({ dataset })

  // Load source map
  const sourceMap = loadSourceMap()
  console.log(`Source map: ${sourceMap.length} entries`)

  // Load CMS data
  console.log("Fetching CMS data...")
  const [cruiseDocs, tourDocs] = await Promise.all([
    !typeFilter || typeFilter === "cruise" ? fetchCruiseTranslations(client) : [],
    !typeFilter || typeFilter === "tour" ? fetchTourTranslations(client) : [],
  ])

  // Index CMS docs by slug
  const cmsIndex = new Map<string, TranslationDoc>()
  for (const doc of [...cruiseDocs, ...tourDocs]) {
    if (doc.parentSlug) cmsIndex.set(doc.parentSlug, doc)
  }
  console.log(`CMS docs loaded: ${cmsIndex.size}`)

  // Filter source entries
  let entries = sourceMap
  if (slugFilter) entries = entries.filter((e) => e.slug === slugFilter)
  if (typeFilter) entries = entries.filter((e) => e.type === typeFilter)
  if (sourceFilter) entries = entries.filter((e) => e.source === sourceFilter)
  if (limit) entries = entries.slice(0, limit)

  console.log(`\nProcessing ${entries.length} products...\n`)

  const results: CompareResult[] = []
  let fetchOk = 0
  let fetchFail = 0
  let extractOk = 0
  let extractFail = 0

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]
    const cms = cmsIndex.get(entry.slug)

    // Fetch markdown
    let markdown = ""
    let fetchStatus: CompareResult["fetchStatus"] = "error"

    if (firecrawl || skipFetch) {
      const fetched = await fetchMarkdown(firecrawl!, entry.url, entry.slug)
      markdown = fetched.markdown
      fetchStatus = fetched.status

      if (fetchStatus === "ok" || fetchStatus === "cached") fetchOk++
      else fetchFail++
    }

    if (!markdown) {
      results.push({
        slug: entry.slug,
        productType: entry.type,
        sourceUrl: entry.url,
        source: entry.source,
        fetchStatus,
        extractionStatus: "error",
        fields: {},
        summary: {
          totalMissing: 0,
          totalNeedsReview: 0,
          totalMatched: 0,
          fieldsCompared: 0,
          fieldsSkipped: 0,
        },
        error: `Fetch failed: ${fetchStatus}`,
      })
      if (verbose) console.log(`  ✗ ${entry.slug}: fetch ${fetchStatus}`)
      continue
    }

    // Extract via LLM
    const productName = cms?.name || entry.slug.replace(/-/g, " ")
    let extracted = await extractContent(ai, entry.type, productName, markdown)

    // Playwright fallback: if indochina page returned null includes/excludes
    // (accordion content not rendered), retry with Playwright
    if (
      extracted &&
      extracted.includes === null &&
      extracted.excludes === null &&
      entry.source === "indochina"
    ) {
      if (verbose) console.log(`    → Playwright fallback for accordion content...`)
      const pw = await fetchWithPlaywright(entry.url, entry.slug)
      if (pw.status === "ok" && pw.markdown) {
        const retried = await extractContent(ai, entry.type, productName, pw.markdown)
        if (retried && (retried.includes !== null || retried.excludes !== null)) {
          // Merge: keep Playwright extraction for missing fields, keep original for others
          extracted = {
            ...extracted,
            name: retried.name ?? extracted.name,
            description: retried.description ?? extracted.description,
            fullDescription: retried.fullDescription ?? extracted.fullDescription,
            durationDays: retried.durationDays ?? extracted.durationDays,
            durationNights: retried.durationNights ?? extracted.durationNights,
            includes: retried.includes ?? extracted.includes,
            excludes: retried.excludes ?? extracted.excludes,
            highlights: retried.highlights ?? extracted.highlights,
            itinerary: retried.itinerary ?? extracted.itinerary,
            cabinTypes: retried.cabinTypes ?? extracted.cabinTypes,
          }
          fetchStatus = "ok"
        }
      }
    }

    if (!extracted) {
      extractFail++
      results.push({
        slug: entry.slug,
        productType: entry.type,
        sourceUrl: entry.url,
        source: entry.source,
        fetchStatus,
        extractionStatus: "error",
        fields: {},
        summary: {
          totalMissing: 0,
          totalNeedsReview: 0,
          totalMatched: 0,
          fieldsCompared: 0,
          fieldsSkipped: 0,
        },
        error: "LLM extraction failed",
      })
      if (verbose) console.log(`  ✗ ${entry.slug}: extraction failed`)
      continue
    }

    extractOk++

    // Compare
    if (cms) {
      const { _summary, ...fields } = compareContent(extracted, cms)
      const result: CompareResult = {
        slug: entry.slug,
        productType: entry.type,
        sourceUrl: entry.url,
        source: entry.source,
        fetchStatus,
        extractionStatus: "ok",
        fields,
        summary: _summary,
      }
      results.push(result)

      if (verbose) {
        const { totalMissing, totalNeedsReview, totalMatched } = _summary
        console.log(
          `  ${totalMissing > 0 || totalNeedsReview > 0 ? "~" : "✓"} ${entry.slug}: +${totalMissing} missing, ?${totalNeedsReview} review, =${totalMatched} matched`,
        )
      } else {
        const marker = _summary.totalMissing > 0 || _summary.totalNeedsReview > 0 ? "~" : "."
        process.stdout.write(marker)
        if ((i + 1) % 60 === 0) process.stdout.write("\n")
      }
    } else {
      results.push({
        slug: entry.slug,
        productType: entry.type,
        sourceUrl: entry.url,
        source: entry.source,
        fetchStatus,
        extractionStatus: "ok",
        fields: {},
        summary: {
          totalMissing: 0,
          totalNeedsReview: 0,
          totalMatched: 0,
          fieldsCompared: 0,
          fieldsSkipped: 0,
        },
        error: "No CMS doc found for slug",
      })
      if (verbose) console.log(`  ? ${entry.slug}: no CMS doc`)
    }

    // Rate limit: 200ms between LLM calls
    if (i < entries.length - 1) await delay(200)
  }

  if (!verbose) console.log()

  // Cleanup Playwright if it was used
  await closePlaywright()

  // --- Summary ---
  console.log("\n=== Summary ===\n")
  console.log(`Products processed: ${entries.length}`)
  console.log(`Fetch: ${fetchOk} ok, ${fetchFail} failed`)
  console.log(`Extraction: ${extractOk} ok, ${extractFail} failed`)

  const compared = results.filter((r) => r.extractionStatus === "ok" && !r.error)
  const totalMissing = compared.reduce((s, r) => s + r.summary.totalMissing, 0)
  const totalNeedsReview = compared.reduce((s, r) => s + r.summary.totalNeedsReview, 0)
  const totalMatched = compared.reduce((s, r) => s + r.summary.totalMatched, 0)

  console.log(`\nContent comparison (${compared.length} products):`)
  console.log(`  Missing from CMS: ${totalMissing} items (potential enrichment)`)
  console.log(`  CMS-only (needs review): ${totalNeedsReview} items`)
  console.log(`  Matched: ${totalMatched} items`)

  // Top products with most missing content
  const byMissing = [...compared]
    .sort((a, b) => b.summary.totalMissing - a.summary.totalMissing)
    .slice(0, 10)
  if (byMissing.length > 0 && byMissing[0].summary.totalMissing > 0) {
    console.log("\nMost missing content:")
    for (const r of byMissing) {
      if (r.summary.totalMissing === 0) break
      console.log(
        `  ${r.slug}: ${r.summary.totalMissing} missing, ${r.summary.totalNeedsReview} junk`,
      )
    }
  }

  // --- Write report ---
  const ts = new Date().toISOString().replace(/[:.]/g, "-")
  const reportPath = resolve(OUT_DIR, `source-compare-${ts}.json`)

  writeFileSync(
    reportPath,
    JSON.stringify(
      {
        metadata: {
          generatedAt: new Date().toISOString(),
          dataset,
          productsProcessed: entries.length,
          fetchOk,
          fetchFail,
          extractOk,
          extractFail,
          totalMissing,
          totalNeedsReview,
          totalMatched,
        },
        results,
      },
      null,
      2,
    ),
  )

  console.log(`\nReport: ${reportPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
