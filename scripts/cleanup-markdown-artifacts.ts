/**
 * Cleanup Markdown Artifacts from CruiseTranslation Documents
 *
 * Strips markdown syntax (**bold**, [links](url), ## headers, - lists) from
 * plain text fields in English cruiseTranslation documents.
 *
 * Usage:
 *   pnpm exec tsx scripts/cleanup-markdown-artifacts.ts           # dry-run
 *   pnpm exec tsx scripts/cleanup-markdown-artifacts.ts --confirm # live write
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const apiVersion = "2024-01-01"
const token = process.env.SANITY_API_TOKEN
const dryRun = !process.argv.includes("--confirm")

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
  process.exit(1)
}
if (!token) {
  console.error("Missing SANITY_API_TOKEN in .env.local (needs write access)")
  process.exit(1)
}

const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })

// =====================================================================
// stripMarkdown — exported for unit tests
// =====================================================================

export function stripMarkdown(text: string): string {
  if (!text) return text
  // Code fences: remove whole-line fences and their surrounding newlines
  let cleaned = text.replace(/\n?```[\s\S]*?```\n?/g, "\n")
  // Inline code
  cleaned = cleaned.replace(/`([^`]+)`/g, "$1")
  // Links: [anchor text](url) → anchor text
  cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
  // Bold: **text** → text (before italic to avoid consuming **)
  cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, "$1")
  // List prefixes (before italic — * at line start is a list, not italic)
  cleaned = cleaned.replace(/^\s*[-*]\s+/gm, "")
  // Inline dash used as list separator mid-sentence: " - text" → " text"
  cleaned = cleaned.replace(/\s+-\s+/g, " ")
  // Italic: *text* → text (only after list prefixes stripped)
  cleaned = cleaned.replace(/\*([^*\n]+)\*/g, "$1")
  // Italic: _text_ → text
  cleaned = cleaned.replace(/_([^_]+)_/g, "$1")
  // Headers: ## text → text (multiline)
  cleaned = cleaned.replace(/^#{1,6}\s+/gm, "")
  // Blockquotes
  cleaned = cleaned.replace(/^\s*>\s+/gm, "")
  // Collapse extra blank lines introduced by stripping
  cleaned = cleaned.replace(/\n{3,}/g, "\n\n")
  return cleaned.trim()
}

// =====================================================================
// Types
// =====================================================================

interface ActivityItem {
  _key: string
  time?: string
  activity?: string
}

interface ItineraryDay {
  _key: string
  title?: string
  description?: string
  activities?: ActivityItem[]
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

export interface CleanupEntry {
  _id: string
  cruiseName: string
  field: string
  original: string
  cleaned: string
  changed: boolean
}

// =====================================================================
// GROQ Query
// =====================================================================

const QUERY = `*[_type == "cruiseTranslation" && language == "en" && !(_id in path("drafts.**"))] {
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

// =====================================================================
// Main
// =====================================================================

async function main() {
  const OUT_DIR = resolve(process.cwd(), "scripts/output")
  const LOG_PATH = resolve(OUT_DIR, "markdown-cleanup-log.json")
  mkdirSync(OUT_DIR, { recursive: true })

  console.log("=== Markdown Artifact Cleanup ===")
  console.log(`Dataset: ${dataset}`)
  console.log(`Mode: ${dryRun ? "DRY RUN (pass --confirm to apply)" : "LIVE WRITE"}`)
  console.log()

  const docs: CruiseTranslationDoc[] = await client.fetch(QUERY)
  console.log(`Fetched ${docs.length} English cruise translations`)

  const log: CleanupEntry[] = []
  const transaction = client.transaction()
  let patchCount = 0

  for (const doc of docs) {
    const patches: Record<string, unknown> = {}
    let docChanged = false

    // description (string)
    if (doc.description) {
      const cleaned = stripMarkdown(doc.description)
      const changed = cleaned !== doc.description
      log.push({
        _id: doc._id,
        cruiseName: doc.cruiseName,
        field: "description",
        original: doc.description,
        cleaned,
        changed,
      })
      if (changed) {
        patches.description = cleaned
        docChanged = true
      }
    }

    // highlights (string[])
    if (doc.highlights && doc.highlights.length > 0) {
      const cleanedHighlights = doc.highlights.map((h) => stripMarkdown(h))
      const anyChanged = cleanedHighlights.some((c, i) => c !== doc.highlights![i])
      doc.highlights.forEach((h, i) => {
        const cleaned = cleanedHighlights[i]
        const changed = cleaned !== h
        log.push({
          _id: doc._id,
          cruiseName: doc.cruiseName,
          field: `highlights[${i}]`,
          original: h,
          cleaned,
          changed,
        })
      })
      if (anyChanged) {
        patches.highlights = cleanedHighlights
        docChanged = true
      }
    }

    // itinerary[].description (rebuild full array)
    if (doc.itinerary && doc.itinerary.length > 0) {
      let itineraryChanged = false
      const cleanedItinerary = doc.itinerary.map((day) => {
        if (day.description) {
          const cleaned = stripMarkdown(day.description)
          const changed = cleaned !== day.description
          log.push({
            _id: doc._id,
            cruiseName: doc.cruiseName,
            field: `itinerary[${day._key}].description`,
            original: day.description,
            cleaned,
            changed,
          })
          if (changed) {
            itineraryChanged = true
            return { ...day, description: cleaned }
          }
        }
        return day
      })
      if (itineraryChanged) {
        patches.itinerary = cleanedItinerary
        docChanged = true
      }
    }

    // cabinTypes[].description (rebuild full array)
    if (doc.cabinTypes && doc.cabinTypes.length > 0) {
      let cabinChanged = false
      const cleanedCabinTypes = doc.cabinTypes.map((cabin) => {
        if (cabin.description) {
          const cleaned = stripMarkdown(cabin.description)
          const changed = cleaned !== cabin.description
          log.push({
            _id: doc._id,
            cruiseName: doc.cruiseName,
            field: `cabinTypes[${cabin._key}].description`,
            original: cabin.description,
            cleaned,
            changed,
          })
          if (changed) {
            cabinChanged = true
            return { ...cabin, description: cleaned }
          }
        }
        return cabin
      })
      if (cabinChanged) {
        patches.cabinTypes = cleanedCabinTypes
        docChanged = true
      }
    }

    if (docChanged) {
      transaction.patch(doc._id, (patch) => patch.set(patches))
      patchCount++
    }
  }

  // Write log regardless of mode
  writeFileSync(
    LOG_PATH,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        dataset,
        mode: dryRun ? "dry-run" : "live",
        totalDocs: docs.length,
        docsToUpdate: patchCount,
        entries: log,
      },
      null,
      2,
    ),
  )

  if (patchCount === 0) {
    console.log("No documents need patching. All fields are already clean.")
    console.log(`Log written to: ${LOG_PATH}`)
    return
  }

  if (dryRun) {
    console.log(`[DRY RUN] Would patch ${patchCount} documents. Pass --confirm to apply.`)
    console.log(`Log written to: ${LOG_PATH}`)
  } else {
    console.log(`Committing transaction for ${patchCount} documents...`)
    const result = await transaction.commit()
    console.log(`Patched ${patchCount} documents. Transaction: ${result.transactionId}`)
    console.log(`Log written to: ${LOG_PATH}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
