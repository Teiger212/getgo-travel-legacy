/**
 * One-shot data migration: rename cruise.bay → cruise.cruiseArea on the 112
 * cruise parent docs.
 *
 * Context: during the main shape refactor (see migrate-cruise-tour-shape.ts),
 * cruise.location was renamed to cruise.bay. But "Bay" is semantically wrong
 * for Mekong Delta cruises (it's a river delta, not a bay). This second pass
 * renames the field to the neutral `cruiseArea`, which honestly covers both
 * bays (Ha Long / Lan Ha / Bai Tu Long) and the Mekong Delta.
 *
 * The field VALUE stays the same — only the key name changes.
 *
 * Idempotent: skips cruises that have already been migrated (bay absent,
 * cruiseArea present).
 *
 * Dry-run default, --confirm for live writes.
 *
 * Usage:
 *   pnpm exec tsx scripts/rename-cruise-bay-to-cruisearea.ts
 *   pnpm exec tsx scripts/rename-cruise-bay-to-cruisearea.ts --confirm
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

interface CruiseDoc {
  _id: string
  internalName: string
  bay?: string | null
  cruiseArea?: string | null
}

const dryRun = !process.argv.includes("--confirm")
const isCli = import.meta.url === `file://${process.argv[1]}`

async function main() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
  const apiVersion = "2024-01-01"
  const token = process.env.SANITY_API_TOKEN

  if (!projectId) {
    console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
    process.exit(1)
  }
  if (!token) {
    console.error("Missing SANITY_API_TOKEN in .env.local")
    process.exit(1)
  }

  const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })
  const mode = dryRun ? "[DRY RUN]" : "[LIVE]"
  console.log(`\n${mode} Renaming cruise.bay → cruise.cruiseArea on "${dataset}"\n`)

  const cruises = await client.fetch<CruiseDoc[]>(`
    *[_type == "cruise" && !(_id in path("drafts.**"))] {
      _id,
      internalName,
      bay,
      cruiseArea
    }
  `)

  console.log(`Scanned ${cruises.length} cruise parent docs.`)

  interface Patch {
    docId: string
    name: string
    value: string
  }

  const patches: Patch[] = []
  let skippedAlreadyMigrated = 0
  let skippedNoBay = 0

  for (const cruise of cruises) {
    // Idempotency: cruiseArea already set + bay absent = migrated
    if (cruise.cruiseArea != null && cruise.bay == null) {
      skippedAlreadyMigrated++
      continue
    }

    if (cruise.bay == null) {
      skippedNoBay++
      continue
    }

    patches.push({
      docId: cruise._id,
      name: cruise.internalName,
      value: cruise.bay,
    })
  }

  console.log(`  Will patch: ${patches.length}`)
  console.log(`  Skipped (already migrated): ${skippedAlreadyMigrated}`)
  console.log(`  Skipped (no bay value): ${skippedNoBay}`)

  if (patches.length > 0) {
    console.log(`\n  Sample (first 3):`)
    for (const p of patches.slice(0, 3)) {
      console.log(`    - ${p.name}: bay="${p.value}" → cruiseArea="${p.value}"`)
    }
  }

  console.log()

  if (patches.length === 0) {
    console.log(`${mode} No patches needed. Exiting.`)
    return
  }

  if (dryRun) {
    console.log(`${mode} Would patch ${patches.length} docs. Pass --confirm to apply.`)
    return
  }

  console.log(`Committing transaction (${patches.length} patches)...`)
  const tx = client.transaction()
  for (const p of patches) {
    tx.patch(p.docId, (patch) =>
      patch.set({ cruiseArea: p.value }).unset(["bay"]),
    )
  }
  const result = await tx.commit()
  console.log(`✅ Committed. Transaction: ${result.transactionId}`)
}

if (isCli) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
