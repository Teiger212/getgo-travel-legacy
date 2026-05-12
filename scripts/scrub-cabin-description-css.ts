/**
 * Scrub inline-style CSS artifacts from cabin descriptions.
 *
 * Some indochinatoday source pages had `<style>#image_xxx { width: 100%; }</style>`
 * blocks adjacent to cabin headings; the extractor pulled them into description
 * text. This strips those patterns from all cabinTypes[].description fields on
 * both EN and VI translation docs.
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/scrub-cabin-description-css.ts --dry-run
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/scrub-cabin-description-css.ts --dataset staging
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset =
  datasetIdx >= 0 ? args[datasetIdx + 1] : process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const token = process.env.SANITY_API_TOKEN
if (!projectId || !token) {
  console.error("Missing env")
  process.exit(1)
}

const sanity = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token,
  useCdn: false,
})

// Match patterns like `#image_123456 { width: 100%; }` or CSS rules with similar shape.
const CSS_NOISE_RE = /#image_\d+\s*\{[^}]*\}/g
const ANY_CSS_RULE_RE = /(?:^|\s)[#.][a-zA-Z0-9_-]+\s*\{[^}]*\}/g
// Aggressive cleanup: lines that look entirely like CSS noise
function scrub(desc: string): string {
  let s = desc
  // First pass: explicit image-id CSS rules
  s = s.replace(CSS_NOISE_RE, " ")
  // Second pass: any leading "selector { ... }" patterns
  s = s.replace(ANY_CSS_RULE_RE, " ")
  // Collapse whitespace
  s = s.replace(/\s+/g, " ").trim()
  return s
}

async function main() {
  console.log(`=== Scrub cabin description CSS (${dataset}${dryRun ? ", DRY RUN" : ""}) ===\n`)

  type Trans = {
    _id: string
    language: string
    slug: string
    // biome-ignore lint/suspicious/noExplicitAny: dynamic
    cabinTypes: any[] | null
  }
  const docs: Trans[] = await sanity.fetch(
    `*[_type == "cruiseTranslation" && defined(cabinTypes) && count(cabinTypes) > 0 && !(_id in path("drafts.**"))]{
      _id, language, "slug": cruise->slug.current, cabinTypes
    }`,
  )

  let scrubbed = 0
  let cleared = 0
  let docsTouched = 0
  let errors = 0

  for (const doc of docs) {
    if (!Array.isArray(doc.cabinTypes)) continue
    let docChanged = false
    const next = doc.cabinTypes.map((cab) => {
      const d = (cab?.description ?? "").trim()
      if (!d) return cab
      if (!CSS_NOISE_RE.test(d) && !/[#.]\w+\s*\{/.test(d)) return cab
      const cleaned = scrub(d)
      if (cleaned === d) return cab
      docChanged = true
      if (!cleaned || cleaned.length < 10) {
        cleared++
        return { ...cab, description: undefined }
      }
      scrubbed++
      return { ...cab, description: cleaned }
    })

    if (!docChanged) continue
    docsTouched++

    if (dryRun) {
      console.log(`WOULD PATCH [${doc.language}] ${doc.slug}`)
      for (let i = 0; i < doc.cabinTypes.length; i++) {
        const before = (doc.cabinTypes[i]?.description ?? "").trim()
        const after = (next[i]?.description ?? "").trim()
        if (before !== after) {
          console.log(`  cabin[${i}] ${doc.cabinTypes[i]?.name}`)
          console.log(`    before: "${before.slice(0, 140)}"`)
          console.log(`    after:  "${after.slice(0, 140)}"`)
        }
      }
      continue
    }

    try {
      await sanity.patch(doc._id).set({ cabinTypes: next }).commit()
      console.log(`PATCHED [${doc.language}] ${doc.slug}`)
    } catch (err) {
      errors++
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`ERROR ${doc.slug}: ${msg.slice(0, 120)}`)
    }
  }

  console.log(`\n=== Summary ===`)
  console.log(`Docs touched:        ${docsTouched}`)
  console.log(`Descriptions cleaned: ${scrubbed}`)
  console.log(`Descriptions cleared (empty after scrub): ${cleared}`)
  console.log(`Errors:              ${errors}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
