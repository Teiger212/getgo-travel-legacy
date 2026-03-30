/**
 * Smart Match Tours — Phase 5 Content Sourcing
 *
 * Multi-signal tour matching that fetches page titles from source URLs,
 * extracts semantic features (locations, duration, tour type, attractions),
 * and scores matches using weighted signals with hard location penalties.
 *
 * Output:
 *   scripts/output/enriched-scraped-tours.json   — scraped tours with fetched titles
 *   scripts/output/smart-match-results.json      — detailed match results
 *   scripts/output/smart-match-summary.csv        — human-readable CSV summary
 *
 * Usage:
 *   pnpm exec tsx scripts/smart-match-tours.ts
 *   pnpm exec tsx scripts/smart-match-tours.ts --skip-fetch
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- Environment ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const apiToken = process.env.SANITY_API_TOKEN
const apiVersion = "2024-01-01"

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
  process.exit(1)
}

if (!apiToken) {
  console.error("Missing SANITY_API_TOKEN in .env.local")
  process.exit(1)
}

const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token: apiToken })

const outDir = resolve(process.cwd(), "scripts/output")
mkdirSync(outDir, { recursive: true })

const skipFetch = process.argv.includes("--skip-fetch")

// --- Types ---

// biome-ignore lint/suspicious/noExplicitAny: Sanity data is untyped at query time
type SanityDoc = Record<string, any>

interface ExtractedFeatures {
  locations: string[]
  duration: string
  tourType: string
  attractions: string[]
}

interface ScrapedTourEnriched {
  slug: string
  sourceUrl: string
  source: string
  fetchedTitle: string
  fetchError?: string
}

interface MatchBreakdown {
  titleSim: number
  locationScore: number
  durationScore: number
  attractionScore: number
}

interface MatchEntry {
  sanitySlug: string
  sanityName: string
  score: number
  breakdown: MatchBreakdown
  sanityFeatures: ExtractedFeatures
}

interface SmartMatchResult {
  scrapedSlug: string
  fetchedTitle: string
  sourceUrl: string
  source: string
  extractedFeatures: ExtractedFeatures
  action: "likely-match" | "possible-match" | "new-tour" | "category-page"
  confidence: number
  matches: MatchEntry[]
}

// --- Location dictionary ---
// Canonical name -> aliases that appear in slugs/titles

const LOCATION_ALIASES: Record<string, string[]> = {
  hanoi: ["hanoi", "ha-noi", "ha noi"],
  hcmc: ["ho-chi-minh", "hcmc", "saigon", "ho chi minh", "sai gon"],
  "da-nang": ["da-nang", "danang", "da nang"],
  "hoi-an": ["hoi-an", "hoian", "hoi an"],
  hue: ["hue", "huế"],
  "ninh-binh": ["ninh-binh", "ninh binh", "ninhbinh"],
  sapa: ["sapa", "sa-pa", "sa pa"],
  "ha-long": ["ha-long", "halong", "ha long", "halongbay", "ha-long-bay", "halong-bay"],
  "lan-ha": ["lan-ha", "lan ha", "lanha"],
  "bai-tu-long": ["bai-tu-long", "bai tu long"],
  mekong: ["mekong", "mekong-delta", "mekong delta", "ben-tre", "ben tre"],
  "cu-chi": ["cu-chi", "cu chi", "cuchi"],
  "phong-nha": ["phong-nha", "phong nha", "phongnha"],
  "quang-binh": ["quang-binh", "quang binh"],
  "nha-trang": ["nha-trang", "nha trang", "nhatrang"],
  "da-lat": ["da-lat", "dalat", "da lat"],
  "phu-quoc": ["phu-quoc", "phu quoc", "phuquoc"],
  "ba-na": ["ba-na", "ba na", "bana", "ba-na-hills", "ba na hills"],
  "cham-island": ["cham-island", "cham island", "cu-lao-cham"],
  "tam-coc": ["tam-coc", "tam coc", "tamcoc"],
  "mua-cave": ["mua-cave", "mua cave", "hang-mua", "hang mua"],
  "hoa-lu": ["hoa-lu", "hoa lu", "hoalu"],
  "pu-luong": ["pu-luong", "pu luong", "puluong"],
  "vung-tau": ["vung-tau", "vung tau", "vungtau"],
  "can-gio": ["can-gio", "can gio"],
  "mai-chau": ["mai-chau", "mai chau", "maichau"],
  "ba-be": ["ba-be", "ba be", "babe", "ba-be-lake"],
  "trang-an": ["trang-an", "trang an"],
  "bai-dinh": ["bai-dinh", "bai dinh"],
  "bat-trang": ["bat-trang", "bat trang"],
  "cuc-phuong": ["cuc-phuong", "cuc phuong"],
  "ban-gioc": ["ban-gioc", "ban gioc", "ban-goc"],
  "bac-ha": ["bac-ha", "bac ha"],
  cambodia: ["cambodia", "angkor", "siem-reap", "siem reap"],
}

// --- Attraction dictionary ---

const ATTRACTION_ALIASES: Record<string, string[]> = {
  "golden-bridge": ["golden-bridge", "golden bridge"],
  "ba-na-hills": ["ba-na-hills", "ba na hills", "bana hills", "ba-na-hill"],
  "cu-chi-tunnels": ["cu-chi-tunnels", "cu chi tunnels", "cu-chi-tunnel"],
  "marble-mountain": ["marble-mountain", "marble mountains", "marble mountain"],
  "my-son-sanctuary": ["my-son", "my son", "my-son-sanctuary"],
  "perfume-pagoda": ["perfume-pagoda", "perfume pagoda"],
  "coconut-forest": ["coconut-forest", "coconut forest", "bay-mau", "bay mau"],
  "monkey-island": ["monkey-island", "monkey island"],
  "imperial-city": ["imperial-city", "imperial city", "imperial citadel"],
  "ancient-town": ["ancient-town", "ancient town"],
  "tam-coc-boat": ["tam-coc", "tam coc"],
  "mua-cave-peak": ["mua-cave", "mua cave", "hang-mua", "hang mua", "mua-peak", "mua peak"],
  "trang-an-complex": ["trang-an", "trang an"],
  "bai-dinh-pagoda": ["bai-dinh", "bai dinh"],
  "duong-lam-village": ["duong-lam", "duong lam"],
}

// --- Category page detection patterns ---

const CATEGORY_PATTERNS = [
  /^vietnam-tours$/,
  /^vietnam-group-tours$/,
  /^vietnam-private-tours$/,
  /^vietnam-family-tours$/,
  /^vietnam-beach-holidays$/,
  /^vietnam-holiday$/,
  /^vietnam-tour-packages$/,
  /^gourmet-vietnam-tours$/,
  /^vietnam-and-cambodia-tours$/,
  /^cambodia-tours$/,
  /^siem-reap-tours$/,
  /^vietnam-tour-packages-from-[\w-]+$/,
  /^vietnam-package-tours-from-[\w-]+$/,
  /^day-trips-from-[\w-]+$/,
  /^day-tours-from-[\w-]+$/,
  /^[\w-]+-tours-from-[\w-]+$/,
  /^(sapa|hanoi|saigon|ho-chi-minh|ninh-binh|mekong-boat)-tours$/,
  /^[\w-]+-tour-packages$/,
  /^[\w-]+-group-tours$/,
  /^north-vietnam-tours$/,
]

// --- Helpers ---

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function cleanSlug(slug: string): string {
  return slug.replace(/\.html$/, "").toLowerCase()
}

function slugToWords(slug: string): string {
  return cleanSlug(slug).replace(/-/g, " ")
}

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

function wordSet(s: string): Set<string> {
  return new Set(
    normalizeText(s)
      .replace(/-/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1),
  )
}

function jaccardSimilarity(a: string, b: string): number {
  const setA = wordSet(a)
  const setB = wordSet(b)
  if (setA.size === 0 && setB.size === 0) return 0
  const intersection = [...setA].filter((w) => setB.has(w)).length
  const union = new Set([...setA, ...setB]).size
  return union === 0 ? 0 : intersection / union
}

// --- Feature extraction ---

function extractLocations(text: string): string[] {
  const normalized = normalizeText(text)
  const found: string[] = []
  for (const [canonical, aliases] of Object.entries(LOCATION_ALIASES)) {
    for (const alias of aliases) {
      if (normalized.includes(alias)) {
        found.push(canonical)
        break
      }
    }
  }
  return found
}

function extractAttractions(text: string): string[] {
  const normalized = normalizeText(text)
  const found: string[] = []
  for (const [canonical, aliases] of Object.entries(ATTRACTION_ALIASES)) {
    for (const alias of aliases) {
      if (normalized.includes(alias)) {
        found.push(canonical)
        break
      }
    }
  }
  return found
}

function extractDuration(text: string): string {
  const normalized = normalizeText(text)

  // Match "Xd Yn" or "X day Y night" patterns
  const daysNights = normalized.match(/(\d+)\s*d\s*(\d+)\s*n/)
  if (daysNights) return `${daysNights[1]}-day`

  // Match "X-day" or "X day" patterns
  const nDay = normalized.match(/(\d+)[\s-]*day/)
  if (nDay) return `${nDay[1]}-day`

  // Match "X days" patterns
  const nDays = normalized.match(/(\d+)\s*days/)
  if (nDays) return `${nDays[1]}-day`

  // Match "in X week(s)"
  const nWeek = normalized.match(/(\d+)\s*week/)
  if (nWeek) return `${Number(nWeek[1]) * 7}-day`

  // Match "half-day" or "half day"
  if (/half[\s-]*day/.test(normalized)) return "half-day"

  // Match "full-day" or "full day" or "one-day" or "1 day"
  if (/full[\s-]*day/.test(normalized) || /one[\s-]*day/.test(normalized)) return "1-day"

  return ""
}

function extractTourType(text: string, duration: string): string {
  const normalized = normalizeText(text)

  if (/cruise/.test(normalized)) return "cruise"
  if (/half[\s-]*day/.test(normalized)) return "half-day-tour"
  if (/city[\s-]*tour/.test(normalized) || /sightseeing/.test(normalized)) return "city-tour"

  if (duration) {
    const dayMatch = duration.match(/^(\d+)-day$/)
    if (dayMatch) {
      const days = Number(dayMatch[1])
      if (days === 1) return "day-trip"
      if (days >= 2) return "multi-day"
    }
    if (duration === "half-day") return "half-day-tour"
  }

  if (/day[\s-]*trip/.test(normalized) || /day[\s-]*tour/.test(normalized)) return "day-trip"
  if (/package/.test(normalized)) return "package"

  return "tour"
}

function extractFeatures(text: string): ExtractedFeatures {
  const locations = extractLocations(text)
  const duration = extractDuration(text)
  const tourType = extractTourType(text, duration)
  const attractions = extractAttractions(text)
  return { locations, duration, tourType, attractions }
}

// --- Category page detection ---

function isCategoryPage(slug: string, fetchedTitle: string): boolean {
  const clean = cleanSlug(slug)

  for (const pattern of CATEGORY_PATTERNS) {
    if (pattern.test(clean)) return true
  }

  // Check fetched title for category signals
  const titleLower = fetchedTitle.toLowerCase()
  if (
    /top \d+ .* tours/.test(titleLower) ||
    /best .* tours in \d{4}/.test(titleLower) ||
    /tour packages from/.test(titleLower)
  ) {
    return true
  }

  return false
}

// --- Step 1: Fetch page titles ---

async function fetchPageTitle(url: string): Promise<{ title: string; error?: string }> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html",
      },
      redirect: "follow",
    })
    clearTimeout(timeout)

    if (!response.ok) {
      return { title: "", error: `HTTP ${response.status}` }
    }

    // Read only the first 16KB to find the <title> tag
    const reader = response.body?.getReader()
    if (!reader) return { title: "", error: "No response body" }

    let html = ""
    const decoder = new TextDecoder()
    let bytesRead = 0
    const maxBytes = 16384

    while (bytesRead < maxBytes) {
      const { done, value } = await reader.read()
      if (done) break
      html += decoder.decode(value, { stream: true })
      bytesRead += value.length

      // Check if we have the title tag already
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
      if (titleMatch) {
        reader.cancel()
        return {
          title: titleMatch[1]
            .replace(/\s+/g, " ")
            .replace(/&#8211;/g, "-")
            .replace(/&#8217;/g, "'")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#039;/g, "'")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .trim(),
        }
      }
    }
    reader.cancel()

    return { title: "", error: "No <title> found in first 16KB" }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error"
    return { title: "", error: message }
  }
}

async function enrichScrapedTours(
  tours: SanityDoc[],
  source: string,
): Promise<ScrapedTourEnriched[]> {
  const enriched: ScrapedTourEnriched[] = []

  for (let i = 0; i < tours.length; i++) {
    const tour = tours[i]
    const slug = tour.slug ?? ""
    const sourceUrl = tour.sourceUrl ?? ""

    process.stdout.write(`  [${i + 1}/${tours.length}] ${slug.substring(0, 50).padEnd(50)} `)

    if (!sourceUrl) {
      console.log("(no URL)")
      enriched.push({ slug, sourceUrl, source, fetchedTitle: "" })
      continue
    }

    const { title, error } = await fetchPageTitle(sourceUrl)

    if (error) {
      console.log(`ERROR: ${error}`)
      enriched.push({ slug, sourceUrl, source, fetchedTitle: "", fetchError: error })
    } else {
      const truncated = title.length > 60 ? `${title.substring(0, 57)}...` : title
      console.log(`"${truncated}"`)
      enriched.push({ slug, sourceUrl, source, fetchedTitle: title })
    }

    // Respectful delay between requests
    if (i < tours.length - 1) {
      await sleep(300)
    }
  }

  return enriched
}

// --- Step 2: Sanity data ---

async function fetchSanityTours(): Promise<{
  tours: SanityDoc[]
  tourTranslations: SanityDoc[]
}> {
  console.log("Fetching existing Sanity tours...")

  const [tours, tourTranslations] = await Promise.all([
    client.fetch<SanityDoc[]>(
      `*[_type == "tour"]{ _id, internalName, "slug": slug.current, region, price, durationDays }`,
    ),
    client.fetch<SanityDoc[]>(
      `*[_type == "tourTranslation" && language == "en"]{ _id, "tourId": tour->._id, "tourSlug": tour->.slug.current, name, description, highlights, includes, excludes }`,
    ),
  ])

  console.log(`  Sanity tours: ${tours.length}, English translations: ${tourTranslations.length}`)
  return { tours, tourTranslations }
}

// --- Step 3: Matching ---

function getSanityTourName(tour: SanityDoc, translations: SanityDoc[]): string {
  const translation = translations.find((t) => t.tourId === tour._id)
  if (translation?.name) return translation.name
  if (tour.internalName) return tour.internalName
  return slugToWords(tour.slug ?? "")
}

function scoreTitleSimilarity(scrapedTitle: string, sanityName: string): number {
  if (!scrapedTitle || !sanityName) return 0

  // Clean the fetched title (remove site name suffixes like " - Vietnam Escape Tours")
  const cleanTitle = scrapedTitle
    .replace(/\s*[-|]\s*(indochina|vietnam|vietnamescape|escape|tours?|travel).*$/i, "")
    .trim()

  return jaccardSimilarity(cleanTitle, sanityName)
}

function scoreLocations(
  scrapedLocs: string[],
  sanityLocs: string[],
): {
  score: number
  hardMismatch: boolean
} {
  if (scrapedLocs.length === 0 && sanityLocs.length === 0) {
    return { score: 0.5, hardMismatch: false }
  }
  if (scrapedLocs.length === 0 || sanityLocs.length === 0) {
    return { score: 0.2, hardMismatch: false }
  }

  const overlap = scrapedLocs.filter((l) => sanityLocs.includes(l))
  const union = new Set([...scrapedLocs, ...sanityLocs])

  // Primary location = first extracted location (usually the main city)
  const scrapedPrimary = scrapedLocs[0]
  const sanityPrimary = sanityLocs[0]

  // Hard mismatch: primary locations are different major cities
  const majorCities = ["hanoi", "hcmc", "da-nang", "hoi-an", "hue", "nha-trang", "da-lat", "sapa"]
  const scrapedIsMajorCity = majorCities.includes(scrapedPrimary)
  const sanityIsMajorCity = majorCities.includes(sanityPrimary)

  if (scrapedIsMajorCity && sanityIsMajorCity && scrapedPrimary !== sanityPrimary) {
    return { score: 0, hardMismatch: true }
  }

  // Jaccard on locations
  const score = overlap.length / union.size
  return { score, hardMismatch: false }
}

function scoreDuration(scrapedDur: string, sanityDur: string): number {
  if (!scrapedDur && !sanityDur) return 0.5
  if (!scrapedDur || !sanityDur) return 0.3

  if (scrapedDur === sanityDur) return 1.0

  // Parse day counts for partial credit
  const parseDays = (d: string): number => {
    if (d === "half-day") return 0.5
    const m = d.match(/^(\d+)-day$/)
    return m ? Number(m[1]) : 0
  }

  const a = parseDays(scrapedDur)
  const b = parseDays(sanityDur)
  if (a > 0 && b > 0) {
    const diff = Math.abs(a - b)
    if (diff === 0) return 1.0
    if (diff <= 1) return 0.6
    if (diff <= 2) return 0.3
    return 0
  }

  return 0
}

function scoreAttractions(scrapedAttr: string[], sanityAttr: string[]): number {
  if (scrapedAttr.length === 0 && sanityAttr.length === 0) return 0.5
  if (scrapedAttr.length === 0 || sanityAttr.length === 0) return 0.2

  const overlap = scrapedAttr.filter((a) => sanityAttr.includes(a))
  const union = new Set([...scrapedAttr, ...sanityAttr])
  return overlap.length / union.size
}

function computeMatch(
  scrapedFeatures: ExtractedFeatures,
  scrapedTitle: string,
  sanityTour: SanityDoc,
  sanityName: string,
  _sanityTranslations: SanityDoc[],
): MatchEntry {
  // Build text for sanity feature extraction: combine name + slug
  const sanityText = `${sanityName} ${slugToWords(sanityTour.slug ?? "")}`
  const sanityFeatures = extractFeatures(sanityText)

  // If Sanity has durationDays field, use it
  if (sanityTour.durationDays) {
    sanityFeatures.duration = `${sanityTour.durationDays}-day`
  }

  const titleSim = scoreTitleSimilarity(scrapedTitle, sanityName)
  const { score: locationScore, hardMismatch } = scoreLocations(
    scrapedFeatures.locations,
    sanityFeatures.locations,
  )
  const durationScore = scoreDuration(scrapedFeatures.duration, sanityFeatures.duration)
  const attractionScore = scoreAttractions(scrapedFeatures.attractions, sanityFeatures.attractions)

  // Weighted combination
  let score = titleSim * 0.3 + locationScore * 0.35 + durationScore * 0.15 + attractionScore * 0.2

  // Hard penalty: if primary locations are different cities, cap at 0.2
  if (hardMismatch) {
    score = Math.min(score, 0.2)
  }

  return {
    sanitySlug: sanityTour.slug ?? "",
    sanityName,
    score: Math.round(score * 1000) / 1000,
    breakdown: {
      titleSim: Math.round(titleSim * 1000) / 1000,
      locationScore: Math.round(locationScore * 1000) / 1000,
      durationScore: Math.round(durationScore * 1000) / 1000,
      attractionScore: Math.round(attractionScore * 1000) / 1000,
    },
    sanityFeatures,
  }
}

function determineAction(
  slug: string,
  fetchedTitle: string,
  topScore: number,
): "likely-match" | "possible-match" | "new-tour" | "category-page" {
  if (isCategoryPage(slug, fetchedTitle)) return "category-page"
  if (topScore >= 0.75) return "likely-match"
  if (topScore >= 0.45) return "possible-match"
  return "new-tour"
}

// --- Step 5: Output ---

function writeCSV(results: SmartMatchResult[]): void {
  const header = [
    "Source",
    "Scraped Slug",
    "Fetched Title",
    "Action",
    "Confidence",
    "#1 Match (Sanity)",
    "#1 Score",
    "#1 Breakdown",
    "#2 Match",
    "#2 Score",
    "Source URL",
    "Sanity URL",
  ].join(",")

  const rows = results.map((r) => {
    const m1 = r.matches[0]
    const m2 = r.matches[1]
    const breakdown1 = m1
      ? `title=${m1.breakdown.titleSim} loc=${m1.breakdown.locationScore} dur=${m1.breakdown.durationScore} attr=${m1.breakdown.attractionScore}`
      : ""
    const sanityUrl = m1 ? `https://getgo.vn/tours/${m1.sanitySlug}` : ""

    return [
      csvEscape(r.source),
      csvEscape(r.scrapedSlug),
      csvEscape(r.fetchedTitle),
      r.action,
      r.confidence.toFixed(3),
      m1 ? csvEscape(m1.sanityName) : "",
      m1 ? m1.score.toFixed(3) : "",
      csvEscape(breakdown1),
      m2 ? csvEscape(m2.sanityName) : "",
      m2 ? m2.score.toFixed(3) : "",
      csvEscape(r.sourceUrl),
      csvEscape(sanityUrl),
    ].join(",")
  })

  writeFileSync(resolve(outDir, "smart-match-summary.csv"), [header, ...rows].join("\n"), "utf-8")
}

function csvEscape(s: string): string {
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

function printSummary(results: SmartMatchResult[]): void {
  const likelyMatches = results.filter((r) => r.action === "likely-match")
  const possibleMatches = results.filter((r) => r.action === "possible-match")
  const newTours = results.filter((r) => r.action === "new-tour")
  const categoryPages = results.filter((r) => r.action === "category-page")

  console.log(`\n${"=".repeat(70)}`)
  console.log("SMART MATCH RESULTS")
  console.log("=".repeat(70))
  console.log(`Total scraped tours:   ${results.length}`)
  console.log(`  Likely matches:      ${likelyMatches.length}`)
  console.log(`  Possible matches:    ${possibleMatches.length}`)
  console.log(`  New tours:           ${newTours.length}`)
  console.log(`  Category pages:      ${categoryPages.length}`)

  if (likelyMatches.length > 0) {
    console.log("\n--- LIKELY MATCHES (>= 0.75) ---")
    for (const r of likelyMatches) {
      const m = r.matches[0]
      console.log(
        `  ${r.scrapedSlug.substring(0, 45).padEnd(45)} -> ${m.sanityName.substring(0, 35).padEnd(35)} (${m.score.toFixed(3)})`,
      )
    }
  }

  if (possibleMatches.length > 0) {
    console.log("\n--- POSSIBLE MATCHES (0.45 - 0.74) ---")
    for (const r of possibleMatches) {
      const m = r.matches[0]
      console.log(
        `  ${r.scrapedSlug.substring(0, 45).padEnd(45)} -> ${m.sanityName.substring(0, 35).padEnd(35)} (${m.score.toFixed(3)})`,
      )
    }
  }

  if (newTours.length > 0) {
    console.log("\n--- NEW TOURS (< 0.45, no match) ---")
    for (const r of newTours) {
      const title = r.fetchedTitle
        ? r.fetchedTitle.substring(0, 50)
        : slugToWords(r.scrapedSlug).substring(0, 50)
      console.log(`  ${r.scrapedSlug.substring(0, 45).padEnd(45)} "${title}"`)
    }
  }

  if (categoryPages.length > 0) {
    console.log("\n--- CATEGORY PAGES (filtered) ---")
    for (const r of categoryPages) {
      console.log(`  ${r.scrapedSlug}`)
    }
  }

  console.log(`\n${"=".repeat(70)}`)
  console.log("Output files:")
  console.log("  scripts/output/enriched-scraped-tours.json")
  console.log("  scripts/output/smart-match-results.json")
  console.log("  scripts/output/smart-match-summary.csv")
  console.log("=".repeat(70))
}

// --- Load scraped files ---

function loadScrapedTours(filename: string): SanityDoc[] {
  const path = resolve(outDir, filename)
  try {
    const raw = readFileSync(path, "utf-8")
    const parsed = JSON.parse(raw)
    return parsed.tours ?? []
  } catch {
    console.warn(`  WARNING: Could not read ${filename} -- skipping`)
    return []
  }
}

// --- Main ---

async function main() {
  console.log("Smart Match Tours")
  console.log("=================\n")

  // Step 1: Fetch or load enriched data
  let allEnriched: ScrapedTourEnriched[] = []
  const enrichedPath = resolve(outDir, "enriched-scraped-tours.json")

  if (skipFetch && existsSync(enrichedPath)) {
    console.log("Loading cached enriched data (--skip-fetch)...")
    const raw = readFileSync(enrichedPath, "utf-8")
    allEnriched = JSON.parse(raw)
    console.log(`  Loaded ${allEnriched.length} enriched tours from cache`)
  } else {
    console.log("Loading scraped files...")
    const indochinaTours = loadScrapedTours("scraped-indochina.json")
    const vietnamEscapeTours = loadScrapedTours("scraped-vietnamescape-tours.json")

    console.log(`  Indochina tours: ${indochinaTours.length}`)
    console.log(`  Vietnam Escape tours: ${vietnamEscapeTours.length}`)

    console.log("\nFetching page titles from source URLs...")
    console.log("  (This may take a few minutes -- be patient)\n")

    console.log("--- Indochina Today Travel ---")
    const enrichedIndochina = await enrichScrapedTours(indochinaTours, "indochina")

    console.log("\n--- Vietnam Escape Tours ---")
    const enrichedVietnamEscape = await enrichScrapedTours(
      vietnamEscapeTours,
      "vietnamescape-tours",
    )

    allEnriched = [...enrichedIndochina, ...enrichedVietnamEscape]

    // Save enriched data
    writeFileSync(enrichedPath, JSON.stringify(allEnriched, null, 2), "utf-8")
    console.log(`\nSaved enriched data: ${enrichedPath}`)

    const fetchErrors = allEnriched.filter((t) => t.fetchError).length
    const fetchSuccess = allEnriched.filter((t) => t.fetchedTitle).length
    console.log(`  Titles fetched: ${fetchSuccess}, Errors: ${fetchErrors}`)
  }

  // Step 2: Fetch Sanity tours
  const { tours: sanityTours, tourTranslations } = await fetchSanityTours()

  // Build Sanity tour name lookup
  const sanityNames = new Map<string, string>()
  for (const tour of sanityTours) {
    sanityNames.set(tour._id, getSanityTourName(tour, tourTranslations))
  }

  // Step 3: Match each scraped tour against all Sanity tours
  console.log("\nComputing matches...")

  const results: SmartMatchResult[] = []

  for (const enriched of allEnriched) {
    // Use fetched title if available, otherwise fall back to slug-derived name
    const nameForFeatures = enriched.fetchedTitle
      ? `${enriched.fetchedTitle} ${slugToWords(enriched.slug)}`
      : slugToWords(enriched.slug)

    const scrapedFeatures = extractFeatures(nameForFeatures)

    // Score against all Sanity tours
    const matchEntries: MatchEntry[] = []

    for (const sanityTour of sanityTours) {
      const sanityName = sanityNames.get(sanityTour._id) ?? ""
      const entry = computeMatch(
        scrapedFeatures,
        enriched.fetchedTitle,
        sanityTour,
        sanityName,
        tourTranslations,
      )
      matchEntries.push(entry)
    }

    // Sort by score descending, take top 3
    matchEntries.sort((a, b) => b.score - a.score)
    const topMatches = matchEntries.slice(0, 3)

    const topScore = topMatches[0]?.score ?? 0
    const action = determineAction(enriched.slug, enriched.fetchedTitle, topScore)

    results.push({
      scrapedSlug: enriched.slug,
      fetchedTitle: enriched.fetchedTitle,
      sourceUrl: enriched.sourceUrl,
      source: enriched.source,
      extractedFeatures: scrapedFeatures,
      action,
      confidence: topScore,
      matches: topMatches,
    })
  }

  // Step 5: Write output
  console.log("\nWriting output files...")

  writeFileSync(
    resolve(outDir, "smart-match-results.json"),
    JSON.stringify(results, null, 2),
    "utf-8",
  )
  console.log(`  Written: scripts/output/smart-match-results.json (${results.length} results)`)

  writeCSV(results)
  console.log("  Written: scripts/output/smart-match-summary.csv")

  // Print summary
  printSummary(results)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
