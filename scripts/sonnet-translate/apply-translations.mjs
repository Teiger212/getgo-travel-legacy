/**
 * Apply Sonnet-subagent-translated batches to Sanity.
 *
 * Reads all batch-NNN-vi.json files in a directory. Each doc has the export's
 * keyed-record `fields` shape (e.g. `cabinTypes[].name`: [{_key, value}, ...])
 * which we convert to Sanity patch path syntax (e.g. `cabinTypes[_key=="x"].name`).
 *
 * Append-only on existing vi docs (setIfMissing); creates new docs as needed.
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- node scripts/sonnet-translate/apply-translations.mjs <dir> --dry-run
 *   pnpm exec dotenvx run -f .env.development -- node scripts/sonnet-translate/apply-translations.mjs <dir> --confirm
 */
import { readFileSync, readdirSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

const args = process.argv.slice(2)
const dir = args[0]
if (!dir) {
  console.error("Usage: apply-translations.mjs <dir> [--confirm]")
  process.exit(1)
}
const dryRun = !args.includes("--confirm")

const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
if (dataset === "production") throw new Error("Refusing to run on production")

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset,
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
})

// Convert export-shape fields {pathKey: value} to a Sanity set patch.
function fieldsToSetPatch(fields) {
  const set = {}
  for (const [key, value] of Object.entries(fields)) {
    if (value === null || value === undefined) continue

    // No `[]` placeholder = top-level field. Drop trailing `[]` for plain arrays.
    if (!key.includes("[]")) {
      set[key] = value
      continue
    }

    // `prefix[].suffix` or `prefix[]` patterns. The value is array of {_key, value}.
    if (!Array.isArray(value)) continue

    if (key.endsWith("[]") && !key.includes("[].")) {
      // e.g. "highlights[]" — value is plain string array. Drop `[]`.
      set[key.slice(0, -2)] = value
      continue
    }

    // Keyed record. Walk each {_key, value} entry.
    for (const entry of value) {
      if (!entry || !entry._key) continue
      // First `[]` becomes [_key=="X"]; remainder may be ".sub" or ".sub[]"
      const firstIdx = key.indexOf("[]")
      const before = key.slice(0, firstIdx)
      const after = key.slice(firstIdx + 2)
      const path = `${before}[_key=="${entry._key}"]${after.replace(/\[\]$/, "")}`
      // If the key ended with `[]`, value is an array of strings.
      // Otherwise value is the leaf string/value.
      set[path] = entry.value
    }
  }
  return set
}

const files = readdirSync(dir).filter((f) => f.match(/^batch-\d+-vi\.json$/)).sort()
console.log(`Mode: ${dryRun ? "DRY-RUN" : "WRITE"} on ${dataset}`)
console.log(`Files: ${files.length}\n`)

let totalDocs = 0
let totalCreated = 0
let totalUpdated = 0
let totalFields = 0
let errors = 0

for (const file of files) {
  const batch = JSON.parse(readFileSync(resolve(dir, file), "utf-8"))
  const parentRefField = batch.docType === "cruise" ? "cruise" : "tour"

  for (const doc of batch.docs ?? []) {
    if (!doc._id || !doc.fields) continue
    totalDocs += 1
    const setPatch = fieldsToSetPatch(doc.fields)
    const fieldCount = Object.keys(setPatch).length
    totalFields += fieldCount

    try {
      const existing = await client.fetch(`*[_id==$id][0]{_id}`, { id: doc._id })

      if (!existing) {
        const newDoc = {
          _id: doc._id,
          _type: batch.translationType,
          language: "vi",
          [parentRefField]: { _type: "reference", _ref: doc.parentId },
          ...setPatch,
        }
        console.log(`  + create ${doc._id} (${fieldCount} fields)`)
        if (!dryRun) await client.createOrReplace(newDoc)
        totalCreated += 1
      } else {
        console.log(`  ~ update ${doc._id} (${fieldCount} fields)`)
        if (!dryRun) await client.patch(doc._id).setIfMissing(setPatch).commit()
        totalUpdated += 1
      }
    } catch (e) {
      errors += 1
      console.log(`  ✗ ${doc._id}: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
}

console.log(`\nDocs: ${totalDocs}  Created: ${totalCreated}  Updated: ${totalUpdated}  Errors: ${errors}`)
console.log(`Total fields: ${totalFields}`)
if (dryRun) console.log("\nRe-run with --confirm to apply.")
