/**
 * One-shot data cleanup: unset the `reviewerLocation` field on all externalReview docs.
 *
 * Context: the externalReview.reviewerLocation field was dropped from the schema
 * because future imports from Google Reviews and TripAdvisor are sparse on this
 * field (Google API doesn't provide it; TripAdvisor sometimes does). 1 of 8
 * existing imports has a non-null value ("Pembroke Pines, Broward County, Florida"
 * for teng2017). Dropping the field uniformly matches the parallel testimonial.location
 * decision and eliminates the unconditional-null-render bug in
 * src/components/home/testimonials-section.tsx.
 *
 * Idempotent: re-running is a no-op.
 *
 * Usage:
 *   pnpm exec tsx scripts/unset-external-review-location.ts           # dry-run
 *   pnpm exec tsx scripts/unset-external-review-location.ts --confirm # live write
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

interface ReviewDoc {
  _id: string
  reviewerName: string
  reviewerLocation?: string | null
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
  console.log(`\n${mode} Unsetting externalReview.reviewerLocation on "${dataset}"\n`)

  const docs = await client.fetch<ReviewDoc[]>(`
    *[_type == "externalReview" && !(_id in path("drafts.**")) && defined(reviewerLocation)] {
      _id,
      reviewerName,
      reviewerLocation
    }
  `)

  console.log(`Found ${docs.length} externalReview doc(s) with a reviewerLocation value.`)

  if (docs.length === 0) {
    console.log(`${mode} No patches needed. Exiting.`)
    return
  }

  console.log("  Sample:")
  for (const d of docs.slice(0, 5)) {
    console.log(`    - ${d.reviewerName}: reviewerLocation="${d.reviewerLocation}" → (unset)`)
  }

  if (dryRun) {
    console.log(
      `\n${mode} Would unset reviewerLocation on ${docs.length} doc(s). Pass --confirm to apply.`,
    )
    return
  }

  console.log(`\nCommitting transaction (${docs.length} unset ops)...`)
  const tx = client.transaction()
  for (const d of docs) {
    tx.patch(d._id, (patch) => patch.unset(["reviewerLocation"]))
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
