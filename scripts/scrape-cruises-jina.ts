/**
 * Cruise Content Scraper via Jina Reader
 *
 * Discovers cruise detail page URLs via Firecrawl map() or file input,
 * fetches markdown via Jina Reader (https://r.jina.ai/{url}),
 * and parses the markdown into structured cruise data.
 *
 * Usage:
 *   pnpm exec tsx scripts/scrape-cruises-jina.ts                   # full run (Firecrawl discovery)
 *   pnpm exec tsx scripts/scrape-cruises-jina.ts --url <url>       # single page test
 *   pnpm exec tsx scripts/scrape-cruises-jina.ts --urls-from <file> # read URLs from file
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

// --- Config ---

const outDir = resolve(process.cwd(), "scripts/output")
mkdirSync(outDir, { recursive: true })

const JINA_BASE = "https://r.jina.ai"
const REQUEST_DELAY_MS = 3000
const REQUEST_TIMEOUT_MS = 30_000
const _USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

// --- Content normalization helpers ---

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

function normalizeStrings(arr: string[] | undefined | null): string[] {
  if (!arr) return []
  return arr.map((s) => normalizeContent(s))
}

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
  /\/cruise\/?$/, // bare /cruise/
  /\/cruise\/halong-bay-cruises\/?$/,
  /\/cruise\/lan-ha-bay-cruises\/?$/,
  /\/cruise\/bai-tu-long-bay-cruises\/?$/,
  /\/cruise\/[^/]+-cruises\/?$/, // any *-cruises category
  /\/cruise\/halong-bay-luxury-cruises\/?$/,
  /\/cruise\/halong-bay-honeymoon-cruises\/?$/,
  /\/page\/\d+/, // pagination
  /\?/, // query params (filters, etc.)
]

function isCruiseCategoryPage(url: string): boolean {
  try {
    const path = new URL(url).pathname
    return CRUISE_CATEGORY_PATTERNS.some((pattern) => pattern.test(path))
  } catch {
    return false
  }
}

function isCruiseDetailPage(url: string): boolean {
  try {
    const path = new URL(url).pathname
    return /\/cruise\/[^/]+\.html$/.test(path) && !isCruiseCategoryPage(url)
  } catch {
    return false
  }
}

// --- Location mapping ---

function detectLocation(text: string): string {
  const lower = text.toLowerCase()
  if (lower.includes("lan ha")) return "Lan Ha Bay"
  if (lower.includes("bai tu long")) return "Bai Tu Long Bay"
  return "Ha Long Bay"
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

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

// --- Markdown parsers ---

interface ParsedCruise {
  name: string
  description: string
  location: string
  cabinCount: number | null
  price: number | null
  guests: string | null
  launchYear: number | null
  rating: number | null
  reviewCount: number | null
  images: string[]
  cabinTypes: CabinType[]
  itineraries: Itinerary[]
  inclusions: string[]
  exclusions: string[]
  generalInfo: Record<string, string>
}

interface CabinType {
  name: string
  description: string
  size: string | null
  price: number | null
  images: string[]
  amenities: string[]
}

interface Itinerary {
  name: string
  days: ItineraryDay[]
}

interface ItineraryDay {
  dayNumber: number
  title: string
  meals: string
  activities: { time: string; activity: string }[]
}

function parseCruiseMarkdown(markdown: string, slug = ""): ParsedCruise {
  const lines = markdown.split("\n")

  // --- Name ---
  let name = ""
  for (const line of lines) {
    const match = line.match(/^#\s+(.+?)(?:\s*\|\s*Vietnam Escape Tours)?$/)
    if (match) {
      name = match[1].trim()
      break
    }
  }

  // Fallback: extract from Jina's "Title:" line at the top
  if (!name) {
    const titleLine = markdown.match(/^Title:\s*(.+?)(?:\s*\|\s*Vietnam Escape Tours)?\s*$/m)
    if (titleLine) {
      name = titleLine[1].trim()
    }
  }

  // Fallback: derive from slug
  if (!name) {
    name = slug
      .replace(/\.html$/, "")
      .replace(/-/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
  }

  // --- Cabin count ---
  let cabinCount: number | null = null
  const cabinCountMatch = markdown.match(/(\d+)\s*Cabin/i)
  if (cabinCountMatch) {
    cabinCount = Number.parseInt(cabinCountMatch[1], 10)
  }

  // --- Price ---
  let price: number | null = null
  // Try multiple patterns: "From **$189**", "Only From: **$189**", "From$189", "$189/person"
  const pricePatterns = [
    /From\s*:?\s*\*?\*?\$(\d+)\*?\*?/i,
    /Only\s+From\s*:?\s*\*?\*?\$(\d+)\*?\*?/i,
    /\$(\d+)\s*\/\s*(?:person|pax|night)/i,
    /(?:price|rate|starting)\s*:?\s*\*?\*?\$(\d+)\*?\*?/i,
  ]
  for (const pattern of pricePatterns) {
    const priceMatch = markdown.match(pattern)
    if (priceMatch) {
      price = Number.parseInt(priceMatch[1], 10)
      break
    }
  }

  // --- Images ---
  const imageUrls = new Set<string>()
  const imgRegex = /!\[.*?\]\((https?:\/\/[^\s)]+)\)/g
  let imgMatch: RegExpExecArray | null
  while ((imgMatch = imgRegex.exec(markdown)) !== null) {
    const imgUrl = imgMatch[1]
    if (
      imgUrl.includes("vietnamescapetours.com/uploads/") &&
      !imgUrl.includes("icon") &&
      !imgUrl.includes("logo") &&
      !imgUrl.includes("tripadvisor") &&
      !imgUrl.includes("badge")
    ) {
      imageUrls.add(imgUrl)
    }
  }
  // Also catch bare image URLs in markdown (some Jina outputs use different format)
  const bareImgRegex =
    /(?:^|\s)(https?:\/\/(?:www\.)?vietnamescapetours\.com\/uploads\/[^\s)>\]]+)/gm
  while ((imgMatch = bareImgRegex.exec(markdown)) !== null) {
    const imgUrl = imgMatch[1]
    if (!imgUrl.includes("icon") && !imgUrl.includes("logo") && !imgUrl.includes("tripadvisor")) {
      imageUrls.add(imgUrl)
    }
  }

  // --- Sections ---
  // Split markdown into sections by ### headings
  const sections = splitBySections(markdown)

  // --- Overview / Description ---
  let description = ""
  const overviewSection = sections.find((s) => s.heading.toLowerCase().includes("overview"))
  if (overviewSection) {
    // Get paragraphs from overview, skip sub-headings
    const paragraphs: string[] = []
    for (const line of overviewSection.content.split("\n")) {
      const trimmed = line.trim()
      if (trimmed.startsWith("#")) break // stop at sub-headings within overview
      if (trimmed.length > 30 && !trimmed.startsWith("!") && !trimmed.startsWith("[")) {
        paragraphs.push(trimmed)
      }
    }
    description = paragraphs.join("\n\n")
  }

  // --- Location ---
  const location = detectLocation(`${name} ${description}`)

  // --- Cabin Types ---
  const cabinTypes = parseCabinTypes(sections, markdown)

  // --- Itineraries ---
  const itineraries = parseItineraries(sections)

  // --- Inclusions / Exclusions ---
  const { inclusions, exclusions } = parseInclusionsExclusions(markdown)

  // --- General Info ---
  const generalInfo = parseGeneralInfo(markdown)

  // --- Guests ---
  let guests: string | null = null
  const guestsMatch = markdown.match(/(?:Max|Maximum)\s+(\d+)\s+(?:guests|passengers|pax)/i)
  if (guestsMatch) {
    guests = `Max ${guestsMatch[1]} guests`
  }

  // --- Launch Year ---
  let launchYear: number | null = null
  const launchMatch = markdown.match(/(?:Launch(?:ed)?|Built|Year)\s*:?\s*(\d{4})/i)
  if (launchMatch) {
    const yr = Number.parseInt(launchMatch[1], 10)
    if (yr >= 1990 && yr <= 2030) launchYear = yr
  }

  // --- Rating ---
  let rating: number | null = null
  let reviewCount: number | null = null
  const ratingMatch = markdown.match(/(\d+(?:\.\d+)?)\s*\/\s*5/)
  if (ratingMatch) rating = Number.parseFloat(ratingMatch[1])
  const reviewMatch = markdown.match(/(\d+)\s+reviews?/i)
  if (reviewMatch) reviewCount = Number.parseInt(reviewMatch[1], 10)

  return {
    name,
    description,
    location,
    cabinCount,
    price,
    guests,
    launchYear,
    rating,
    reviewCount,
    images: Array.from(imageUrls),
    cabinTypes,
    itineraries,
    inclusions,
    exclusions,
    generalInfo,
  }
}

interface Section {
  heading: string
  level: number
  content: string
  raw: string
}

function splitBySections(markdown: string): Section[] {
  const sections: Section[] = []
  const lines = markdown.split("\n")
  let currentHeading = ""
  let currentLevel = 0
  let currentLines: string[] = []

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/)
    if (headingMatch) {
      if (currentHeading || currentLines.length > 0) {
        sections.push({
          heading: currentHeading,
          level: currentLevel,
          content: currentLines.join("\n"),
          raw: `${"#".repeat(currentLevel)} ${currentHeading}\n${currentLines.join("\n")}`,
        })
      }
      currentHeading = headingMatch[2].trim()
      currentLevel = headingMatch[1].length
      currentLines = []
    } else {
      currentLines.push(line)
    }
  }
  // Push last section
  if (currentHeading || currentLines.length > 0) {
    sections.push({
      heading: currentHeading,
      level: currentLevel,
      content: currentLines.join("\n"),
      raw: `${"#".repeat(currentLevel)} ${currentHeading}\n${currentLines.join("\n")}`,
    })
  }

  return sections
}

function parseCabinTypes(sections: Section[], _markdown: string): CabinType[] {
  const cabins: CabinType[] = []
  const seenNames = new Set<string>()

  // Strategy: find pairs of ### [CabinName](javascript:;) followed by ### CabinName
  // OR standalone ### CabinName sections that have amenities
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i]
    const heading = section.heading

    // Skip non-cabin headings
    if (
      heading.toLowerCase().includes("overview") ||
      heading.toLowerCase().includes("itinerary") ||
      heading.toLowerCase().includes("cabin & rates") ||
      heading.toLowerCase().includes("select your departure") ||
      heading.toLowerCase().includes("day") ||
      heading.toLowerCase().includes("night")
    ) {
      continue
    }

    // Match cabin link pattern: [CabinName](javascript:;)
    const linkMatch = heading.match(/^\[([^\]]+)\]\(javascript:;?\)$/)
    if (linkMatch) {
      const cabinName = linkMatch[1].trim()
      if (seenNames.has(cabinName.toLowerCase())) continue

      // The next section with the same name should have description and amenities
      const detailSection = sections.slice(i + 1).find((s) => {
        const cleanHeading = s.heading.replace(/^\[([^\]]+)\].*$/, "$1").trim()
        return cleanHeading.toLowerCase() === cabinName.toLowerCase()
      })

      const cabin = extractCabinFromSection(cabinName, detailSection, section)
      if (cabin) {
        seenNames.add(cabinName.toLowerCase())
        cabins.push(cabin)
      }
      continue
    }

    // Also check for sections that have "Cabin Amenities" in the content
    if (section.content.includes("Cabin Amenities") && !seenNames.has(heading.toLowerCase())) {
      // Remove markdown link formatting from heading
      const cleanName = heading.replace(/^\[([^\]]+)\].*$/, "$1").trim()
      const cabin = extractCabinFromSection(cleanName, section, null)
      if (cabin) {
        seenNames.add(cleanName.toLowerCase())
        cabins.push(cabin)
      }
    }
  }

  return cabins
}

function extractCabinFromSection(
  name: string,
  detailSection: Section | undefined | null,
  linkSection: Section | null,
): CabinType | null {
  if (!detailSection && !linkSection) return null

  const content = detailSection?.content ?? ""
  const allContent = `${linkSection?.content ?? ""}\n${content}`

  // Description: first meaningful paragraph
  let description = ""
  for (const line of content.split("\n")) {
    const trimmed = line.trim()
    if (
      trimmed.length > 20 &&
      !trimmed.startsWith("#") &&
      !trimmed.startsWith("!") &&
      !trimmed.startsWith("-") &&
      !trimmed.startsWith("[") &&
      !trimmed.startsWith("*")
    ) {
      description = trimmed
      break
    }
  }

  // Size: look for NNm2 or NN sqm or NN m²
  let size: string | null = null
  const sizeMatch = allContent.match(/(\d+(?:\.\d+)?)\s*(?:m2|m²|sqm|sq\.?\s*m)/i)
  if (sizeMatch) {
    size = `${sizeMatch[1]}m2`
  }

  // Amenities: bullet list after "Cabin Amenities"
  const amenities: string[] = []
  const amenitiesIdx = content.indexOf("Cabin Amenities")
  if (amenitiesIdx >= 0) {
    const afterAmenities = content.slice(amenitiesIdx)
    const bulletLines = afterAmenities.split("\n")
    for (const bLine of bulletLines) {
      const bulletMatch = bLine.match(/^[-*]\s+(.+)/)
      if (bulletMatch) {
        amenities.push(bulletMatch[1].trim())
      }
    }
  }

  // Images from this cabin's sections
  const cabinImages: string[] = []
  const imgRegex = /!\[.*?\]\((https?:\/\/[^\s)]+vietnamescapetours\.com\/uploads\/[^\s)]+)\)/g
  let imgMatch: RegExpExecArray | null
  while ((imgMatch = imgRegex.exec(allContent)) !== null) {
    if (!imgMatch[1].includes("icon") && !imgMatch[1].includes("logo")) {
      cabinImages.push(imgMatch[1])
    }
  }

  // Price per cabin
  let cabinPrice: number | null = null
  const priceMatch = allContent.match(/\$(\d+)/i)
  if (priceMatch) {
    cabinPrice = Number.parseInt(priceMatch[1], 10)
  }

  return {
    name,
    description,
    size,
    price: cabinPrice,
    images: cabinImages,
    amenities,
  }
}

function parseItineraries(sections: Section[]): Itinerary[] {
  const itineraries: Itinerary[] = []

  // Find itinerary sections: ### [CruiseName N days N nights](url) or ### CruiseName N days N nights
  for (const section of sections) {
    const heading = section.heading

    // Match patterns like "[Azalea Cruise 2 days 1 night](url)" or "Azalea Cruise 2 days 1 night"
    const itinMatch = heading.match(/(\d+)\s*days?\s+(\d+)\s*nights?/i)
    if (!itinMatch) continue

    const days = Number.parseInt(itinMatch[1], 10)
    const nights = Number.parseInt(itinMatch[2], 10)
    const itineraryName = `${days} days ${nights} night${nights > 1 ? "s" : ""}`

    // Parse days within this section
    const itinDays = parseItineraryDays(section.content)

    if (itinDays.length > 0) {
      itineraries.push({
        name: itineraryName,
        days: itinDays,
      })
    }
  }

  // If no itinerary sections with the standard pattern, try to find #### **Day N:** sections globally
  if (itineraries.length === 0) {
    const allContent = sections.map((s) => s.raw).join("\n")
    const globalDays = parseItineraryDays(allContent)
    if (globalDays.length > 0) {
      const nights = globalDays.length - 1
      itineraries.push({
        name: `${globalDays.length} days ${nights} night${nights > 1 ? "s" : ""}`,
        days: globalDays,
      })
    }
  }

  return itineraries
}

function parseItineraryDays(content: string): ItineraryDay[] {
  const days: ItineraryDay[] = []
  const lines = content.split("\n")

  let currentDay: ItineraryDay | null = null

  for (const line of lines) {
    // Match: #### **Day 1:**Title (Meals) or **Day 1:**Title (Meals)
    const dayMatch = line.match(
      /(?:#{1,4}\s+)?\*?\*?Day\s+(\d+):?\*?\*?\s*:?\s*(.+?)(?:\s*\(([^)]+)\))?\s*$/i,
    )
    if (dayMatch) {
      if (currentDay) days.push(currentDay)
      currentDay = {
        dayNumber: Number.parseInt(dayMatch[1], 10),
        title: dayMatch[2].replace(/\*\*/g, "").trim(),
        meals: dayMatch[3]?.trim() ?? "",
        activities: [],
      }
      continue
    }

    if (!currentDay) continue

    // Match timed activities: **HH:MM:** description or **HH:MM - HH:MM:** description
    const timeMatch = line.match(
      /\*?\*?(\d{1,2}:\d{2}(?:\s*[-–]\s*\d{1,2}:\d{2})?):?\*?\*?\s*:?\s*(.+)/,
    )
    if (timeMatch) {
      currentDay.activities.push({
        time: timeMatch[1].trim(),
        activity: timeMatch[2].replace(/\*\*/g, "").trim(),
      })
      continue
    }

    // Match "Meals:" line
    const mealsLineMatch = line.match(/\*?\*?Meals:?\*?\*?\s*:?\s*(.+)/i)
    if (mealsLineMatch && !currentDay.meals) {
      currentDay.meals = mealsLineMatch[1].trim()
    }
  }

  if (currentDay) days.push(currentDay)
  return days
}

function parseInclusionsExclusions(markdown: string): {
  inclusions: string[]
  exclusions: string[]
} {
  const inclusions: string[] = []
  const exclusions: string[] = []

  // Look for inclusion/exclusion sections
  const inclusionMatch = markdown.match(
    /(?:#{1,4}\s+)?(?:\*\*)?(?:Inclusions?|What'?s?\s+Included|Trip Includes)(?:\*\*)?[:\s]*\n([\s\S]*?)(?=#{1,4}\s|(?:\*\*)?(?:Exclusions?|What'?s?\s+Not|Trip Excludes|Trip Notes|General|Booking))/i,
  )
  if (inclusionMatch) {
    for (const line of inclusionMatch[1].split("\n")) {
      const bullet = line.match(/^[-*✓]\s+(.+)/)
      if (bullet) inclusions.push(bullet[1].trim())
    }
  }

  const exclusionMatch = markdown.match(
    /(?:#{1,4}\s+)?(?:\*\*)?(?:Exclusions?|What'?s?\s+Not\s+Included|Trip Excludes)(?:\*\*)?[:\s]*\n([\s\S]*?)(?=#{1,4}\s|(?:\*\*)?(?:General|Booking|Trip Notes|\n\n\n))/i,
  )
  if (exclusionMatch) {
    for (const line of exclusionMatch[1].split("\n")) {
      const bullet = line.match(/^[-*✗×]\s+(.+)/)
      if (bullet) exclusions.push(bullet[1].trim())
    }
  }

  return { inclusions, exclusions }
}

function parseGeneralInfo(markdown: string): Record<string, string> {
  const info: Record<string, string> = {}

  const generalMatch = markdown.match(
    /(?:\*\*)?General\s+Information(?:\*\*)?[:\s]*\n([\s\S]*?)(?=(?:\*\*)?(?:Booking|Trip Notes|$))/i,
  )
  if (generalMatch) {
    for (const line of generalMatch[1].split("\n")) {
      // Match "Key: Value" or "**Key:** Value"
      const kvMatch = line.match(/\*?\*?([^:*]+?)\*?\*?\s*:\s*(.+)/)
      if (kvMatch) {
        const key = kvMatch[1].trim()
        const value = kvMatch[2].trim()
        if (key.length > 1 && key.length < 50 && value.length > 0) {
          info[key] = value
        }
      }
    }
  }

  return info
}

// --- Output types ---

interface ScrapedCruiseOutput {
  slug: string
  sourceUrl: string
  name: string
  description: string
  location: string
  cabinCount: number | null
  price: number | null
  guests: string | null
  launchYear: number | null
  rating: number | null
  reviewCount: number | null
  images: string[]
  cabinTypes: CabinType[]
  itineraries: Itinerary[]
  inclusions: string[]
  exclusions: string[]
  generalInfo: Record<string, string>
}

// --- URL discovery ---

async function discoverCruiseUrls(): Promise<{
  detailUrls: string[]
  totalFound: number
  categoryFiltered: number
}> {
  console.log("[Discovery] Discovering cruise URLs via Firecrawl map()...")

  const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY
  if (!FIRECRAWL_API_KEY) {
    console.error("  Missing FIRECRAWL_API_KEY in .env.local")
    console.error("  Use --urls-from <file> or --url <url> instead")
    process.exit(1)
  }

  const FirecrawlApp = (await import("@mendable/firecrawl-js")).default
  const app = new FirecrawlApp({ apiKey: FIRECRAWL_API_KEY })

  // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns inconsistent types
  const result: any = await app.map("https://www.vietnamescapetours.com", {
    search: "cruise",
    limit: 5000,
  })

  const allLinks = result.links ?? []
  console.log(`  Map returned ${allLinks.length} URLs`)

  const cruiseUrls: string[] = allLinks
    .map((l: string | { url: string }) => (typeof l === "string" ? l : l.url))
    .filter((url: string) => /\/cruise\//.test(url))

  console.log(`  Found ${cruiseUrls.length} cruise-related URLs`)

  const detailUrls = cruiseUrls.filter(
    (url: string) =>
      isCruiseDetailPage(url) || (/\/cruise\/[^/]+/.test(url) && !isCruiseCategoryPage(url)),
  )
  const categoryFiltered = cruiseUrls.length - detailUrls.length

  console.log(
    `  Filtered out ${categoryFiltered} category pages, ${detailUrls.length} detail pages remain`,
  )

  return { detailUrls, totalFound: cruiseUrls.length, categoryFiltered }
}

function loadUrlsFromFile(filePath: string): string[] {
  const content = readFileSync(resolve(process.cwd(), filePath), "utf-8")
  return content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"))
}

// --- Main ---

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const urlIdx = args.indexOf("--url")
  const urlsFromIdx = args.indexOf("--urls-from")

  console.log("=== Cruise Scraper via Jina Reader ===\n")

  let detailUrls: string[] = []
  let totalFound = 0
  let categoryFiltered = 0

  if (urlIdx >= 0 && args[urlIdx + 1]) {
    // Single URL mode
    const singleUrl = args[urlIdx + 1]
    console.log(`[Mode] Single URL: ${singleUrl}`)
    detailUrls = [singleUrl]
    totalFound = 1
    categoryFiltered = 0
  } else if (urlsFromIdx >= 0 && args[urlsFromIdx + 1]) {
    // File mode
    const filePath = args[urlsFromIdx + 1]
    console.log(`[Mode] URLs from file: ${filePath}`)
    const allUrls = loadUrlsFromFile(filePath)
    console.log(`  Loaded ${allUrls.length} URLs from file`)

    // Filter to cruise detail pages
    detailUrls = allUrls.filter((url) => !isCruiseCategoryPage(url))
    categoryFiltered = allUrls.length - detailUrls.length
    totalFound = allUrls.length
    if (categoryFiltered > 0) {
      console.log(`  Filtered out ${categoryFiltered} category pages`)
    }
    console.log(`  ${detailUrls.length} detail pages to scrape`)
  } else {
    // Firecrawl discovery mode
    const discovery = await discoverCruiseUrls()
    detailUrls = discovery.detailUrls
    totalFound = discovery.totalFound
    categoryFiltered = discovery.categoryFiltered
  }

  if (detailUrls.length === 0) {
    console.warn("\nNo cruise detail URLs to scrape. Exiting.")
    return
  }

  console.log(`\n[Scraping] Fetching ${detailUrls.length} pages via Jina Reader...\n`)

  const cruises: ScrapedCruiseOutput[] = []
  let successful = 0
  let failed = 0

  for (let i = 0; i < detailUrls.length; i++) {
    const url = detailUrls[i]
    const slug = extractSlugFromUrl(url)
    process.stdout.write(`  [${i + 1}/${detailUrls.length}] ${slug}... `)

    const markdown = await fetchJinaMarkdown(url)
    if (!markdown) {
      console.log("FAILED (no response)")
      failed++
      if (i < detailUrls.length - 1) await delay(REQUEST_DELAY_MS)
      continue
    }

    // Parse the markdown
    const parsed = parseCruiseMarkdown(markdown, slug)

    // Apply content normalization
    const cruise: ScrapedCruiseOutput = {
      slug,
      sourceUrl: url,
      name: normalizeContent(parsed.name),
      description: normalizeContent(parsed.description),
      location: parsed.location,
      cabinCount: parsed.cabinCount,
      price: parsed.price,
      guests: parsed.guests ? normalizeContent(parsed.guests) : null,
      launchYear: parsed.launchYear,
      rating: parsed.rating,
      reviewCount: parsed.reviewCount,
      images: parsed.images,
      cabinTypes: parsed.cabinTypes.map((c) => ({
        ...c,
        name: normalizeContent(c.name),
        description: normalizeContent(c.description),
        amenities: normalizeStrings(c.amenities),
      })),
      itineraries: parsed.itineraries.map((itin) => ({
        name: itin.name,
        days: itin.days.map((d) => ({
          ...d,
          title: normalizeContent(d.title),
          meals: normalizeContent(d.meals),
          activities: d.activities.map((a) => ({
            time: a.time,
            activity: normalizeContent(a.activity),
          })),
        })),
      })),
      inclusions: normalizeStrings(parsed.inclusions),
      exclusions: normalizeStrings(parsed.exclusions),
      generalInfo: Object.fromEntries(
        Object.entries(parsed.generalInfo).map(([k, v]) => [
          normalizeContent(k),
          normalizeContent(v),
        ]),
      ),
    }

    cruises.push(cruise)
    successful++

    // Print summary for this cruise
    const cabinInfo =
      cruise.cabinTypes.length > 0 ? `${cruise.cabinTypes.length} cabins` : "no cabins"
    const itinInfo =
      cruise.itineraries.length > 0
        ? cruise.itineraries.map((it) => it.name).join(", ")
        : "no itinerary"
    const priceInfo = cruise.price ? `$${cruise.price}` : "no price"
    console.log(
      `OK - ${cruise.name || "(unnamed)"} | ${cruise.location} | ${priceInfo} | ${cabinInfo} | ${itinInfo} | ${cruise.images.length} imgs`,
    )

    if (i < detailUrls.length - 1) await delay(REQUEST_DELAY_MS)
  }

  // Write output
  const output = {
    scraped_at: new Date().toISOString(),
    source: "vietnamescapetours.com",
    method: "jina-reader",
    discovery: {
      urls_found: totalFound,
      detail_pages: detailUrls.length,
      category_filtered: categoryFiltered,
    },
    cruises,
  }

  const outputPath = resolve(outDir, "scraped-cruises-full.json")
  writeFileSync(outputPath, JSON.stringify(output, null, 2))

  // Final stats
  console.log(`\n${"=".repeat(60)}`)
  console.log("SUMMARY")
  console.log("=".repeat(60))
  console.log(`URLs discovered:   ${totalFound} total, ${detailUrls.length} detail pages`)
  console.log(`Category filtered: ${categoryFiltered}`)
  console.log(`Scrape results:    ${successful} successful, ${failed} failed`)
  console.log(``)
  console.log(`Cruises with name:       ${cruises.filter((c) => c.name).length}`)
  console.log(`Cruises with price:      ${cruises.filter((c) => c.price !== null).length}`)
  console.log(`Cruises with cabins:     ${cruises.filter((c) => c.cabinTypes.length > 0).length}`)
  console.log(`Cruises with itinerary:  ${cruises.filter((c) => c.itineraries.length > 0).length}`)
  console.log(`Cruises with images:     ${cruises.filter((c) => c.images.length > 0).length}`)
  console.log(
    `Total cabin types:       ${cruises.reduce((sum, c) => sum + c.cabinTypes.length, 0)}`,
  )
  console.log(
    `Total itinerary variants:${cruises.reduce((sum, c) => sum + c.itineraries.length, 0)}`,
  )
  console.log(``)
  console.log(`Output: ${outputPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
