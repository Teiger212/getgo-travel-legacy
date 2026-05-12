/**
 * Wipe cabinTypes on indochinatoday cruises that have no source cabin data.
 *
 * Reads scripts/output/indochina-classification.json, selects all results with
 * category="minimal", sets cabinTypes = [] on both EN and VI translation docs.
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/wipe-indochina-minimal-cabins.ts --dry-run
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/wipe-indochina-minimal-cabins.ts --dataset staging
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset =
  datasetIdx >= 0 ? args[datasetIdx + 1] : process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
const confirmed = args.includes("--confirm")

if (dataset === "production" && !confirmed) {
  console.error("WARNING: --dataset production requires --confirm")
  process.exit(1)
}

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const token = process.env.SANITY_API_TOKEN
if (!projectId || !token) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_TOKEN")
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token,
  useCdn: false,
})

type Classification = {
  results: Array<{ slug: string; category: string; sourceUrl: string }>
}

async function main() {
  const classPath = resolve(process.cwd(), "scripts/output/indochina-classification.json")
  const cls: Classification = JSON.parse(readFileSync(classPath, "utf-8"))
  const minimalSlugs = cls.results.filter((r) => r.category === "minimal").map((r) => r.slug)
  console.log(`Minimal indochinatoday cruises: ${minimalSlugs.length}\n`)

  const trans: Array<{
    slug: string
    language: string
    transId: string
    existingCabinCount: number
  }> = await client.fetch(
    `*[_type == "cruiseTranslation" && cruise->slug.current in $slugs && !(_id in path("drafts.**"))]{
        "slug": cruise->slug.current,
        language,
        "transId": _id,
        "existingCabinCount": count(cabinTypes)
      } | order(slug asc, language asc)`,
    { slugs: minimalSlugs },
  )

  console.log(`Translation docs found: ${trans.length}`)
  console.log(`  with cabinTypes:   ${trans.filter((t) => t.existingCabinCount > 0).length}`)
  console.log(`  already empty:     ${trans.filter((t) => t.existingCabinCount === 0).length}\n`)

  let wiped = 0
  let skipped = 0
  let errors = 0

  for (const t of trans) {
    if (t.existingCabinCount === 0) {
      skipped++
      continue
    }
    if (dryRun) {
      console.log(`WOULD WIPE ${t.slug} [${t.language}] — ${t.existingCabinCount} cabin entries`)
      wiped++
      continue
    }
    try {
      await client.patch(t.transId).set({ cabinTypes: [] }).commit()
      wiped++
      console.log(`WIPED ${t.slug} [${t.language}] — was ${t.existingCabinCount} entries`)
    } catch (err) {
      errors++
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`ERROR ${t.slug} [${t.language}]: ${msg.slice(0, 120)}`)
    }
  }

  console.log(`\n=== Summary ===`)
  console.log(`Wiped:   ${wiped}${dryRun ? " (dry-run)" : ""}`)
  console.log(`Skipped (already empty): ${skipped}`)
  console.log(`Errors:  ${errors}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
