/**
 * Markdown Tour Parser
 *
 * Reads scraped-tours-full.json and parses the rawMarkdown field of each tour
 * to extract structured data. Updates the JSON file in-place.
 *
 * Handles two source formats:
 *   - vietnamescape: structured with Overview, Highlights, Summary, Inclusions, Exclusions
 *   - indochina: free-form with Itinerary, Day N headings, What's Included variants
 *
 * Usage:
 *   pnpm exec tsx scripts/parse-markdown-tours.ts
 */

import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

// ---------------------------------------------------------------------------
// Types (mirrors ScrapedTour from scrape-tours-full.ts)
// ---------------------------------------------------------------------------

interface ItineraryDay {
  dayNumber: number
  title: string
  description: string
  meals?: string
  accommodation?: string
}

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
  itinerary: ItineraryDay[]
  groupSize: string | null
  rating: number | null
  reviewCount: number | null
  rawMarkdown: string | null
}

interface ScrapedFile {
  scraped_at: string
  sources: Record<string, unknown>
  tours: ScrapedTour[]
}

// ---------------------------------------------------------------------------
// Content normalization (reused from scrape-tours-full.ts)
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Markdown stripping utilities
// ---------------------------------------------------------------------------

/** Remove markdown formatting: bold, italic, links, images */
function stripMarkdown(text: string): string {
  let result = text
  // Remove image tags ![alt](url)
  result = result.replace(/!\[[^\]]*\]\([^)]*\)/g, "")
  // Convert links [text](url) to just text
  result = result.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
  // Remove bold/italic markers
  result = result.replace(/\*{1,3}([^*]+)\*{1,3}/g, "$1")
  result = result.replace(/_{1,3}([^_]+)_{1,3}/g, "$1")
  // Remove heading markers
  result = result.replace(/^#{1,6}\s+/gm, "")
  // Clean up extra whitespace
  result = result.replace(/\s+/g, " ").trim()
  return result
}

/** Strip markdown from a line, keeping list structure */
function stripLine(line: string): string {
  let result = line
  // Remove image tags
  result = result.replace(/!\[[^\]]*\]\([^)]*\)/g, "")
  // Convert links to text
  result = result.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
  // Remove bold/italic
  result = result.replace(/\*{1,3}([^*]+)\*{1,3}/g, "$1")
  result = result.replace(/_{1,3}([^_]+)_{1,3}/g, "$1")
  return result.trim()
}

// ---------------------------------------------------------------------------
// Image extraction & deduplication
// ---------------------------------------------------------------------------

/** Patterns to skip: icons, badges, placeholders, team photos, maps, emojis */
const SKIP_IMAGE_PATTERNS = [
  /tripadvisor/i,
  /gIcon\d+/,
  /transparent\.png/,
  /undo_poly/,
  /dmca/i,
  /teams?\//i,
  /svg\+xml/,
  /gstatic\.com/,
  /emoji/,
  /badge/i,
  /logo/i,
  /favicon/i,
  /icon/i,
  /loading/i,
  /placeholder/i,
  /lazy/i,
  /spinner/i,
  /data:image/,
  /\.gif$/i,
  /\.svg$/i,
]

/** Check if a URL is an actual tour photo */
function isTourPhoto(url: string): boolean {
  // Must contain /uploads/, /images/ (from VE), or wp-content
  const hasContentPath =
    /\/uploads\//.test(url) || /wp-content\/uploads/.test(url) || /\/images\//.test(url)
  if (!hasContentPath) return false

  // Skip known non-photo patterns
  for (const pattern of SKIP_IMAGE_PATTERNS) {
    if (pattern.test(url)) return false
  }

  // Must look like an image file
  if (!/\.(jpg|jpeg|png|webp|avif)/i.test(url)) return false

  return true
}

/** Strip size suffixes from image URLs for deduplication: -600x400, -500x375, -scaled */
function getBaseImageUrl(url: string): string {
  return url.replace(/-\d+x\d+(\.\w+)$/, "$1").replace(/-scaled(\.\w+)$/, "$1")
}

/** Extract and deduplicate tour photos from markdown */
function extractImages(markdown: string): string[] {
  const imagePattern = /!\[[^\]]*\]\(([^)]+)\)/g
  const urls: string[] = []
  let match = imagePattern.exec(markdown)

  while (match !== null) {
    const url = match[1]
    if (isTourPhoto(url)) {
      urls.push(url)
    }
    match = imagePattern.exec(markdown)
  }

  // Deduplicate by base URL (keep the one without size suffix, or first seen)
  const baseMap = new Map<string, string>()
  for (const url of urls) {
    const base = getBaseImageUrl(url)
    const existing = baseMap.get(base)
    if (!existing) {
      baseMap.set(base, url)
    } else if (url.length < existing.length) {
      // Shorter URL = likely the original without size suffix
      baseMap.set(base, url)
    }
  }

  return Array.from(baseMap.values())
}

// ---------------------------------------------------------------------------
// Section extraction helpers
// ---------------------------------------------------------------------------

/** Split markdown into sections by heading level */
function splitSections(markdown: string): Array<{ heading: string; level: number; body: string }> {
  const lines = markdown.split("\n")
  const sections: Array<{ heading: string; level: number; body: string; startIdx: number }> = []
  let currentBody: string[] = []
  let currentHeading = ""
  let currentLevel = 0

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/)
    if (headingMatch) {
      if (currentHeading || currentBody.length > 0) {
        sections.push({
          heading: currentHeading,
          level: currentLevel,
          body: currentBody.join("\n").trim(),
          startIdx: sections.length,
        })
      }
      currentLevel = headingMatch[1].length
      currentHeading = headingMatch[2].trim()
      currentBody = []
    } else {
      currentBody.push(line)
    }
  }

  // Push last section
  if (currentHeading || currentBody.length > 0) {
    sections.push({
      heading: currentHeading,
      level: currentLevel,
      body: currentBody.join("\n").trim(),
      startIdx: sections.length,
    })
  }

  return sections
}

/** Extract bullet list items from a section body */
function extractBulletItems(body: string): string[] {
  const items: string[] = []
  const lines = body.split("\n")
  let currentItem = ""

  for (const line of lines) {
    const bulletMatch = line.match(/^\s*[-*+]\s+(.+)/)
    if (bulletMatch) {
      if (currentItem) items.push(currentItem)
      currentItem = stripLine(bulletMatch[1])
    } else if (currentItem && line.match(/^\s{2,}/) && line.trim()) {
      // Continuation of previous bullet (indented)
      currentItem += ` ${stripLine(line)}`
    } else {
      if (currentItem) items.push(currentItem)
      currentItem = ""
    }
  }
  if (currentItem) items.push(currentItem)

  return items.filter((item) => item.length > 2)
}

/** Extract price from text */
function extractPrice(text: string): number | null {
  // Match patterns like "$55", "$1,200", "From $65", "Only From: $280"
  const priceMatch = text.match(/\$\s?([\d,]+(?:\.\d{2})?)/)
  if (priceMatch) {
    const price = Number.parseFloat(priceMatch[1].replace(/,/g, ""))
    if (!Number.isNaN(price) && price > 0 && price < 100000) return price
  }
  return null
}

/** Extract duration in days from text */
function extractDuration(text: string): { days: number | null; durationString: string | null } {
  // Match "N Day(s)" or "N Days / N Nights" or "N Day"
  const daysNightsMatch = text.match(/(\d+)\s*Days?\s*\/?\s*(\d+)\s*Nights?/i)
  if (daysNightsMatch) {
    return {
      days: Number.parseInt(daysNightsMatch[1], 10),
      durationString: `${daysNightsMatch[1]} Days / ${daysNightsMatch[2]} Nights`,
    }
  }

  const dayMatch = text.match(/(\d+)\s*Days?(?:\b)/i)
  if (dayMatch) {
    const days = Number.parseInt(dayMatch[1], 10)
    if (days > 0 && days < 100) {
      return { days, durationString: `${days} Day${days > 1 ? "s" : ""}` }
    }
  }

  return { days: null, durationString: null }
}

// ---------------------------------------------------------------------------
// VietnamEscape Parser
// ---------------------------------------------------------------------------

function parseVietnamEscape(tour: ScrapedTour): void {
  const md = tour.rawMarkdown
  if (!md) return

  const sections = splitSections(md)

  // --- Name: first # heading ---
  const titleSection = sections.find((s) => s.level === 1)
  if (titleSection) {
    tour.name = normalizeContent(stripMarkdown(titleSection.heading))
  }

  // --- Price: "From **$N**/person" or "Only From: **$N**" ---
  const priceFromHeader = extractPrice(md.slice(0, 1500))
  // Also check Tour Price section at the bottom
  const priceSectionMatch = md.match(/####?\s*Tour Price[\s\S]*?(?:From:?\s*\*?\*?\$[\d,]+)/i)
  const priceFromSection = priceSectionMatch ? extractPrice(priceSectionMatch[0]) : null
  tour.price = priceFromSection ?? priceFromHeader

  // --- Duration: infer from itinerary days ---
  // VE doesn't always state duration explicitly, but itinerary days reveal it

  // --- Description: Overview section ---
  const overviewSection = sections.find(
    (s) => s.heading.toLowerCase() === "overview" && s.level === 2,
  )
  if (overviewSection) {
    // Take first 2-3 paragraphs, stripped of markdown
    const paragraphs = overviewSection.body
      .split(/\n\n+/)
      .map((p) => stripMarkdown(p))
      .filter((p) => p.length > 20)
    tour.description = normalizeContent(paragraphs.slice(0, 3).join(" "))
  }

  // --- Highlights: section ending with "Highlights" ---
  const highlightSection = sections.find(
    (s) => s.heading.toLowerCase().endsWith("highlights") && s.level === 2,
  )
  if (highlightSection) {
    tour.highlights = extractBulletItems(highlightSection.body).map(normalizeContent)
  }

  // --- Itinerary: "Summary" section with Day N patterns ---
  // VE format: ### [**Day N:** Title (Meals)](url)
  // Also: ## Full Itinerary with "Day N" sub-sections
  const itinerary: ItineraryDay[] = []

  // Try the Full Itinerary section first (more structured)
  const fullItinIdx = sections.findIndex(
    (s) => s.heading.toLowerCase() === "full itinerary" && s.level === 2,
  )
  if (fullItinIdx >= 0) {
    // Collect all sub-sections until next ## heading
    for (let i = fullItinIdx + 1; i < sections.length; i++) {
      const s = sections[i]
      if (s.level <= 2) break

      // Parse heading: "Hanoi – Ha Long Bay – Hanoi (L)" or "Day 2 Title (B, L)"
      const heading = stripLine(s.heading)

      // Check if there's a "Day N" prefix in the body above
      const dayNumFromLines = s.body.match(/^Day\s+(\d+)/m)
      const dayNumFromHeading = heading.match(/^Day\s+(\d+)/i)
      let dayNumber = itinerary.length + 1

      if (dayNumFromLines) {
        dayNumber = Number.parseInt(dayNumFromLines[1], 10)
      } else if (dayNumFromHeading) {
        dayNumber = Number.parseInt(dayNumFromHeading[1], 10)
      }

      // Extract meals from heading or body
      const mealsFromHeading = heading.match(/\(([^)]*[BLD][^)]*)\)\s*$/)
      const mealsFromBody = s.body.match(/\*?\*?Meals:?\*?\*?\s*\n?\s*(.+?)(?:\n|$)/i)
      const meals = mealsFromBody
        ? stripLine(mealsFromBody[1])
        : mealsFromHeading
          ? mealsFromHeading[1]
          : undefined

      // Extract accommodation from body
      const accomMatch = s.body.match(
        /\*?\*?(?:Accommodation|Hotel|Overnight):?\*?\*?\s*\n?\s*(.+?)(?:\n|$)/i,
      )

      // Extract activities from body
      const activitiesMatch = s.body.match(
        /\*?\*?Activities:?\*?\*?\s*([\s\S]+?)(?:\n\n|\n\*\*|$)/i,
      )

      // Build description from body, excluding meals/notes metadata
      const descriptionLines = s.body
        .split("\n")
        .filter((l) => {
          const lower = l.toLowerCase().trim()
          return (
            !lower.startsWith("day ") &&
            !lower.startsWith("**meals") &&
            !lower.startsWith("meals") &&
            !lower.startsWith("**notes") &&
            !lower.startsWith("notes") &&
            !lower.startsWith("**accommodation") &&
            l.trim().length > 0
          )
        })
        .map(stripLine)
        .filter((l) => l.length > 0)

      const description = activitiesMatch
        ? stripMarkdown(activitiesMatch[1])
        : normalizeContent(descriptionLines.join(" "))

      // Clean the title
      let title = heading
        .replace(/\([^)]*[BLD][^)]*\)\s*$/, "")
        .replace(/^Day\s+\d+:?\s*/i, "")
        .trim()
      if (!title) title = `Day ${dayNumber}`

      if (description.length > 10 || title.length > 3) {
        itinerary.push({
          dayNumber,
          title: normalizeContent(title),
          description: normalizeContent(description.slice(0, 1000)),
          ...(meals ? { meals } : {}),
          ...(accomMatch ? { accommodation: stripLine(accomMatch[1]) } : {}),
        })
      }
    }
  }

  // Fallback: try Summary section with ### [**Day N:** ...] pattern
  if (itinerary.length === 0) {
    const summaryIdx = sections.findIndex(
      (s) => s.heading.toLowerCase().includes("summary") && s.level === 2,
    )
    if (summaryIdx >= 0) {
      for (let i = summaryIdx + 1; i < sections.length; i++) {
        const s = sections[i]
        if (s.level <= 2) break

        const heading = stripLine(s.heading)
        const dayMatch = heading.match(/Day\s+(\d+):?\s*(.+?)(?:\s*\(([^)]*)\))?$/)
        if (!dayMatch) continue

        const dayNumber = Number.parseInt(dayMatch[1], 10)
        let title = dayMatch[2].trim()
        const meals = dayMatch[3] || undefined

        // Extract Activities line
        const activitiesMatch = s.body.match(/\*?\*?Activities:?\*?\*?\s*([\s\S]+?)(?:\n\n|$)/i)
        const description = activitiesMatch
          ? stripMarkdown(activitiesMatch[1])
          : stripMarkdown(s.body.split("\n\n")[0])

        if (!title) title = `Day ${dayNumber}`

        itinerary.push({
          dayNumber,
          title: normalizeContent(title),
          description: normalizeContent(description.slice(0, 1000)),
          ...(meals ? { meals } : {}),
        })
      }
    }
  }

  if (itinerary.length > 0) {
    tour.itinerary = itinerary
    // Infer duration from max day number
    const maxDay = Math.max(...itinerary.map((d) => d.dayNumber))
    if (maxDay > 0) {
      tour.durationDays = maxDay
      tour.durationString = `${maxDay} Day${maxDay > 1 ? "s" : ""}`
    }
  }

  // --- Inclusions ---
  const inclusionSection = sections.find(
    (s) => s.heading.toLowerCase() === "inclusions" && s.level === 2,
  )
  if (inclusionSection) {
    tour.includes = extractBulletItems(inclusionSection.body).map(normalizeContent)
  }

  // --- Exclusions ---
  const exclusionSection = sections.find(
    (s) => s.heading.toLowerCase() === "exclusions" && s.level === 2,
  )
  if (exclusionSection) {
    tour.excludes = extractBulletItems(exclusionSection.body).map(normalizeContent)
  }

  // --- Images ---
  const images = extractImages(md)
  if (images.length > 0) {
    tour.images = images
  }
}

// ---------------------------------------------------------------------------
// Indochina Parser
// ---------------------------------------------------------------------------

function parseIndochina(tour: ScrapedTour): void {
  const md = tour.rawMarkdown
  if (!md) return

  const sections = splitSections(md)

  // --- Name: first # heading ---
  const titleSection = sections.find((s) => s.level === 1)
  if (titleSection) {
    tour.name = normalizeContent(stripMarkdown(titleSection.heading))
  }

  // --- Duration: "N Day(s)" near the top (between # heading and ## Itinerary) ---
  // Look specifically after the title heading and before the main content
  const titleIdx = md.indexOf("\n# ")
  const itinIdx = md.indexOf("## Itinerary")
  const durationZone = md.slice(titleIdx > 0 ? titleIdx : 0, itinIdx > 0 ? itinIdx : 2000)
  const duration = extractDuration(durationZone)
  tour.durationDays = duration.days
  tour.durationString = duration.durationString

  // --- Price: $ followed by number ---
  // Look for price in specific contexts, not the whole doc (avoids grabbing sidebar prices)
  // Priority: "From $X", "Price: $X", "$X /person", or near "Book Now"
  const priceContextPatterns = [
    /From\s*\n?\s*\$\s?([\d,]+)/i,
    /Price:?\s*\$\s?([\d,]+)/i,
    /\$\s?([\d,]+)\s*\/?\s*(?:person|pax|pp)/i,
    /(?:Only|Starting)\s+(?:from:?\s*)?\$\s?([\d,]+)/i,
  ]
  for (const pattern of priceContextPatterns) {
    const match = md.match(pattern)
    if (match) {
      const price = Number.parseFloat(match[1].replace(/,/g, ""))
      if (!Number.isNaN(price) && price > 0 && price < 100000) {
        tour.price = price
        break
      }
    }
  }
  // Fallback: look for price near the title section (within first 500 chars after title)
  if (!tour.price) {
    const afterTitle = md.slice(titleIdx > 0 ? titleIdx : 0, (titleIdx > 0 ? titleIdx : 0) + 800)
    tour.price = extractPrice(afterTitle)
  }

  // --- Description: first substantial paragraph after title/images ---
  // Look for ## Itinerary section's body (Indochina puts description there)
  const itinerarySection = sections.find(
    (s) => s.heading.toLowerCase() === "itinerary" && s.level === 2,
  )
  if (itinerarySection) {
    const paragraphs = itinerarySection.body
      .split(/\n\n+/)
      .map((p) => stripMarkdown(p))
      .filter(
        (p) =>
          p.length > 40 &&
          !p.startsWith("Rate this") &&
          !p.match(/^\d+\s*star/i) &&
          !p.startsWith("|") &&
          !p.match(/^Day\s+\|/i),
      )
    if (paragraphs.length > 0) {
      tour.description = normalizeContent(paragraphs.slice(0, 2).join(" "))
    }
  }

  // If no description from itinerary, try first substantial paragraph in the doc
  if (!tour.description) {
    for (const s of sections) {
      if (s.level > 0 && s.body) {
        const paragraphs = s.body
          .split(/\n\n+/)
          .map((p) => stripMarkdown(p))
          .filter(
            (p) =>
              p.length > 60 &&
              !p.match(/^(Tour|Operator|Max|Age|Operated)/i) &&
              !p.startsWith("|") &&
              !p.match(/^Day\s+\|/i),
          )
        if (paragraphs.length > 0) {
          tour.description = normalizeContent(paragraphs[0])
          break
        }
      }
    }
  }

  // --- Itinerary: Day N headings ---
  const itinerary: ItineraryDay[] = []
  const dayHeadingPattern = /^Day\s+(\d+)/i

  for (const s of sections) {
    // Match headings like "Day 1: Ho Chi Minh city arrival" or "**Day 1: ...**"
    const cleanHeading = stripLine(s.heading)
    const dayMatch = cleanHeading.match(dayHeadingPattern)
    if (!dayMatch) continue

    const dayNumber = Number.parseInt(dayMatch[1], 10)
    let title = cleanHeading
      .replace(dayHeadingPattern, "")
      .replace(/^[:\s–—-]+/, "")
      .trim()
    if (!title) title = `Day ${dayNumber}`

    // Parse body for description, meals, accommodation
    const bodyLines = s.body.split("\n")
    const descLines: string[] = []
    let meals: string | undefined
    let accommodation: string | undefined

    for (const line of bodyLines) {
      const stripped = stripLine(line)
      const lower = stripped.toLowerCase()

      // Check for meals
      const mealMatch = stripped.match(/^_?Meal:?\s*(.+?)_?$/i)
      if (mealMatch) {
        meals = mealMatch[1].replace(/_/g, "").trim()
        continue
      }

      // Check for accommodation
      const accomMatch = stripped.match(/^_?Accommodation:?\s*(.+?)_?$/i)
      if (accomMatch) {
        accommodation = accomMatch[1].replace(/_/g, "").trim()
        continue
      }

      // Skip notes, empty lines, image-only lines
      if (
        lower.startsWith("_noted:") ||
        lower.startsWith("noted:") ||
        stripped.length === 0 ||
        /^!\[/.test(line.trim())
      ) {
        continue
      }

      // Remove leading/trailing underscores (italic markers)
      const cleaned = stripped.replace(/^_+|_+$/g, "").trim()
      if (cleaned.length > 5) {
        descLines.push(cleaned)
      }
    }

    const description = normalizeContent(descLines.join(" ").slice(0, 1000))

    if (description.length > 10 || title.length > 3) {
      itinerary.push({
        dayNumber,
        title: normalizeContent(title),
        description,
        ...(meals ? { meals } : {}),
        ...(accommodation ? { accommodation } : {}),
      })
    }
  }

  if (itinerary.length > 0) {
    tour.itinerary = itinerary
    // Update duration from itinerary if not already set
    const maxDay = Math.max(...itinerary.map((d) => d.dayNumber))
    if (!tour.durationDays && maxDay > 0) {
      tour.durationDays = maxDay
      tour.durationString = `${maxDay} Day${maxDay > 1 ? "s" : ""}`
    }
  }

  // --- Includes / Excludes ---
  // Many heading variants: "What's Included", "Inclusions:", "INCLUSIONS:", "Trip Includes",
  // "The price inclusions:", "Inclusions/Exclusions"
  for (const s of sections) {
    const heading = stripLine(s.heading).toLowerCase()

    // Combined section: "Inclusions/Exclusions"
    if (heading.includes("inclusion") && heading.includes("exclusion")) {
      // Split body at "Exclusion" sub-heading or pattern
      const splitIdx = s.body.search(/#{1,6}\s*\*?\*?Exclusion/i)
      if (splitIdx > 0) {
        tour.includes = extractBulletItems(s.body.slice(0, splitIdx)).map(normalizeContent)
        tour.excludes = extractBulletItems(s.body.slice(splitIdx)).map(normalizeContent)
      } else {
        // Try splitting at a blank line + "Exclusion" mention
        const exclIdx = s.body.search(/\n.*exclusion/i)
        if (exclIdx > 0) {
          tour.includes = extractBulletItems(s.body.slice(0, exclIdx)).map(normalizeContent)
          tour.excludes = extractBulletItems(s.body.slice(exclIdx)).map(normalizeContent)
        } else {
          tour.includes = extractBulletItems(s.body).map(normalizeContent)
        }
      }
      continue
    }

    // Includes section
    if (
      heading.includes("what's included") ||
      heading.includes("what's included") ||
      heading.includes("inclusion") ||
      heading.includes("trip include") ||
      heading.includes("price inclusion")
    ) {
      const items = extractBulletItems(s.body).map(normalizeContent)
      if (items.length > 0) tour.includes = items

      // "What's Included" in Indochina often has sub-sections (Accommodation, Flights, etc.)
      // The bullet extraction handles these since they're indented lists
      continue
    }

    // Excludes section
    if (
      heading.includes("exclusion") ||
      heading.includes("trip exclude") ||
      heading.includes("not included") ||
      heading.includes("important notes and exclusion")
    ) {
      const items = extractBulletItems(s.body).map(normalizeContent)
      if (items.length > 0) tour.excludes = items
    }
  }

  // --- Highlights: some Indochina tours have highlights sections ---
  const highlightSection = sections.find((s) => {
    const h = stripLine(s.heading).toLowerCase()
    return h.includes("highlight") && !h.includes("day")
  })
  if (highlightSection) {
    const items = extractBulletItems(highlightSection.body).map(normalizeContent)
    if (items.length > 0) tour.highlights = items
  }

  // --- Images ---
  const images = extractImages(md)
  if (images.length > 0) {
    tour.images = images
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main() {
  const inputPath = resolve(process.cwd(), "scripts/output/scraped-tours-full.json")

  console.log(`Reading ${inputPath}...`)
  const raw = readFileSync(inputPath, "utf-8")
  const data: ScrapedFile = JSON.parse(raw)
  console.log(`Loaded ${data.tours.length} tours`)

  let parsed = 0
  let skipped = 0
  let stillRaw = 0

  for (const tour of data.tours) {
    if (!tour.rawMarkdown) {
      skipped++
      continue
    }

    // Parse based on source
    if (tour.source === "vietnamescape") {
      parseVietnamEscape(tour)
    } else if (tour.source === "indochina") {
      parseIndochina(tour)
    }

    // Check if parsing yielded a name
    if (tour.name && tour.name.length > 3) {
      parsed++
      tour.rawMarkdown = null

      // Log extraction summary
      const priceStr = tour.price ? `$${tour.price}` : "–"
      console.log(
        `  [${tour.slug}] name=\u2713 desc=${tour.description ? "\u2713" : "\u2717"} highlights=${tour.highlights.length} itinerary=${tour.itinerary.length} includes=${tour.includes.length} excludes=${tour.excludes.length} images=${tour.images.length} price=${priceStr}`,
      )
    } else {
      stillRaw++
      console.log(`  [${tour.slug}] FAILED — no name extracted`)
    }
  }

  // Write updated data back
  writeFileSync(inputPath, JSON.stringify(data, null, 2))

  console.log(
    `\nParsed ${parsed}/${data.tours.length} tours, ${stillRaw} still have unparsed markdown`,
  )
  if (skipped > 0) {
    console.log(`Skipped ${skipped} tours (no rawMarkdown)`)
  }
  console.log(`Output: ${inputPath}`)
}

main()
