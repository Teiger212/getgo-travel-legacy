/**
 * Align the "Happy Travelers" stat across all 5 locale siteSettings docs
 * from 15,000+ down to 5,000+ — the inflated number didn't match the About
 * page claim of "over 500 travelers" and undermined the trust positioning.
 * The new aligned number (5K+) is also updated on the About page translations
 * in messages/*.json (done directly, not via this script).
 *
 * Targets the `stat2` item (Happy Travelers) by _key — matches across locales.
 *
 * Idempotent.
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/align-traveler-count.ts
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/align-traveler-count.ts --confirm
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

interface Stat {
  _key: string
  _type?: string
  value?: string | null
  label?: string | null
}

interface SiteSettingsDoc {
  _id: string
  language: string
  stats?: Stat[]
}

const STAT_KEY = "stat2"
const OLD_VALUE = "15,000+"
const NEW_VALUE = "5,000+"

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
  console.log(`\n${mode} Aligning Happy Travelers stat on "${dataset}" (all locales)\n`)

  const docs = await client.fetch<SiteSettingsDoc[]>(`
    *[_type == "siteSettings" && !(_id in path("drafts.**"))] | order(language asc) {
      _id,
      language,
      stats
    }
  `)

  if (docs.length === 0) {
    console.error("No siteSettings documents found. Aborting.")
    process.exit(1)
  }

  const ops: Array<{ doc: SiteSettingsDoc; idx: number; stat: Stat }> = []

  for (const doc of docs) {
    const stats = doc.stats ?? []
    const idx = stats.findIndex((s) => s._key === STAT_KEY)
    if (idx === -1) {
      console.log(`  ${doc._id} — no stat with _key=${STAT_KEY}, skipping`)
      continue
    }
    const stat = stats[idx]
    if (stat.value === NEW_VALUE) {
      console.log(`  ${doc._id} — already "${NEW_VALUE}", no-op`)
      continue
    }
    if (stat.value !== OLD_VALUE) {
      console.log(
        `  ${doc._id} — expected "${OLD_VALUE}", found "${stat.value}" — flagging but will still patch`,
      )
    }
    ops.push({ doc, idx, stat })
    console.log(
      `  ${doc._id} (${doc.language}): "${stat.value}" -> "${NEW_VALUE}"  (label="${stat.label}")`,
    )
  }

  if (ops.length === 0) {
    console.log(`\n${mode} Nothing to patch.`)
    return
  }

  if (dryRun) {
    console.log(`\n${mode} ${ops.length} doc(s) would be patched. Pass --confirm to apply.`)
    return
  }

  console.log(`\nCommitting ${ops.length} patch(es)...`)
  const tx = client.transaction()
  for (const { doc, idx } of ops) {
    tx.patch(doc._id, (p) => p.set({ [`stats[${idx}].value`]: NEW_VALUE }))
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
