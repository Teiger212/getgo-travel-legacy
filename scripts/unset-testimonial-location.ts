/**
 * One-shot data cleanup: unset the `location` field on all testimonial docs.
 *
 * Context: the testimonial.location field was dropped from the schema because
 * future data (imports from Google Reviews / TripAdvisor) doesn't include
 * reviewer location. The 3 existing stub testimonials on staging have the
 * field populated; this script unsets it so the data matches the new schema.
 *
 * Idempotent: re-running is a no-op.
 *
 * Usage:
 *   pnpm exec tsx scripts/unset-testimonial-location.ts           # dry-run
 *   pnpm exec tsx scripts/unset-testimonial-location.ts --confirm # live write
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

interface TestimonialDoc {
  _id: string
  internalName: string
  location?: string | null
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
  console.log(`\n${mode} Unsetting testimonial.location on "${dataset}"\n`)

  const docs = await client.fetch<TestimonialDoc[]>(`
    *[_type == "testimonial" && !(_id in path("drafts.**")) && defined(location)] {
      _id,
      internalName,
      location
    }
  `)

  console.log(`Found ${docs.length} testimonial doc(s) with a location value.`)

  if (docs.length === 0) {
    console.log(`${mode} No patches needed. Exiting.`)
    return
  }

  console.log("  Sample:")
  for (const d of docs.slice(0, 3)) {
    console.log(`    - ${d.internalName}: location="${d.location}" → (unset)`)
  }

  if (dryRun) {
    console.log(`\n${mode} Would unset location on ${docs.length} doc(s). Pass --confirm to apply.`)
    return
  }

  console.log(`\nCommitting transaction (${docs.length} unset ops)...`)
  const tx = client.transaction()
  for (const d of docs) {
    tx.patch(d._id, (patch) => patch.unset(["location"]))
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
