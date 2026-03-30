/**
 * Patch Sanity cruiseTranslation docs with extracted cabin type data.
 *
 * Reads indochina-cabin-types.json, matches by slug to Sanity cruise docs,
 * and patches the cabinTypes array on English translations.
 *
 * Usage:
 *   pnpm exec tsx scripts/patch-cabin-types.ts --dry-run
 *   pnpm exec tsx scripts/patch-cabin-types.ts --dataset staging
 *   pnpm exec tsx scripts/patch-cabin-types.ts --dataset production --confirm
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- CLI args ---

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "staging"
const confirmed = args.includes("--confirm")

if (dataset === "production" && !confirmed) {
  console.error("WARNING: --dataset production requires --confirm")
  process.exit(1)
}

// --- Types ---

interface ExtractedCabin {
  name: string
  sizeSqm: number | null
  bedType: string | null
  viewType: string | null
  deckLocation: string | null
  description: string | null
  quantity: number | null
  amenities: string[]
  imageUrls: string[]
}

interface CruiseCabinData {
  slug: string
  sourceUrl: string
  cabinTypes: ExtractedCabin[]
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity query returns dynamic structure
type SanityRecord = Record<string, any>

// --- Helpers ---

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 96)
}

function normalizeContent(text: string): string {
  return text
    .replace(/\bHalong\b/g, "Ha Long")
    .replace(/\bhalong\b/g, "ha long")
    .replace(/\btourists\b/gi, "travelers")
    .replace(/\btourist\b/gi, "traveler")
    .replace(/\bcustomers\b/gi, "guests")
    .replace(/\bcustomer\b/gi, "guest")
}

function toSanityCabin(cabin: ExtractedCabin, index: number) {
  const hasBalcony =
    /balcony/i.test(cabin.viewType || "") ||
    /balcony/i.test(cabin.name) ||
    cabin.amenities.some((a) => /balcony/i.test(a))

  const hasTerrace =
    /terrace/i.test(cabin.viewType || "") ||
    /terrace/i.test(cabin.name) ||
    cabin.amenities.some((a) => /terrace/i.test(a))

  // Build subtitle from specs
  const subtitleParts: string[] = []
  if (cabin.sizeSqm) subtitleParts.push(`${cabin.sizeSqm} m²`)
  if (cabin.bedType) subtitleParts.push(cabin.bedType)
  if (cabin.deckLocation) subtitleParts.push(cabin.deckLocation)
  const subtitle = subtitleParts.join(" · ") || undefined

  return {
    _key: `cabin-${index}`,
    _type: "cabin",
    name: normalizeContent(cabin.name),
    slug: { _type: "slug", current: slugify(cabin.name) },
    subtitle,
    description: cabin.description ? normalizeContent(cabin.description) : undefined,
    size: cabin.sizeSqm ? `${cabin.sizeSqm} m²` : undefined,
    bedType: cabin.bedType || undefined,
    viewType: cabin.viewType ? normalizeContent(cabin.viewType) : undefined,
    hasBalcony: hasBalcony || hasTerrace || undefined,
    maxOccupancy: cabin.quantity || undefined,
    amenities: cabin.amenities.length > 0 ? cabin.amenities.map(normalizeContent) : undefined,
  }
}

// --- Main ---

async function main() {
  console.log(`=== Patch Cabin Types → Sanity (${dataset}${dryRun ? ", DRY RUN" : ""}) ===\n`)

  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const apiToken = process.env.SANITY_API_TOKEN
  if (!projectId || !apiToken) {
    console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_TOKEN")
    process.exit(1)
  }

  // Load extracted cabin data
  const cabinDataPath = resolve(process.cwd(), "scripts/output/indochina-cabin-types.json")
  const cabinData: { results: CruiseCabinData[] } = JSON.parse(readFileSync(cabinDataPath, "utf-8"))
  const withCabins = cabinData.results.filter((r) => r.cabinTypes.length > 0)
  console.log(`Extracted data: ${withCabins.length} cruises with cabin types\n`)

  // Fetch Sanity cruise + translation docs
  const client = createClient({
    projectId,
    dataset,
    apiVersion: "2024-01-01",
    token: apiToken,
    useCdn: false,
  })

  const cruises: SanityRecord[] = await client.fetch(
    `*[_type == "cruise" && string::startsWith(_id, "imported-cruise-indochina-") && !(_id in path("drafts.**"))]{
      _id,
      "slug": slug.current,
      "trans": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0]{
        _id,
        "hasCabinTypes": defined(cabinTypes) && count(cabinTypes) > 0,
        "cabinCount": count(cabinTypes)
      }
    }`,
  )

  const cruiseBySlug = new Map<string, SanityRecord>()
  for (const c of cruises) cruiseBySlug.set(c.slug, c)

  console.log(`Sanity cruises: ${cruises.length}`)
  console.log(`With translations: ${cruises.filter((c) => c.trans?._id).length}`)
  console.log(`Already have cabinTypes: ${cruises.filter((c) => c.trans?.hasCabinTypes).length}\n`)

  // Match and patch
  let patched = 0
  let skipped = 0
  let noMatch = 0
  let alreadyHas = 0

  for (const data of withCabins) {
    const cruise = cruiseBySlug.get(data.slug)
    if (!cruise) {
      noMatch++
      continue
    }

    if (!cruise.trans?._id) {
      skipped++
      continue
    }

    if (cruise.trans.hasCabinTypes) {
      alreadyHas++
      continue
    }

    const sanityCabins = data.cabinTypes.map((c, i) => toSanityCabin(c, i))

    if (dryRun) {
      console.log(`  WOULD PATCH: ${data.slug} (${sanityCabins.length} cabin types)`)
      for (const c of sanityCabins) {
        console.log(`    - ${c.name}${c.size ? ` (${c.size})` : ""}${c.bedType ? ` [${c.bedType}]` : ""}`)
      }
      patched++
      continue
    }

    try {
      await client.patch(cruise.trans._id).set({ cabinTypes: sanityCabins }).commit()
      patched++
      const names = sanityCabins.map((c) => c.name).join(", ")
      console.log(`  PATCHED: ${data.slug} — ${sanityCabins.length} types (${names.slice(0, 80)})`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`  ERROR: ${data.slug}: ${msg.slice(0, 100)}`)
    }
  }

  console.log(`\n=== Summary ===`)
  console.log(`Patched: ${patched}`)
  console.log(`Already had cabinTypes: ${alreadyHas}`)
  console.log(`No Sanity match: ${noMatch}`)
  console.log(`No translation doc: ${skipped}`)

  // Post-patch verification
  if (!dryRun && patched > 0) {
    const updated: SanityRecord[] = await client.fetch(
      `*[_type == "cruiseTranslation" && language == "en" && defined(cabinTypes) && count(cabinTypes) > 0 && cruise->_id match "imported-cruise-indochina-*"]{
        "slug": cruise->slug.current,
        "cabinCount": count(cabinTypes)
      }`,
    )
    console.log(`\nPost-patch: ${updated.length} translations now have cabinTypes`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
