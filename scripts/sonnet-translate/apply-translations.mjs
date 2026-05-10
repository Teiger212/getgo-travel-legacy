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

// Reconstruct an array of keyed objects (e.g. itinerary, cabinTypes) by
// merging the export's per-leaf-field shape into full records. Each input is
// a record like {"prefix[].leafA": [{_key, value}, ...], "prefix[].leafB": ...}
// or with nested keyed children {"prefix[].nested[].leaf": [{_key, value: [{_key, value}, ...]}, ...]}.
function buildKeyedArray(prefix, fields) {
  const byKey = new Map()
  for (const [fullKey, value] of Object.entries(fields)) {
    if (!fullKey.startsWith(`${prefix}[].`) || value === null || !Array.isArray(value)) continue
    const rest = fullKey.slice(prefix.length + 3) // strip "prefix[]."
    for (const entry of value) {
      if (!entry || !entry._key) continue
      const key = entry._key
      if (!byKey.has(key)) byKey.set(key, { _key: key })
      const obj = byKey.get(key)
      if (rest.includes("[].")) {
        // Nested keyed array, e.g. "activities[].time" / "activities[].activity"
        const childPrefix = rest.split("[].")[0] // "activities"
        const childLeaf = rest.split("[].")[1] // "time" or "activity"
        if (!obj[childPrefix]) obj[childPrefix] = new Map()
        for (const childEntry of entry.value ?? []) {
          if (!childEntry || !childEntry._key) continue
          if (!obj[childPrefix].has(childEntry._key))
            obj[childPrefix].set(childEntry._key, { _key: childEntry._key, _type: childPrefix.replace(/s$/, "") })
          obj[childPrefix].get(childEntry._key)[childLeaf] = childEntry.value
        }
      } else if (rest.endsWith("[]")) {
        // Array of strings, e.g. "items[]"
        const leaf = rest.slice(0, -2)
        obj[leaf] = entry.value
      } else {
        // Plain leaf
        obj[rest] = entry.value
      }
    }
  }
  // Convert nested Maps to arrays
  for (const obj of byKey.values()) {
    for (const [k, v] of Object.entries(obj)) {
      if (v instanceof Map) obj[k] = Array.from(v.values())
    }
  }
  return Array.from(byKey.values())
}

// Convert export-shape fields {pathKey: value} to a Sanity set patch.
function fieldsToSetPatch(fields, docType) {
  const set = {}
  // Identify all keyed-array prefixes (e.g. "itinerary", "cabinTypes", "amenities", "cabinTypes[].amenities" no — single level).
  const keyedPrefixes = new Set()
  for (const k of Object.keys(fields)) {
    const m = k.match(/^([a-zA-Z0-9_]+)\[\]\./)
    if (m) keyedPrefixes.add(m[1])
  }
  // Pre-build keyed arrays for prefixes that have multiple sub-fields. For
  // these, set the entire array at once instead of writing per-leaf paths
  // (which fail when the parent record doesn't exist on the target doc).
  for (const prefix of keyedPrefixes) {
    const subFields = Object.keys(fields).filter((k) => k.startsWith(`${prefix}[].`))
    if (subFields.length === 0) continue
    const arr = buildKeyedArray(prefix, fields)
    // Add _type for known keyed types so Sanity validates them properly
    const itemType = prefix === "itinerary" ? "day" : prefix === "cabinTypes" ? "cabin" : prefix === "amenities" ? "amenityCategory" : null
    if (itemType) {
      for (const item of arr) item._type = itemType
    }
    if (arr.length > 0) set[prefix] = arr
  }

  for (const [key, value] of Object.entries(fields)) {
    if (value === null || value === undefined) continue

    // Skip fields already handled by the keyed-array reconstruction above.
    if (key.includes("[].")) {
      const prefix = key.split("[].")[0]
      if (keyedPrefixes.has(prefix)) continue
    }

    // No `[]` placeholder = top-level scalar/PT field.
    if (!key.includes("[]")) {
      set[key] = value
      continue
    }

    if (!Array.isArray(value)) continue

    // Plain string array, e.g. "highlights[]".
    if (key.endsWith("[]") && !key.includes("[].")) {
      set[key.slice(0, -2)] = value
      continue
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
    const setPatch = fieldsToSetPatch(doc.fields, batch.docType)
    const fieldCount = Object.keys(setPatch).length
    totalFields += fieldCount

    try {
      const existing = await client.fetch(`*[_id==$id][0]{_id}`, { id: doc._id })
      const willCreate = !existing

      // For new docs: create the shell first (top-level scalars only — path keys
      // like "seo.metaTitle" are valid only inside patch.set, not as raw field keys).
      // For existing docs: skip the shell create.
      if (willCreate) {
        if (!dryRun) {
          await client.createIfNotExists({
            _id: doc._id,
            _type: batch.translationType,
            language: "vi",
            [parentRefField]: { _type: "reference", _ref: doc.parentId },
          })
        }
        console.log(`  + create ${doc._id} (${fieldCount} fields)`)
        totalCreated += 1
      } else {
        console.log(`  ~ update ${doc._id} (${fieldCount} fields)`)
        totalUpdated += 1
      }

      // Use set (not setIfMissing) to overwrite existing fields with the
      // freshly-translated values. This pass is a refresh; we want activities[]
      // and other newly-extracted structured fields to land on every doc.
      if (!dryRun) {
        await client.patch(doc._id).set(setPatch).commit()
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
