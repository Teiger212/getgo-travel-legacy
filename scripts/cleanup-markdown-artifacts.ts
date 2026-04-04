/**
 * Cleanup Markdown Artifacts from Cruise and Tour Translations
 *
 * Strips markdown syntax (**bold**, [links](url), ## headers, - lists, tables, images, <br>)
 * from plain text fields in English cruiseTranslation and tourTranslation documents.
 * These artifacts leaked in from the scrape-and-import pipeline.
 *
 * Usage:
 *   pnpm exec tsx scripts/cleanup-markdown-artifacts.ts           # dry-run (default)
 *   pnpm exec tsx scripts/cleanup-markdown-artifacts.ts --confirm  # live write
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- CLI flags ---

const dryRun = !process.argv.includes("--confirm")

// --- Env guards ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const apiVersion = "2024-01-01"
const token = process.env.SANITY_API_TOKEN

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
  process.exit(1)
}
if (!token) {
  console.error("Missing SANITY_API_TOKEN in .env.local (needs write access)")
  process.exit(1)
}

// --- Sanity client ---

const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })

// --- Output path ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const LOG_PATH = resolve(OUT_DIR, "markdown-cleanup-log.json")

// --- Interfaces ---

interface CleanupEntry {
  _id: string
  docName: string
  field: string
  original: string
  cleaned: string
  changed: boolean
}

interface ItineraryDay {
  _key: string
  title?: string
  description?: string
  activities?: Array<{ _key: string; time?: string; activity?: string }>
}

interface CabinType {
  _key: string
  name?: string
  description?: string
}

interface CruiseTranslationDoc {
  _id: string
  cruiseName: string
  description?: string
  highlights?: string[]
  itinerary?: ItineraryDay[]
  cabinTypes?: CabinType[]
}

interface TourItineraryDay {
  _key: string
  dayNumber?: number
  title?: string
  description?: string
  meals?: string
  accommodation?: string
}

interface TourTranslationDoc {
  _id: string
  tourName: string
  description?: string
  highlights?: string[]
  includes?: string[]
  excludes?: string[]
  itinerary?: TourItineraryDay[]
}

// --- Core markdown stripping function ---

export function stripMarkdown(text: string): string {
  if (!text) return text
  // Images first (must precede link regex): ![alt](url) → remove entirely
  let cleaned = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, "")
  // Links: [anchor text](url) → anchor text
  cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
  // Empty-URL links: [text]() → text
  cleaned = cleaned.replace(/\[([^\]]*)\]\(\s*\)/g, "$1")
  // Empty-anchor links: [](url) → remove
  cleaned = cleaned.replace(/\[\]\([^)]*\)/g, "")
  // Bold: **text** → text
  cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, "$1")
  // Italic: *text* → text (exclude newlines to avoid matching across list items)
  cleaned = cleaned.replace(/\*([^*\n]+)\*/g, "$1")
  // Italic: _text_ → text
  cleaned = cleaned.replace(/_([^_]+)_/g, "$1")
  // Headers: ## text → text
  cleaned = cleaned.replace(/^#{1,6}\s+/gm, "")
  // Table rows: lines that start and end with | → remove entire line
  cleaned = cleaned.replace(/^\|.*\|.*$/gm, "")
  // List prefixes: - item or * item → item
  cleaned = cleaned.replace(/^\s*[-*]\s+/gm, "")
  // HTML <br> tags → space (preserve word separation)
  cleaned = cleaned.replace(/<br\s*\/?>/gi, " ")
  // Fenced code blocks (consume surrounding newlines to avoid leaving blank lines)
  cleaned = cleaned.replace(/\n?```[\s\S]*?```\n?/g, "\n")
  // Inline code: `code` → code
  cleaned = cleaned.replace(/`([^`]+)`/g, "$1")
  // Blockquotes: > text → text
  cleaned = cleaned.replace(/^\s*>\s+/gm, "")
  // Collapse 3+ blank lines to 2
  cleaned = cleaned.replace(/\n{3,}/g, "\n\n")
  return cleaned.trim()
}

// --- GROQ queries ---

const CRUISE_QUERY = `*[_type == "cruiseTranslation" && language == "en" && !(_id in path("drafts.**"))] {
  _id,
  "cruiseName": cruise->internalName,
  description,
  highlights,
  itinerary[] {
    _key,
    title,
    description,
    activities[] { _key, time, activity }
  },
  cabinTypes[] {
    _key,
    name,
    description
  }
}`

const TOUR_QUERY = `*[_type == "tourTranslation" && language == "en" && !(_id in path("drafts.**"))] {
  _id,
  "tourName": tour->internalName,
  description,
  highlights,
  includes,
  excludes,
  itinerary[] {
    _key,
    dayNumber,
    title,
    description,
    meals,
    accommodation
  }
}`

// --- Processing functions ---

// biome-ignore lint/suspicious/noExplicitAny: dynamic patch object
function processCruiseDoc(doc: CruiseTranslationDoc, transaction: any, log: CleanupEntry[]): boolean {
  const patches: Record<string, unknown> = {}

  // 1. Top-level description
  if (doc.description) {
    const cleaned = stripMarkdown(doc.description)
    const changed = cleaned !== doc.description
    log.push({ _id: doc._id, docName: doc.cruiseName, field: "description", original: doc.description, cleaned, changed })
    if (changed) patches.description = cleaned
  }

  // 2. highlights[] (string array)
  if (doc.highlights && doc.highlights.length > 0) {
    const cleanedHighlights = doc.highlights.map((h) => stripMarkdown(h))
    const anyChanged = cleanedHighlights.some((c, i) => c !== doc.highlights![i])
    for (let i = 0; i < doc.highlights.length; i++) {
      log.push({
        _id: doc._id,
        docName: doc.cruiseName,
        field: `highlights[${i}]`,
        original: doc.highlights[i],
        cleaned: cleanedHighlights[i],
        changed: cleanedHighlights[i] !== doc.highlights[i],
      })
    }
    if (anyChanged) patches.highlights = cleanedHighlights
  }

  // 3. itinerary[].description (rebuild full array)
  if (doc.itinerary && doc.itinerary.length > 0) {
    const cleanedItinerary = doc.itinerary.map((day) => ({
      ...day,
      description: day.description ? stripMarkdown(day.description) : day.description,
    }))
    const anyChanged = cleanedItinerary.some(
      (day, i) => day.description !== doc.itinerary![i].description,
    )
    for (let i = 0; i < doc.itinerary.length; i++) {
      const orig = doc.itinerary[i].description
      const cleaned = cleanedItinerary[i].description
      if (orig !== undefined) {
        log.push({
          _id: doc._id,
          docName: doc.cruiseName,
          field: `itinerary[${i}].description`,
          original: orig ?? "",
          cleaned: cleaned ?? "",
          changed: cleaned !== orig,
        })
      }
    }
    if (anyChanged) patches.itinerary = cleanedItinerary
  }

  // 4. cabinTypes[].description (rebuild full array)
  if (doc.cabinTypes && doc.cabinTypes.length > 0) {
    const cleanedCabinTypes = doc.cabinTypes.map((cabin) => ({
      ...cabin,
      description: cabin.description ? stripMarkdown(cabin.description) : cabin.description,
    }))
    const anyChanged = cleanedCabinTypes.some(
      (cabin, i) => cabin.description !== doc.cabinTypes![i].description,
    )
    for (let i = 0; i < doc.cabinTypes.length; i++) {
      const orig = doc.cabinTypes[i].description
      const cleaned = cleanedCabinTypes[i].description
      if (orig !== undefined) {
        log.push({
          _id: doc._id,
          docName: doc.cruiseName,
          field: `cabinTypes[${i}].description`,
          original: orig ?? "",
          cleaned: cleaned ?? "",
          changed: cleaned !== orig,
        })
      }
    }
    if (anyChanged) patches.cabinTypes = cleanedCabinTypes
  }

  if (Object.keys(patches).length > 0) {
    transaction.patch(doc._id, (patch: { set: (p: Record<string, unknown>) => unknown }) => patch.set(patches))
    return true
  }
  return false
}

// biome-ignore lint/suspicious/noExplicitAny: dynamic patch object
function processTourDoc(doc: TourTranslationDoc, transaction: any, log: CleanupEntry[]): boolean {
  const patches: Record<string, unknown> = {}

  // 1. Top-level description
  if (doc.description) {
    const cleaned = stripMarkdown(doc.description)
    const changed = cleaned !== doc.description
    log.push({ _id: doc._id, docName: doc.tourName, field: "description", original: doc.description, cleaned, changed })
    if (changed) patches.description = cleaned
  }

  // 2. highlights[] (string array)
  if (doc.highlights && doc.highlights.length > 0) {
    const cleanedHighlights = doc.highlights.map((h) => stripMarkdown(h))
    const anyChanged = cleanedHighlights.some((c, i) => c !== doc.highlights![i])
    for (let i = 0; i < doc.highlights.length; i++) {
      log.push({
        _id: doc._id,
        docName: doc.tourName,
        field: `highlights[${i}]`,
        original: doc.highlights[i],
        cleaned: cleanedHighlights[i],
        changed: cleanedHighlights[i] !== doc.highlights[i],
      })
    }
    if (anyChanged) patches.highlights = cleanedHighlights
  }

  // 3. includes[] (string array)
  if (doc.includes && doc.includes.length > 0) {
    const cleanedIncludes = doc.includes.map((item) => stripMarkdown(item))
    const anyChanged = cleanedIncludes.some((c, i) => c !== doc.includes![i])
    for (let i = 0; i < doc.includes.length; i++) {
      log.push({
        _id: doc._id,
        docName: doc.tourName,
        field: `includes[${i}]`,
        original: doc.includes[i],
        cleaned: cleanedIncludes[i],
        changed: cleanedIncludes[i] !== doc.includes[i],
      })
    }
    if (anyChanged) patches.includes = cleanedIncludes
  }

  // 4. excludes[] (string array)
  if (doc.excludes && doc.excludes.length > 0) {
    const cleanedExcludes = doc.excludes.map((item) => stripMarkdown(item))
    const anyChanged = cleanedExcludes.some((c, i) => c !== doc.excludes![i])
    for (let i = 0; i < doc.excludes.length; i++) {
      log.push({
        _id: doc._id,
        docName: doc.tourName,
        field: `excludes[${i}]`,
        original: doc.excludes[i],
        cleaned: cleanedExcludes[i],
        changed: cleanedExcludes[i] !== doc.excludes[i],
      })
    }
    if (anyChanged) patches.excludes = cleanedExcludes
  }

  // 5. itinerary[].description (rebuild full array with ALL fields preserved)
  if (doc.itinerary && doc.itinerary.length > 0) {
    const cleanedItinerary = doc.itinerary.map((day) => ({
      ...day,
      description: day.description ? stripMarkdown(day.description) : day.description,
    }))
    const anyChanged = cleanedItinerary.some(
      (day, i) => day.description !== doc.itinerary![i].description,
    )
    for (let i = 0; i < doc.itinerary.length; i++) {
      const orig = doc.itinerary[i].description
      const cleaned = cleanedItinerary[i].description
      if (orig !== undefined) {
        log.push({
          _id: doc._id,
          docName: doc.tourName,
          field: `itinerary[${i}].description`,
          original: orig ?? "",
          cleaned: cleaned ?? "",
          changed: cleaned !== orig,
        })
      }
    }
    if (anyChanged) patches.itinerary = cleanedItinerary
  }

  if (Object.keys(patches).length > 0) {
    transaction.patch(doc._id, (patch: { set: (p: Record<string, unknown>) => unknown }) => patch.set(patches))
    return true
  }
  return false
}

// --- Main ---

async function main() {
  const mode = dryRun ? "[DRY RUN]" : "[LIVE]"
  console.log(`${mode} Fetching cruise and tour translations...`)

  const [cruiseDocs, tourDocs]: [CruiseTranslationDoc[], TourTranslationDoc[]] = await Promise.all([
    client.fetch(CRUISE_QUERY),
    client.fetch(TOUR_QUERY),
  ])

  console.log(`Fetched ${cruiseDocs.length} English cruise translations`)
  console.log(`Fetched ${tourDocs.length} English tour translations`)

  const transaction = client.transaction()
  const log: CleanupEntry[] = []
  let cruisePatchCount = 0
  let tourPatchCount = 0

  // --- Process cruise translations ---
  console.log("\n--- Processing cruise translations ---")
  for (const doc of cruiseDocs) {
    if (processCruiseDoc(doc, transaction, log)) {
      cruisePatchCount++
    }
  }

  // --- Process tour translations ---
  console.log("--- Processing tour translations ---")
  for (const doc of tourDocs) {
    if (processTourDoc(doc, transaction, log)) {
      tourPatchCount++
    }
  }

  const totalPatchCount = cruisePatchCount + tourPatchCount

  // Write log regardless of dry-run mode
  mkdirSync(OUT_DIR, { recursive: true })
  writeFileSync(LOG_PATH, JSON.stringify(log, null, 2))
  console.log(`\nLog written to ${LOG_PATH}`)
  console.log(`Changed entries: ${log.filter((e) => e.changed).length} / ${log.length} total`)
  console.log(`Documents to patch: ${cruisePatchCount} cruise + ${tourPatchCount} tour = ${totalPatchCount} total`)

  if (totalPatchCount === 0) {
    console.log("\nNo documents need patching.")
    return
  }

  if (dryRun) {
    console.log(`\n[DRY RUN] Would patch ${cruisePatchCount} cruise + ${tourPatchCount} tour documents. Pass --confirm to apply.`)
  } else {
    console.log("\nCommitting transaction...")
    const result = await transaction.commit()
    console.log(`Patched ${totalPatchCount} documents. Transaction: ${result.transactionId}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
