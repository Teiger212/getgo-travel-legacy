/**
 * Sanity Document Transformer
 *
 * Reads scraped JSON files and outputs Sanity NDJSON ready for import.
 * Handles deduplication across sources, region mapping, content normalization,
 * and deterministic document IDs for idempotent imports.
 *
 * Usage:
 *   pnpm exec tsx scripts/transform-to-sanity.ts
 */
import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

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

interface ScrapedCruise {
  slug: string
  sourceUrl: string
  name: string
  description: string
  fullDescription: string | null
  duration: string | null
  location: string
  launchYear: number | null
  cabinCount: number | null
  price: number | null
  rating: number | null
  reviewCount: number | null
  guests: string | null
  images: string[]
  cabinTypes: Array<{
    name: string
    description: string
    images: string[]
    price: number | null
    size: string | null
    amenities: string[]
  }>
  inclusions: string[]
  exclusions: string[]
  itineraries?: Array<{
    name: string
    days: Array<{
      dayNumber: number
      title: string
      meals: string
      activities: Array<{ time: string; activity: string }>
    }>
  }>
  itinerary?: Array<{
    dayTitle: string
    dayDescription: string | null
    activities: Array<{ time: string; activity: string }>
  }>
  rawMarkdown: string | null
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity documents are untyped for NDJSON output
type SanityDoc = Record<string, any>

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

// --- Location aliases for region mapping ---

const LOCATION_ALIASES: Record<string, string[]> = {
  halong: [
    "ha long",
    "halong",
    "ha-long",
    "bai tu long",
    "lan ha",
    "cat ba",
    "tuan chau",
    "ti top",
  ],
  hanoi: ["hanoi", "ha noi", "old quarter", "hoan kiem", "west lake", "ho tay", "ba vi"],
  sapa: ["sapa", "sa pa", "fansipan", "lao cai", "bac ha", "mu cang chai", "ta van"],
  ninhbinh: [
    "ninh binh",
    "ninh-binh",
    "tam coc",
    "trang an",
    "bai dinh",
    "hoa lu",
    "cuc phuong",
    "van long",
  ],
  hue: ["hue", "hue city", "imperial city", "phong nha", "dmz", "hai van", "lang co"],
  hoian: [
    "hoi an",
    "hoian",
    "da nang",
    "danang",
    "my son",
    "marble mountain",
    "ba na",
    "cham island",
  ],
  centralHighlands: ["da lat", "dalat", "buon ma thuot", "pleiku", "kon tum", "central highlands"],
  southCoast: ["nha trang", "nhatrang", "mui ne", "phan thiet", "quy nhon", "phu yen", "phu quoc"],
  hochiminh: [
    "ho chi minh",
    "hcmc",
    "saigon",
    "sai gon",
    "cu chi",
    "district 1",
    "ben thanh",
    "cholon",
  ],
  mekong: [
    "mekong",
    "mekong delta",
    "can tho",
    "vinh long",
    "ben tre",
    "my tho",
    "chau doc",
    "cai be",
    "cai rang",
  ],
  northeast: ["cao bang", "ba be", "ban gioc", "ha giang", "dong van", "meo vac", "lang son"],
}

function inferRegion(tour: ScrapedTour): string | undefined {
  // Check slug, name, description, destinations, highlights
  const searchText = [tour.slug, tour.name, tour.description, ...(tour.highlights ?? [])]
    .join(" ")
    .toLowerCase()

  // Score each region by number of matching aliases
  let bestRegion: string | undefined
  let bestScore = 0

  for (const [region, aliases] of Object.entries(LOCATION_ALIASES)) {
    let score = 0
    for (const alias of aliases) {
      if (searchText.includes(alias.toLowerCase())) {
        score++
      }
    }
    if (score > bestScore) {
      bestScore = score
      bestRegion = region
    }
  }

  return bestScore > 0 ? bestRegion : undefined
}

// --- Tour type inference ---

function inferTourType(
  tour: ScrapedTour,
): "private" | "group" | "family" | "luxury" | "adventure" | "cultural" {
  const text = [tour.slug, tour.name, tour.description, ...(tour.highlights ?? [])]
    .join(" ")
    .toLowerCase()

  if (text.includes("luxury") || text.includes("premium")) return "luxury"
  if (text.includes("adventure") || text.includes("trekking") || text.includes("hiking"))
    return "adventure"
  if (text.includes("family") || text.includes("kid")) return "family"
  if (text.includes("group") || text.includes("join-in")) return "group"
  if (text.includes("cultural") || text.includes("heritage") || text.includes("temple"))
    return "cultural"
  return "private"
}

// --- Deduplication ---

function computeRichness(tour: ScrapedTour): number {
  let score = 0
  if (tour.name) score += 1
  if (tour.description && tour.description.length > 20) score += 2
  if (tour.highlights?.length) score += tour.highlights.length
  if (tour.includes?.length) score += tour.includes.length
  if (tour.excludes?.length) score += tour.excludes.length
  if (tour.itinerary?.length) score += tour.itinerary.length * 2
  if (tour.images?.length) score += tour.images.length
  if (tour.price) score += 1
  if (tour.rating) score += 1
  return score
}

function slugSimilarity(a: string, b: string): number {
  const aParts = a.toLowerCase().split(/[-_]/).filter(Boolean)
  const bParts = b.toLowerCase().split(/[-_]/).filter(Boolean)
  const common = aParts.filter((p) => bParts.includes(p))
  return common.length / Math.max(aParts.length, bParts.length, 1)
}

function _deduplicateTours(tours: ScrapedTour[]): ScrapedTour[] {
  const indochina = tours.filter((t) => t.source === "indochina")
  const vietnamescape = tours.filter((t) => t.source === "vietnamescape")

  const duplicateIndices = new Set<number>()
  const deduped: Array<{ kept: ScrapedTour; removed: ScrapedTour }> = []

  for (let i = 0; i < indochina.length; i++) {
    const ic = indochina[i]
    for (let j = 0; j < vietnamescape.length; j++) {
      if (duplicateIndices.has(j)) continue
      const ve = vietnamescape[j]

      // Check: same duration + slug similarity > 0.5 + same region
      const sameDuration = ic.durationDays != null && ic.durationDays === ve.durationDays
      const simSlug = slugSimilarity(ic.slug, ve.slug)
      const sameRegion = inferRegion(ic) != null && inferRegion(ic) === inferRegion(ve)

      // Hard block: if both have durations and they differ by more than 1 day, never match
      const durationMismatch =
        ic.durationDays != null &&
        ve.durationDays != null &&
        Math.abs(ic.durationDays - ve.durationDays) > 1

      if (durationMismatch) continue

      if ((sameDuration && simSlug > 0.5) || (sameRegion && simSlug > 0.6)) {
        // Keep the richer listing
        const icScore = computeRichness(ic)
        const veScore = computeRichness(ve)
        if (icScore >= veScore) {
          duplicateIndices.add(j)
          deduped.push({ kept: ic, removed: ve })
        } else {
          // Mark indochina as duplicate instead -- we'll just skip it
          deduped.push({ kept: ve, removed: ic })
          // Replace the indochina entry with a marker
          indochina[i] = null as unknown as ScrapedTour
        }
        break
      }
    }
  }

  // Log deduplicated pairs
  for (const { kept, removed } of deduped) {
    console.log(
      `  DEDUP: "${kept.name || kept.slug}" (${kept.source}) kept over "${removed.name || removed.slug}" (${removed.source})`,
    )
  }

  // Combine: non-null indochina + non-duplicate vietnamescape
  const result = [
    ...indochina.filter(Boolean),
    ...vietnamescape.filter((_, i) => !duplicateIndices.has(i)),
  ]

  console.log(
    `  Deduplication: ${tours.length} -> ${result.length} (${deduped.length} duplicates removed)`,
  )
  return result
}

// --- Key generation ---

let keyCounter = 0
function makeKey(prefix: string): string {
  keyCounter++
  return `${prefix}-${keyCounter}`
}

// --- Transform tours ---

function transformTours(tours: ScrapedTour[]): SanityDoc[] {
  const docs: SanityDoc[] = []

  for (const tour of tours) {
    const slug = tour.slug
    const source = tour.source
    const tourId = `imported-tour-${source}-${slug}`
    const translationId = `imported-tourTranslation-${source}-${slug}-en`

    // Parent document
    const parentDoc: SanityDoc = {
      _id: tourId,
      _type: "tour",
      internalName: normalizeContent(tour.name) || slug,
      slug: { _type: "slug", current: slug },
      countries: ["Vietnam"],
      durationDays: tour.durationDays ?? undefined,
      price: tour.price ?? undefined,
      rating: tour.rating ?? undefined,
      reviewCount: tour.reviewCount ?? undefined,
      groupSize: tour.groupSize ?? undefined,
    }

    const region = inferRegion(tour)
    if (region) parentDoc.region = region

    const tourType = inferTourType(tour)
    parentDoc.tourType = tourType

    // Extract destinations from name/highlights
    const destinations = extractDestinations(tour)
    if (destinations.length > 0) parentDoc.destinations = destinations

    docs.push(parentDoc)

    // Translation document
    const translationDoc: SanityDoc = {
      _id: translationId,
      _type: "tourTranslation",
      tour: { _type: "reference", _ref: tourId },
      language: "en",
      name: normalizeContent(tour.name),
      description: normalizeContent(tour.description),
      duration:
        tour.durationString || (tour.durationDays ? `${tour.durationDays} Days` : undefined),
    }

    if (tour.highlights?.length) {
      translationDoc.highlights = tour.highlights.map((h) => normalizeContent(h))
    }

    if (tour.includes?.length) {
      translationDoc.includes = tour.includes.map((i) => normalizeContent(i))
    }

    if (tour.excludes?.length) {
      translationDoc.excludes = tour.excludes.map((e) => normalizeContent(e))
    }

    if (tour.itinerary?.length) {
      translationDoc.itinerary = tour.itinerary.map((day) => ({
        _key: makeKey("day"),
        _type: "day",
        dayNumber: day.dayNumber,
        title: normalizeContent(day.title),
        description: normalizeContent(day.description),
        meals: day.meals ? normalizeContent(day.meals) : undefined,
        accommodation: day.accommodation ? normalizeContent(day.accommodation) : undefined,
      }))
    }

    // SEO
    const metaTitle = `${normalizeContent(tour.name)} | GetGo Travel`
    const metaDescription = normalizeContent(tour.description)?.slice(0, 160) || ""
    if (metaTitle.length > 15 || metaDescription.length > 10) {
      translationDoc.seo = { metaTitle, metaDescription }
    }

    docs.push(translationDoc)
  }

  return docs
}

// --- Extract destinations ---

function extractDestinations(tour: ScrapedTour): string[] {
  const destinations = new Set<string>()
  const text = [tour.name, tour.description, ...(tour.highlights ?? [])].join(" ")

  const cityNames = [
    "Hanoi",
    "Ho Chi Minh City",
    "Saigon",
    "Da Nang",
    "Hoi An",
    "Hue",
    "Sapa",
    "Ninh Binh",
    "Ha Long",
    "Nha Trang",
    "Da Lat",
    "Mui Ne",
    "Can Tho",
    "Phu Quoc",
    "Cao Bang",
    "Ha Giang",
  ]

  for (const city of cityNames) {
    if (text.toLowerCase().includes(city.toLowerCase())) {
      // Normalize Saigon to Ho Chi Minh City
      if (city === "Saigon") {
        destinations.add("Ho Chi Minh City")
      } else {
        destinations.add(city)
      }
    }
  }

  return [...destinations]
}

// --- Transform cruises ---

function transformCruises(cruises: ScrapedCruise[]): SanityDoc[] {
  const docs: SanityDoc[] = []

  for (const cruise of cruises) {
    const slug = cruise.slug
    const cruiseId = `imported-cruise-${slug}`
    const translationId = `imported-cruiseTranslation-${slug}-en`

    // Derive durationNights from itinerary data
    let durationNights: number | undefined
    let derivedDuration: string | undefined
    const firstItinerary = cruise.itineraries?.[0]
    if (firstItinerary) {
      // Parse from itinerary name (e.g. "7 days 6 nights")
      const nightMatch = firstItinerary.name?.match(/(\d+)\s*night/i)
      const dayMatch = firstItinerary.name?.match(/(\d+)\s*day/i)
      if (nightMatch) {
        durationNights = Number.parseInt(nightMatch[1], 10)
      } else if (firstItinerary.days?.length) {
        durationNights = Math.max(firstItinerary.days.length - 1, 1)
      }
      if (dayMatch && nightMatch) {
        derivedDuration = `${dayMatch[1]} Days / ${nightMatch[1]} ${durationNights === 1 ? "Night" : "Nights"}`
      }
    } else if (cruise.duration) {
      const match = cruise.duration.match(/(\d+)\s*Night/i)
      if (match) {
        durationNights = Number.parseInt(match[1], 10)
      }
      derivedDuration = cruise.duration
    }

    // Parent document
    const parentDoc: SanityDoc = {
      _id: cruiseId,
      _type: "cruise",
      internalName: normalizeContent(cruise.name) || slug,
      slug: { _type: "slug", current: slug },
      location: cruise.location,
      launchYear: cruise.launchYear ?? undefined,
      cabinCount: cruise.cabinCount ?? undefined,
      durationNights,
      rating: cruise.rating ?? undefined,
      reviewCount: cruise.reviewCount ?? undefined,
      price: cruise.price ?? undefined,
    }

    docs.push(parentDoc)

    // Translation document
    const translationDoc: SanityDoc = {
      _id: translationId,
      _type: "cruiseTranslation",
      cruise: { _type: "reference", _ref: cruiseId },
      language: "en",
      name: normalizeContent(cruise.name),
      description: normalizeContent(cruise.description),
      duration: derivedDuration ?? cruise.duration ?? undefined,
      guests: cruise.guests ?? undefined,
    }

    // Itinerary — handle both `itineraries[].days[]` (Jina scraper) and `itinerary[]` (old format)
    const itinDays =
      cruise.itineraries?.[0]?.days ?? // Jina format: pick first variant (e.g., 2D1N)
      cruise.itinerary ?? // old format
      []

    if (itinDays.length) {
      translationDoc.itinerary = itinDays.map((day) => {
        // Jina format has: dayNumber, title, meals, activities[]
        // Old format has: dayTitle, dayDescription, activities[]
        const dayTitle = ("title" in day ? day.title : day.dayTitle) ?? ""
        const dayDescription = ("meals" in day ? day.meals : day.dayDescription) ?? ""
        const activities =
          "activities" in day && day.activities?.length
            ? day.activities.map((a: { time: string; activity: string }) => ({
                _key: makeKey("act"),
                _type: "activity",
                time: normalizeContent(a.time),
                activity: normalizeContent(a.activity),
              }))
            : undefined

        return {
          _key: makeKey("day"),
          _type: "day",
          title: normalizeContent(dayTitle),
          description: normalizeContent(dayDescription) || undefined,
          activities,
        }
      })
    }

    if (cruise.inclusions?.length) {
      translationDoc.includes = cruise.inclusions.map((i) => normalizeContent(i))
    }

    if (cruise.exclusions?.length) {
      translationDoc.excludes = cruise.exclusions.map((e) => normalizeContent(e))
    }

    // Cabin types
    if (cruise.cabinTypes?.length) {
      translationDoc.cabinTypes = cruise.cabinTypes.map((cabin) => ({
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
        // image left empty -- upload manually in Sanity Studio
      }))
    }

    // SEO
    const metaTitle = `${normalizeContent(cruise.name)} | GetGo Travel`
    const metaDescription = normalizeContent(cruise.description)?.slice(0, 160) || ""
    if (metaTitle.length > 15 || metaDescription.length > 10) {
      translationDoc.seo = { metaTitle, metaDescription }
    }

    docs.push(translationDoc)
  }

  return docs
}

// --- Main ---

function main() {
  const outDir = resolve(process.cwd(), "scripts/output")

  console.log("=== Sanity Document Transformer ===\n")

  // Read scraped tour data
  let tours: ScrapedTour[] = []
  try {
    const tourData = JSON.parse(readFileSync(resolve(outDir, "scraped-tours-full.json"), "utf-8"))
    tours = tourData.tours ?? []
    console.log(`Loaded ${tours.length} scraped tours`)
  } catch {
    console.warn("No scraped-tours-full.json found -- skipping tours")
  }

  // Read scraped cruise data
  let cruises: ScrapedCruise[] = []
  try {
    const cruiseData = JSON.parse(
      readFileSync(resolve(outDir, "scraped-cruises-full.json"), "utf-8"),
    )
    cruises = cruiseData.cruises ?? []
    console.log(`Loaded ${cruises.length} scraped cruises`)
  } catch {
    console.warn("No scraped-cruises-full.json found -- skipping cruises")
  }

  if (tours.length === 0 && cruises.length === 0) {
    console.error("No data to transform. Run scrapers first.")
    process.exit(1)
  }

  // Skip deduplication — user will merge duplicates manually in Sanity Studio
  // To re-enable: uncomment deduplicateTours call below
  // const dedupedTours = deduplicateTours(tours)

  // Transform
  console.log("\n--- Transforming Tours ---")
  const tourDocs = transformTours(tours)
  const tourParents = tourDocs.filter((d) => d._type === "tour")
  const tourTranslations = tourDocs.filter((d) => d._type === "tourTranslation")
  console.log(`  ${tourParents.length} tour parent docs`)
  console.log(`  ${tourTranslations.length} tour translation docs`)

  console.log("\n--- Transforming Cruises ---")
  const cruiseDocs = transformCruises(cruises)
  const cruiseParents = cruiseDocs.filter((d) => d._type === "cruise")
  const cruiseTranslations = cruiseDocs.filter((d) => d._type === "cruiseTranslation")
  console.log(`  ${cruiseParents.length} cruise parent docs`)
  console.log(`  ${cruiseTranslations.length} cruise translation docs`)

  // Write NDJSON -- parents first, then translations (Sanity needs references to resolve)
  const allDocs = [...tourParents, ...cruiseParents, ...tourTranslations, ...cruiseTranslations]

  const ndjson = allDocs.map((doc) => JSON.stringify(doc)).join("\n")
  const outputPath = resolve(outDir, "sanity-import.ndjson")
  writeFileSync(outputPath, ndjson)

  console.log(`\n=== Summary ===`)
  console.log(`Tour parent docs: ${tourParents.length}`)
  console.log(`Tour translations: ${tourTranslations.length}`)
  console.log(`Cruise parent docs: ${cruiseParents.length}`)
  console.log(`Cruise translations: ${cruiseTranslations.length}`)
  console.log(`Total documents: ${allDocs.length}`)
  console.log(`Output: ${outputPath}`)

  // Check for normalized content issues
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

main()
