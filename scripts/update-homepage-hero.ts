/**
 * Homepage hero rewrite — English siteSettings doc.
 *
 * Replaces heroHeadline ("Discover Vietnam, Your Way" — generic travel cliché)
 * and heroSubheadline with brand-forward copy that turns the company name
 * "Lantern Route" into a verb/metaphor.
 *
 * Note: this copy is coupled to the "Lantern Route" brand name. If the
 * company rebrands, the H1 must be rewritten — see
 * memory/project_h1_lantern_coupling.md.
 *
 * Idempotent: re-running is a no-op (checks current values before patching).
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/update-homepage-hero.ts
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/update-homepage-hero.ts --confirm
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

interface SiteSettingsDoc {
  _id: string
  language: string
  heroHeadline?: string | null
  heroSubheadline?: string | null
}

const NEW_HEADLINE = "Your lantern route through Vietnam."
const NEW_SUBHEADLINE =
  "Cruises, guided tours, and curated journeys — picked by our team in Hanoi, the way a friend who lives here would plan it."

const dryRun = !process.argv.includes("--confirm")
const isCli = import.meta.url === `file://${process.argv[1]}`

async function main() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
  const apiVersion = "2024-01-01"
  const token = process.env.SANITY_API_TOKEN

  if (!projectId) {
    console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in env")
    process.exit(1)
  }
  if (!token) {
    console.error("Missing SANITY_API_TOKEN in env")
    process.exit(1)
  }

  const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })
  const mode = dryRun ? "[DRY RUN]" : "[LIVE]"
  console.log(`\n${mode} Updating homepage hero on "${dataset}" (EN only)\n`)

  const docs = await client.fetch<SiteSettingsDoc[]>(`
    *[_type == "siteSettings" && language == "en" && !(_id in path("drafts.**"))] {
      _id,
      language,
      heroHeadline,
      heroSubheadline
    }
  `)

  if (docs.length === 0) {
    console.error("No EN siteSettings document found. Aborting.")
    process.exit(1)
  }
  if (docs.length > 1) {
    console.error(`Expected 1 EN siteSettings doc, found ${docs.length}. Aborting.`)
    process.exit(1)
  }

  const doc = docs[0]

  const alreadyUpdated =
    doc.heroHeadline === NEW_HEADLINE && doc.heroSubheadline === NEW_SUBHEADLINE

  if (alreadyUpdated) {
    console.log(`${mode} Hero already matches new copy. No-op.`)
    return
  }

  console.log(`Doc: ${doc._id}\n`)
  console.log("Planned changes:\n")
  console.log(`  heroHeadline:`)
  console.log(`    before: "${doc.heroHeadline ?? "(empty)"}"`)
  console.log(`    after:  "${NEW_HEADLINE}"`)
  console.log()
  console.log(`  heroSubheadline:`)
  console.log(`    before: "${doc.heroSubheadline ?? "(empty)"}"`)
  console.log(`    after:  "${NEW_SUBHEADLINE}"`)
  console.log()

  if (dryRun) {
    console.log(`${mode} Pass --confirm to apply.`)
    return
  }

  console.log("Committing patch...")
  const result = await client
    .patch(doc._id)
    .set({ heroHeadline: NEW_HEADLINE, heroSubheadline: NEW_SUBHEADLINE })
    .commit()
  console.log(`✅ Committed. Rev: ${result._rev}`)

  console.log(`\nNext: revalidate (or wait 4h for ISR):`)
  console.log(`  curl -X POST "$SITE_URL/api/revalidate?tag=siteSettings&secret=$SANITY_REVALIDATE_SECRET"`)
}

if (isCli) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
