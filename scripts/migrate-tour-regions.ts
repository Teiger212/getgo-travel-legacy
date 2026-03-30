/**
 * Migration script: Merge tour `region` (string) + `destinations` (string[])
 * into a single `regions` (string[]) array field.
 *
 * Usage:
 *   pnpm exec tsx scripts/migrate-tour-regions.ts --dry-run   # preview changes
 *   pnpm exec tsx scripts/migrate-tour-regions.ts              # apply changes
 *
 * Requires SANITY_API_TOKEN with write access in .env.local
 */

import * as path from "node:path"
import { createClient } from "@sanity/client"
import * as dotenv from "dotenv"

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") })

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production"
const token = process.env.SANITY_API_TOKEN

if (!projectId || !token) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_TOKEN in .env.local")
  process.exit(1)
}

const dryRun = process.argv.includes("--dry-run")

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token,
  useCdn: false,
})

interface TourDoc {
  _id: string
  region?: string | null
  regions?: string[] | null
  destinations?: string[] | null
}

async function migrate() {
  console.log(`Mode: ${dryRun ? "DRY RUN" : "LIVE"}`)
  console.log(`Dataset: ${dataset}\n`)

  const tours = await client.fetch<TourDoc[]>(
    `*[_type == "tour"]{ _id, region, regions, destinations }`,
  )

  console.log(`Found ${tours.length} tour document(s)\n`)

  let migrated = 0
  let skipped = 0

  for (const doc of tours) {
    // If already has regions array and no legacy fields, skip
    const hasLegacyRegion = doc.region != null
    const hasLegacyDestinations =
      doc.destinations != null && Array.isArray(doc.destinations) && doc.destinations.length > 0
    const hasRegions = doc.regions != null && Array.isArray(doc.regions) && doc.regions.length > 0

    if (!hasLegacyRegion && !hasLegacyDestinations) {
      console.log(`  SKIP ${doc._id}: no legacy fields to migrate`)
      skipped++
      continue
    }

    // Build regions array from legacy region field
    const newRegions: string[] = hasRegions ? doc.regions! : hasLegacyRegion ? [doc.region!] : []

    console.log(
      `  ${dryRun ? "WOULD MIGRATE" : "MIGRATING"} ${doc._id}: ` +
        `region=${doc.region ?? "null"}, destinations=[${(doc.destinations ?? []).join(", ")}] ` +
        `-> regions=[${newRegions.join(", ")}]`,
    )

    if (!dryRun) {
      await client
        .patch(doc._id)
        .set({ regions: newRegions })
        .unset(["region", "destinations"])
        .commit()
    }

    migrated++
  }

  console.log(`\nDone. Migrated: ${migrated}, Skipped: ${skipped}`)
  if (dryRun) {
    console.log("(dry run -- no changes were made)")
  }
}

migrate().catch((err) => {
  console.error("Migration failed:", err)
  process.exit(1)
})
