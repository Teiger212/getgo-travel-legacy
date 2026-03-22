/**
 * Step 1: Extract all tours from Sanity CMS
 * Outputs: plans/tour-region-audit/input.json
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import { createClient } from "next-sanity"
import { writeFileSync, mkdirSync } from "fs"
import { resolve } from "path"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const apiVersion = "2024-01-01"

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
  process.exit(1)
}

const client = createClient({ projectId, dataset, apiVersion, useCdn: true })

const QUERY = `*[_type == "tour"] {
  _id,
  name,
  "slug": slug.current,
  region,
  destinations,
  countries
} | order(name asc)`

async function main() {
  console.log("Fetching tours from Sanity...")
  const tours = await client.fetch(QUERY)
  console.log(`Found ${tours.length} tours`)

  const outDir = resolve(__dirname, "../plans/tour-region-audit")
  mkdirSync(outDir, { recursive: true })

  const outPath = resolve(outDir, "input.json")
  writeFileSync(outPath, JSON.stringify(tours, null, 2))
  console.log(`Written to ${outPath}`)

  // Print summary
  const regionCounts: Record<string, number> = {}
  for (const tour of tours) {
    const r = tour.region || "(none)"
    regionCounts[r] = (regionCounts[r] || 0) + 1
  }
  console.log("\nRegion distribution:")
  for (const [region, count] of Object.entries(regionCounts).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${region}: ${count}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
