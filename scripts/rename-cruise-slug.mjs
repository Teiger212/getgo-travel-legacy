/**
 * Rename a cruise's slug. Used to resolve the duplicate
 * `halong-bay-luxury-cruise` (two distinct cruise products sharing the slug):
 * the indochina "Verdure Lotus Grandeur" version is renamed to
 * `halong-bay-luxury-cruise-verdure-lotus`; the vne generic 1-day version
 * keeps the canonical slug.
 *
 * Patches `slug.current` only — translation docs reference the parent by _id,
 * so they don't need updating. Internal references checked in advance: 0
 * cross-doc references found (only the cruiseTranslation pair).
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.development -- node scripts/rename-cruise-slug.mjs --dry-run
 *   pnpm exec dotenvx run -f .env.development -- node scripts/rename-cruise-slug.mjs --confirm
 */
import { createClient } from "next-sanity"

const args = process.argv.slice(2)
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

const RENAMES = [
  {
    docId: "imported-cruise-indochina-halong-bay-luxury-cruise",
    fromSlug: "halong-bay-luxury-cruise",
    toSlug: "halong-bay-luxury-cruise-verdure-lotus",
  },
]

console.log(`Mode: ${dryRun ? "DRY-RUN" : "WRITE"} on ${dataset}\n`)

for (const r of RENAMES) {
  const doc = await client.fetch(
    `*[_id==$id][0]{_id, slug, internalName}`,
    { id: r.docId },
  )
  if (!doc) {
    console.log(`  ✗ ${r.docId}: not found`)
    continue
  }
  if (doc.slug?.current !== r.fromSlug) {
    console.log(
      `  ✗ ${r.docId}: slug is "${doc.slug?.current}", expected "${r.fromSlug}". Skipping.`,
    )
    continue
  }

  // Make sure target slug is free (only the OTHER cruise should hold it)
  const conflict = await client.fetch(
    `*[_type=="cruise" && _id != $id && slug.current == $newSlug]{_id}`,
    { id: r.docId, newSlug: r.toSlug },
  )
  if (conflict.length > 0) {
    console.log(`  ✗ ${r.toSlug}: already used by ${conflict[0]._id}. Skipping.`)
    continue
  }

  console.log(`  ${r.docId} (${doc.internalName})`)
  console.log(`    slug: ${r.fromSlug} → ${r.toSlug}`)

  if (!dryRun) {
    await client
      .patch(r.docId)
      .set({ slug: { _type: "slug", current: r.toSlug } })
      .commit()
    console.log(`    ✓ committed`)
  }
}

if (dryRun) console.log("\nRe-run with --confirm to apply.")
