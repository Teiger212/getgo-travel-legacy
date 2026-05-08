/**
 * One-shot CMS-side spelling normalizer.
 * Finds and patches "Halong" → "Ha Long" in cruise/tourTranslation
 * description and name fields. Read-only when --dry-run, write otherwise.
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- node scripts/normalize-cms-spelling.mjs --dry-run
 *   pnpm exec dotenvx run -f .env.development -- node scripts/normalize-cms-spelling.mjs --confirm
 */
import { createClient } from "next-sanity"

const dryRun = !process.argv.includes("--confirm")
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
const token = process.env.SANITY_API_TOKEN

if (!projectId) throw new Error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID")
if (!token && !dryRun) throw new Error("Missing SANITY_API_TOKEN for --confirm")
if (dataset === "production") throw new Error("Refusing to run on production dataset")

const client = createClient({ projectId, dataset, apiVersion: "2024-01-01", token, useCdn: false })

function normalize(s) {
  if (!s || typeof s !== "string") return s
  return s
    .replace(/(^|[^a-zA-Z])halong/g, "$1Ha Long")
    .replace(/(^|[^a-zA-Z])Halong/g, "$1Ha Long")
    .replace(/Ha long/g, "Ha Long")
}

const docs = await client.fetch(
  `*[(_type=="cruiseTranslation" || _type=="tourTranslation") && language=="en" && !(_id in path("drafts.**")) && (name match "Halong" || description match "Halong" || name match "halong" || description match "halong")]{_id, _type, name, description}`,
)

console.log(`Mode: ${dryRun ? "DRY-RUN" : "WRITE"} on dataset ${dataset}`)
console.log(`Candidates: ${docs.length}\n`)

let writes = 0
for (const d of docs) {
  const patches = {}
  if (d.name && normalize(d.name) !== d.name) patches.name = normalize(d.name)
  if (d.description && normalize(d.description) !== d.description)
    patches.description = normalize(d.description)
  if (Object.keys(patches).length === 0) continue
  console.log(`  ${d._id}`)
  for (const [k, v] of Object.entries(patches)) {
    console.log(`    ${k}: → ${String(v).slice(0, 100)}...`)
  }
  if (!dryRun) {
    await client.patch(d._id).set(patches).commit()
    writes += 1
  }
}

console.log(`\n${dryRun ? "Would write" : "Wrote"} ${dryRun ? docs.length : writes} doc(s)`)
if (dryRun) console.log("Re-run with --confirm to apply.")
