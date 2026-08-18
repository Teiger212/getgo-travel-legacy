/**
 * Replaces the stale "on Lantern Route" brand mention in siteSettings USP copy
 * with the brand-neutral "on this site" (matches the USP title wording).
 * Runs against both datasets.
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.local -- tsx scripts/fix-usp-lantern-route.ts           # dry-run
 *   pnpm exec dotenvx run -f .env.local -- tsx scripts/fix-usp-lantern-route.ts --confirm # live write
 */
import { createClient } from "next-sanity"

const confirm = process.argv.includes("--confirm")
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const token = process.env.SANITY_API_TOKEN

if (!projectId || !token) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_TOKEN")
  process.exit(1)
}

async function run(dataset: string) {
  const client = createClient({
    projectId,
    dataset,
    apiVersion: "2024-01-01",
    useCdn: false,
    token,
  })
  const docs = await client.fetch<
    Array<{ _id: string; usps?: Array<{ _key: string; description?: string }> }>
  >(
    `*[_type == "siteSettings" && count(usps[description match "*Lantern Route*"]) > 0]{ _id, usps }`,
  )

  for (const doc of docs) {
    for (const usp of doc.usps ?? []) {
      if (!usp.description?.includes("Lantern Route")) continue
      const next = usp.description
        .replace(/on Lantern Route/g, "on this site")
        .replace(/trên Lantern Route/g, "trên trang này")
        .replace(/Lantern Route/g, "GetGo Travel")
      console.log(`[${dataset}] ${doc._id} / ${usp._key}:`)
      console.log(`  - ${usp.description.slice(0, 80)}…`)
      console.log(`  + ${next.slice(0, 80)}…`)
      if (confirm) {
        await client
          .patch(doc._id)
          .set({ [`usps[_key=="${usp._key}"].description`]: next })
          .commit()
        console.log("  committed")
      }
    }
  }
  if (docs.length === 0) console.log(`[${dataset}] nothing to fix`)
}

async function main() {
  for (const dataset of ["production", "staging"]) {
    await run(dataset)
  }
  if (!confirm) console.log("\nDry-run. Re-run with --confirm to write.")
}

main()
