/**
 * Sanity Dataset Importer
 *
 * Imports NDJSON documents into a Sanity dataset via batched transactions.
 *
 * Usage:
 *   pnpm exec tsx scripts/import-to-sanity.ts                     # import to staging
 *   pnpm exec tsx scripts/import-to-sanity.ts --dataset staging    # explicit staging
 *   pnpm exec tsx scripts/import-to-sanity.ts --dataset production --confirm
 *   pnpm exec tsx scripts/import-to-sanity.ts --dry-run            # validate only
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- Config ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const apiToken = process.env.SANITY_API_TOKEN

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
  process.exit(1)
}

if (!apiToken) {
  console.error("Missing SANITY_API_TOKEN in .env.local")
  process.exit(1)
}

// --- CLI args ---

const args = process.argv.slice(2)
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "staging"
const dryRun = args.includes("--dry-run")
const confirmed = args.includes("--confirm")

if (dataset === "production" && !confirmed) {
  console.error(
    "WARNING: You specified --dataset production. This will write to your production dataset!\nPass --confirm to proceed. Example:\n  pnpm exec tsx scripts/import-to-sanity.ts --dataset production --confirm",
  )
  process.exit(1)
}

// --- Sanity client ---

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token: apiToken,
  useCdn: false,
})

// --- Types ---

interface ImportDoc {
  _id: string
  _type: string
  [key: string]: unknown
}

// --- Read and validate NDJSON ---

function readNdjson(filePath: string): ImportDoc[] {
  const content = readFileSync(filePath, "utf-8")
  const lines = content.split("\n").filter((line) => line.trim().length > 0)
  const docs: ImportDoc[] = []
  const errors: string[] = []

  for (let i = 0; i < lines.length; i++) {
    try {
      const doc = JSON.parse(lines[i])
      if (!doc._id) {
        errors.push(`Line ${i + 1}: missing _id`)
        continue
      }
      if (!doc._type) {
        errors.push(`Line ${i + 1}: missing _type (id: ${doc._id})`)
        continue
      }
      docs.push(doc as ImportDoc)
    } catch (err) {
      errors.push(`Line ${i + 1}: invalid JSON - ${err}`)
    }
  }

  if (errors.length > 0) {
    console.warn(`Validation warnings (${errors.length}):`)
    for (const err of errors.slice(0, 10)) {
      console.warn(`  ${err}`)
    }
    if (errors.length > 10) {
      console.warn(`  ... and ${errors.length - 10} more`)
    }
  }

  return docs
}

// --- Batch import ---

const BATCH_SIZE = 10
const DELAY_MS = 200

async function importDocs(docs: ImportDoc[]): Promise<{
  imported: number
  failed: number
  byType: Record<string, number>
}> {
  const totalBatches = Math.ceil(docs.length / BATCH_SIZE)
  let imported = 0
  let failed = 0
  const byType: Record<string, number> = {}

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE)
    const batchNum = Math.floor(i / BATCH_SIZE) + 1

    try {
      const tx = client.transaction()
      for (const doc of batch) {
        tx.createOrReplace(doc)
      }
      await tx.commit({ visibility: "deferred" })

      imported += batch.length
      for (const doc of batch) {
        byType[doc._type] = (byType[doc._type] || 0) + 1
      }

      // Log progress
      const typeCounts = batch.reduce(
        (acc, doc) => {
          acc[doc._type] = (acc[doc._type] || 0) + 1
          return acc
        },
        {} as Record<string, number>,
      )
      const typeStr = Object.entries(typeCounts)
        .map(([t, c]) => `${c} ${t}`)
        .join(", ")
      console.log(`  Batch ${batchNum}/${totalBatches}: imported ${batch.length} docs (${typeStr})`)
    } catch (err) {
      failed += batch.length
      console.error(`  Batch ${batchNum}/${totalBatches}: FAILED - ${err}`)
      // Log individual doc IDs in the failed batch
      for (const doc of batch) {
        console.error(`    - ${doc._id} (${doc._type})`)
      }
    }

    // Rate limiting delay between batches
    if (i + BATCH_SIZE < docs.length) {
      await new Promise((r) => setTimeout(r, DELAY_MS))
    }
  }

  return { imported, failed, byType }
}

// --- Main ---

async function main() {
  const inputPath = resolve(process.cwd(), "scripts/output/sanity-import.ndjson")

  console.log(`=== Sanity Dataset Importer ===`)
  console.log(`Dataset: ${dataset}`)
  console.log(`Mode: ${dryRun ? "DRY RUN (validate only)" : "LIVE IMPORT"}`)
  console.log(`Input: ${inputPath}\n`)

  // Read and validate
  const docs = readNdjson(inputPath)
  console.log(`Parsed ${docs.length} valid documents\n`)

  // Report by type
  const typeCounts: Record<string, number> = {}
  for (const doc of docs) {
    typeCounts[doc._type] = (typeCounts[doc._type] || 0) + 1
  }
  console.log("Document types:")
  for (const [type, count] of Object.entries(typeCounts).sort()) {
    console.log(`  ${type}: ${count}`)
  }

  if (dryRun) {
    console.log("\n--- DRY RUN: No documents written ---")
    console.log(`Would import ${docs.length} documents to dataset "${dataset}"`)

    // Check for duplicate IDs
    const ids = docs.map((d) => d._id)
    const uniqueIds = new Set(ids)
    if (uniqueIds.size < ids.length) {
      console.warn(`\nWARNING: ${ids.length - uniqueIds.size} duplicate _id values found`)
      const dupes = ids.filter((id, i) => ids.indexOf(id) !== i)
      for (const dupe of [...new Set(dupes)].slice(0, 5)) {
        console.warn(`  Duplicate: ${dupe}`)
      }
    }

    // Check for orphan translations
    const parentIds = new Set(
      docs.filter((d) => d._type === "tour" || d._type === "cruise").map((d) => d._id),
    )
    const orphans = docs.filter((d) => {
      if (d._type === "tourTranslation") {
        const ref = (d.tour as { _ref: string })?._ref
        return ref && !parentIds.has(ref)
      }
      if (d._type === "cruiseTranslation") {
        const ref = (d.cruise as { _ref: string })?._ref
        return ref && !parentIds.has(ref)
      }
      return false
    })
    if (orphans.length > 0) {
      console.warn(`\nWARNING: ${orphans.length} orphan translations (parent not in import)`)
      for (const orphan of orphans.slice(0, 5)) {
        console.warn(`  ${orphan._id}`)
      }
    }

    console.log("\nValidation complete.")
    return
  }

  // Live import
  console.log(`\nImporting ${docs.length} documents to "${dataset}"...`)
  const startTime = Date.now()
  const result = await importDocs(docs)
  const duration = ((Date.now() - startTime) / 1000).toFixed(1)

  console.log(`\n=== Import Complete ===`)
  console.log(`Duration: ${duration}s`)
  console.log(`Imported: ${result.imported}`)
  console.log(`Failed: ${result.failed}`)
  console.log(`By type:`)
  for (const [type, count] of Object.entries(result.byType).sort()) {
    console.log(`  ${type}: ${count}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
