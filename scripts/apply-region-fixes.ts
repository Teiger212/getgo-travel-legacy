/**
 * Step 5: Apply approved region fixes to Sanity CMS
 * Only processes entries with status === "approved" in migrations.json.
 *
 * Reads:  plans/tour-region-audit/migrations.json
 * Writes: Sanity CMS (patches tour documents)
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import { createClient } from "next-sanity"
import { readFileSync } from "fs"
import { resolve } from "path"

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

const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })

interface MigrationEntry {
  _id: string
  name: string
  currentRegion: string | null
  newRegion: string | null
  confidence: string
  status: string
}

async function main() {
  const migrationsPath = resolve(__dirname, "../plans/tour-region-audit/migrations.json")
  const migrations: MigrationEntry[] = JSON.parse(readFileSync(migrationsPath, "utf-8"))

  const approved = migrations.filter((m) => m.status === "approved")

  if (approved.length === 0) {
    console.log("No approved migrations found. Edit migrations.json and set status to \"approved\" for entries you want to apply.")
    console.log(`Total entries: ${migrations.length}`)
    const byStatus: Record<string, number> = {}
    for (const m of migrations) byStatus[m.status] = (byStatus[m.status] || 0) + 1
    console.log("By status:", byStatus)
    return
  }

  console.log(`Applying ${approved.length} approved region fixes...\n`)

  const transaction = client.transaction()

  for (const entry of approved) {
    if (entry.newRegion === null) {
      console.log(`  ${entry.name}: unset region (was "${entry.currentRegion}")`)
      transaction.patch(entry._id, (patch) => patch.unset(["region"]))
    } else {
      console.log(`  ${entry.name}: "${entry.currentRegion}" → "${entry.newRegion}"`)
      transaction.patch(entry._id, (patch) => patch.set({ region: entry.newRegion }))
    }
  }

  console.log("\nCommitting transaction...")
  const result = await transaction.commit()
  console.log(`Done. ${approved.length} tours updated.`)
  console.log(`Transaction ID: ${result.transactionId}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
