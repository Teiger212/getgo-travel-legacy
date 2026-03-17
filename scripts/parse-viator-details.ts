/**
 * Parse scraped Viator tour detail pages into structured JSON.
 *
 * Reads:  .firecrawl/details/*.json  (individual tour markdown)
 *         .firecrawl/viator-tours-filtered.json  (listing data with prices/durations)
 * Writes: .firecrawl/viator-tours-detailed.json
 *
 * Usage: npx tsx scripts/parse-viator-details.ts
 */

import * as fs from "fs"
import * as path from "path"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ViatorTourDetailed {
  title: string
  slug: string
  price: number
  duration: string
  durationHours: number
  durationDays: number
  region: string
  city: string
  viatorUrl: string
  imageUrl: string | null
  description: string
  highlights: string[]
  includes: string[]
  excludes: string[]
  itinerary: { stepNumber: number; title: string; description: string }[]
  rating: number
  reviewCount: number
  tourType: string
}

// ---------------------------------------------------------------------------
// City → Region mapping
// ---------------------------------------------------------------------------

const CITY_TO_REGION: Record<string, string> = {
  Hanoi: "hanoi",
  "Ha Long Bay": "halong",
  "Ha-Long-Bay": "halong",
  "Tuan Chau Island": "halong",
  "Tuan-Chau-Island": "halong",
  "Cat Ba": "halong",
  "Cat-Ba": "halong",
  Sapa: "sapa",
  "Cao Bang": "sapa",
  "Cao-Bang": "sapa",
  "Northern Vietnam": "sapa",
  "Northern-Vietnam": "sapa",
  Hue: "hue",
  "Dong Hoi": "hue",
  "Dong-Hoi": "hue",
  "Da Nang": "hoian",
  "Da-Nang": "hoian",
  "Hoi An": "hoian",
  "Hoi-An": "hoian",
  "Central Vietnam": "hoian",
  "Central-Vietnam": "hoian",
  "Da Lat": "centralHighlands",
  "Da-Lat": "centralHighlands",
  "Nha Trang": "centralHighlands",
  "Nha-Trang": "centralHighlands",
  "Phan Thiet": "centralHighlands",
  "Phan-Thiet": "centralHighlands",
  "Ho Chi Minh City": "hochiminh",
  "Ho-Chi-Minh-City": "hochiminh",
  "Vung Tau": "hochiminh",
  "Vung-Tau": "hochiminh",
  "Phu Quoc": "mekong",
  "Phu-Quoc": "mekong",
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .substring(0, 80)
}

function parseDuration(dur: string): { hours: number; days: number; formatted: string } {
  const dayMatch = dur.match(/(\d+)\s*days?/i)
  const hourMatch = dur.match(/(\d+)\s*hours?/i)
  const minMatch = dur.match(/(\d+)\s*min/i)

  let totalHours = 0
  if (dayMatch) totalHours += parseInt(dayMatch[1]) * 24
  if (hourMatch) totalHours += parseInt(hourMatch[1])
  if (minMatch) totalHours += parseInt(minMatch[1]) / 60

  const days = dayMatch ? parseInt(dayMatch[1]) : totalHours >= 24 ? Math.ceil(totalHours / 24) : 1

  // Format nicely
  let formatted = dur.trim()
  if (dayMatch && parseInt(dayMatch[1]) > 1) {
    formatted = `${dayMatch[1]} days`
  } else if (hourMatch && minMatch) {
    formatted = `${hourMatch[1]} hours ${minMatch[1]} minutes`
  } else if (hourMatch) {
    formatted = `${hourMatch[1]} hours`
  }

  return { hours: totalHours || 1, days, formatted }
}

function inferTourType(title: string): string {
  const t = title.toLowerCase()
  if (t.includes("private")) return "private"
  if (t.includes("cooking") || t.includes("heritage") || t.includes("dmz") || t.includes("cultural")) return "cultural"
  if (t.includes("trek") || t.includes("motorbike") || t.includes("kayak") || t.includes("adventure")) return "adventure"
  if (t.includes("family")) return "family"
  if (t.includes("vip") || t.includes("luxury")) return "luxury"
  return "group"
}

function extractCity(url: string): string {
  const match = url.match(/\/tours\/([^/]+)\//)
  return match ? decodeURIComponent(match[1]).replace(/-/g, " ") : "Unknown"
}

function cleanTitle(title: string): string {
  // Fix ALL CAPS words longer than 3 chars (keep DMZ, VIP, etc.)
  return title
    .replace(/\b([A-Z]{4,})\b/g, (m) => m.charAt(0) + m.slice(1).toLowerCase())
    .replace(/\s+/g, " ")
    .trim()
}

// ---------------------------------------------------------------------------
// Markdown parsing
// ---------------------------------------------------------------------------

function extractSection(md: string, heading: string, stopHeadings: string[]): string {
  const startPattern = `## ${heading}`
  const startIdx = md.indexOf(startPattern)
  if (startIdx < 0) return ""

  const afterHeading = startIdx + startPattern.length
  let endIdx = md.length

  for (const stop of stopHeadings) {
    const idx = md.indexOf(`## ${stop}`, afterHeading)
    if (idx > 0 && idx < endIdx) endIdx = idx
  }

  return md.substring(afterHeading, endIdx).trim()
}

function parseOverview(md: string): string {
  const section = extractSection(md, "Overview", ["What's Included", "What You'll Do", "Meeting"])
  // Clean markdown artifacts
  return section
    .replace(/\\-\s*/g, "- ")
    .replace(/\\\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/See \d+ More/g, "")
    .replace(/Read more/g, "")
    .replace(/…$/gm, "")
    .trim()
    .substring(0, 1000) // Cap at reasonable length
}

function parseListSection(md: string, heading: string, stopHeadings: string[]): string[] {
  const section = extractSection(md, heading, stopHeadings)
  if (!section) return []

  const items: string[] = []
  const lines = section.split("\n")

  for (const line of lines) {
    const cleaned = line.replace(/^[-•*]\s*/, "").replace(/\\-\s*/, "").trim()
    if (
      cleaned.length > 3 &&
      cleaned.length < 200 &&
      !cleaned.startsWith("See ") &&
      !cleaned.startsWith("Show ") &&
      !cleaned.startsWith("##")
    ) {
      items.push(cleaned)
    }
  }

  return items
}

function parseIncludes(md: string): { includes: string[]; excludes: string[] } {
  const section = extractSection(md, "What's Included", ["Meeting", "Itinerary"])
  if (!section) return { includes: [], excludes: [] }

  const includes: string[] = []
  const excludes: string[] = []
  let isExclude = false

  for (const line of section.split("\n")) {
    const cleaned = line.replace(/^[-•*]\s*/, "").replace(/\\-\s*/, "").trim()

    if (cleaned.length < 3 || cleaned.length > 200) continue
    if (cleaned.startsWith("See ") || cleaned.startsWith("Show ") || cleaned.startsWith("##")) continue

    // Viator uses a blank line or section-style break before excludes
    // Excludes are sometimes marked with different formatting
    if (cleaned.toLowerCase().includes("not included") || cleaned.toLowerCase().includes("what's not")) {
      isExclude = true
      continue
    }

    if (isExclude) {
      excludes.push(cleaned)
    } else {
      includes.push(cleaned)
    }
  }

  return { includes, excludes }
}

function parseItinerary(md: string): { stepNumber: number; title: string; description: string }[] {
  const section = extractSection(md, "Itinerary", ["Additional Info", "Cancellation"])
  if (!section) return []

  const steps: { stepNumber: number; title: string; description: string }[] = []

  // Pattern: number followed by title, then description
  // Viator format: "1\n\nTitle\n\nDescription..."
  const blocks = section.split(/(?:^|\n)(\d+)\n/gm)

  for (let i = 1; i < blocks.length; i += 2) {
    const stepNum = parseInt(blocks[i])
    const content = blocks[i + 1]?.trim() || ""

    if (!content || isNaN(stepNum)) continue

    const lines = content.split("\n").filter((l) => l.trim())
    const title = lines[0]?.replace(/\(.*?\)/g, "").trim() || `Stop ${stepNum}`
    const desc = lines
      .slice(1)
      .filter((l) => !l.match(/^\d+ minutes?|Admission|Read more|…$/i))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim()
      .substring(0, 500)

    if (title.length > 3) {
      steps.push({ stepNumber: stepNum, title, description: desc })
    }
  }

  return steps
}

function parseRating(md: string): { rating: number; reviewCount: number } {
  // Look for "X.X\n\nbased on N reviews"
  const ratingMatch = md.match(/(\d\.\d)\s*\n\s*based on (\d[\d,]*) reviews?/i)
  if (ratingMatch) {
    return {
      rating: parseFloat(ratingMatch[1]),
      reviewCount: parseInt(ratingMatch[2].replace(/,/g, "")),
    }
  }

  // Fallback: look for "N Reviews" near the top
  const reviewMatch = md.match(/(\d[\d,]*)\s*Reviews?/i)
  return {
    rating: 4.5, // default
    reviewCount: reviewMatch ? parseInt(reviewMatch[1].replace(/,/g, "")) : 0,
  }
}

function parseMainImage(md: string): string | null {
  // Get the first large image (674x446 or 800x600)
  const imgMatch = md.match(/https:\/\/media\.tacdn\.com\/media\/attractions-splice-spp-674x446\/[^\s)]+/)
  if (imgMatch) return imgMatch[0]

  // Fallback to any tacdn image
  const fallback = md.match(/https:\/\/media\.tacdn\.com\/media\/[^\s)]+/)
  return fallback ? fallback[0] : null
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main() {
  const detailsDir = ".firecrawl/details"
  const filteredPath = ".firecrawl/viator-tours-filtered.json"

  const filtered = JSON.parse(fs.readFileSync(filteredPath, "utf-8")) as {
    title: string
    price: number
    duration: string
    image: string | null
    url: string
  }[]

  // Build URL → listing data lookup
  const listingByUrl = new Map(filtered.map((t) => [t.url, t]))

  const files = fs.readdirSync(detailsDir).filter((f) => f.endsWith(".json"))
  const tours: ViatorTourDetailed[] = []
  let parsed = 0
  let skipped = 0

  for (const file of files) {
    const raw = JSON.parse(fs.readFileSync(path.join(detailsDir, file), "utf-8"))
    const md = raw.markdown as string
    if (!md) {
      skipped++
      continue
    }

    // Match to listing data via URL
    const sourceUrl = raw.metadata?.sourceURL || raw.metadata?.url || ""
    const listing = listingByUrl.get(sourceUrl)

    const city = extractCity(sourceUrl)
    const cityKey = city.replace(/\s/g, "-")
    const region = CITY_TO_REGION[city] || CITY_TO_REGION[cityKey] || ""

    if (!region) {
      console.warn(`  No region for city: "${city}" — ${file}`)
    }

    // Extract title from H1
    const h1Match = md.match(/^# (.+)$/m)
    const title = cleanTitle(h1Match ? h1Match[1] : listing?.title || file.replace(".json", ""))

    const description = parseOverview(md)
    const { includes, excludes } = parseIncludes(md)
    const itinerary = parseItinerary(md)
    const { rating, reviewCount } = parseRating(md)
    const mainImage = parseMainImage(md)

    const dur = parseDuration(listing?.duration || "1 day")
    const slug = slugify(title)

    tours.push({
      title,
      slug,
      price: listing?.price || 0,
      duration: dur.formatted,
      durationHours: dur.hours,
      durationDays: dur.days,
      region,
      city,
      viatorUrl: sourceUrl,
      imageUrl: mainImage || listing?.image || null,
      description: description || `Explore ${city} on this guided tour.`,
      highlights: [], // Will extract from description if needed
      includes,
      excludes,
      itinerary,
      rating,
      reviewCount,
      tourType: inferTourType(title),
    })
    parsed++
  }

  // Deduplicate by slug
  const seen = new Set<string>()
  const unique = tours.filter((t) => {
    if (seen.has(t.slug)) return false
    seen.add(t.slug)
    return true
  })

  console.log(`Parsed: ${parsed}, Skipped: ${skipped}, Unique: ${unique.length}`)
  console.log(`\nBy region:`)
  const byRegion: Record<string, number> = {}
  unique.forEach((t) => {
    byRegion[t.region || "unknown"] = (byRegion[t.region || "unknown"] || 0) + 1
  })
  Object.entries(byRegion)
    .sort((a, b) => b[1] - a[1])
    .forEach(([r, c]) => console.log(`  ${r}: ${c}`))

  const outPath = ".firecrawl/viator-tours-detailed.json"
  fs.writeFileSync(outPath, JSON.stringify(unique, null, 2))
  console.log(`\nSaved to ${outPath}`)

  // Print a few samples
  console.log("\n--- Sample tours ---")
  unique.slice(0, 3).forEach((t) => {
    console.log(`\n${t.title} (${t.city})`)
    console.log(`  Region: ${t.region} | $${t.price} | ${t.duration} | ${t.tourType}`)
    console.log(`  Rating: ${t.rating} (${t.reviewCount} reviews)`)
    console.log(`  Desc: ${t.description.substring(0, 100)}...`)
    console.log(`  Includes: ${t.includes.length} | Excludes: ${t.excludes.length} | Itinerary: ${t.itinerary.length} steps`)
  })
}

main()
