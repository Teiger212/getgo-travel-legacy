/**
 * Strips " | GetGo Travel" suffix from tourTranslation seo.metaTitle in Sanity production.
 * Only EN translations are affected (286 docs). Safe to re-run — idempotent.
 * Run: pnpm exec dotenvx run -- tsx scripts/strip-tour-meta-title-suffix.ts
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "@sanity/client"

const BRAND_SUFFIX = " | GetGo Travel"
const DRY_RUN = process.argv.includes("--dry-run")

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: "production",
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN!,
  useCdn: false,
})

async function main() {
  const docs = await client.fetch<{ _id: string; seo: { metaTitle: string } }[]>(
    `*[_type == "tourTranslation" && language == "en" && seo.metaTitle match "* | GetGo Travel"] { _id, seo }`,
  )

  console.log(`Found ${docs.length} docs to clean${DRY_RUN ? " (dry run)" : ""}`)

  if (DRY_RUN) {
    for (const doc of docs.slice(0, 5)) {
      console.log(
        `  ${doc._id}: "${doc.seo.metaTitle}" → "${doc.seo.metaTitle.replace(/\s*\|\s*GetGo Travel\s*$/i, "")}"`,
      )
    }
    if (docs.length > 5) console.log(`  ... and ${docs.length - 5} more`)
    return
  }

  let patched = 0
  for (const doc of docs) {
    const cleaned = doc.seo.metaTitle.replace(/\s*\|\s*GetGo Travel\s*$/i, "")
    await client.patch(doc._id).set({ "seo.metaTitle": cleaned }).commit()
    patched++
    if (patched % 50 === 0) console.log(`  Patched ${patched}/${docs.length}`)
  }

  console.log(`Done. Patched ${patched} documents.`)
}

main().catch(console.error)
