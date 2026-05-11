/**
 * Patch Sanity cruiseTranslation docs with re-extracted vietnamescape cabin data.
 *
 * Reads scripts/output/vietnamescape-cabins.json (with sanityAssetId per cabin from
 * upload-vietnamescape-cabin-images.ts) and scripts/output/cabin-approval.json.
 * Replaces cabinTypes array wholesale on each EN translation (only for approved cruises).
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/patch-vietnamescape-cabins.ts --dry-run
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/patch-vietnamescape-cabins.ts --dataset staging
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/patch-vietnamescape-cabins.ts --dataset production --confirm
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset =
  datasetIdx >= 0 ? args[datasetIdx + 1] : process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
const confirmed = args.includes("--confirm")
const onlyIdx = args.indexOf("--only")
const onlySlugs = onlyIdx >= 0 ? new Set(args[onlyIdx + 1].split(",").map((s) => s.trim())) : null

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

type Cabin = {
  name: string
  sizeText: string | null
  viewType: string | null
  bedType: string | null
  hasBalcony: boolean
  sourceThumbUrl: string | null
  sanityAssetId?: string | null
}

type ExtractionResult = {
  results: Array<{ slug: string; sourceUrl: string; cabinTypes: Cabin[]; warnings: string[] }>
}

type Approval = {
  approvals: Array<{ slug: string; approved: boolean; note: string }>
}

function slugifyName(text: string): string {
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

// Existing data carried forward when name matches (description + filtered amenities).
const SIZE_PAT = /\d+(?:\.\d+)?\s*(?:m²|sqm|sq\s*m|m2)/i
const VIEW_PAT = /\b\w+\s+view\b/i
const BED_PAT =
  /\b(?:king\s+bed|queen\s+bed|twin\s+bed|double(?:\/twin)?|double\s+bed|family|triple)\b/i
const BALCONY_PAT = /\b(?:room\s+with\s+balcony|private\s+balcony|balcony|terrace)\b/i

function isStructuralAmenity(s: string): boolean {
  return SIZE_PAT.test(s) || VIEW_PAT.test(s) || BED_PAT.test(s) || BALCONY_PAT.test(s)
}

function normalizeNameKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

// biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity shape
function buildExistingCabinMap(existing: any[] | null | undefined): Map<string, any> {
  const m = new Map<string, any>()
  if (!Array.isArray(existing)) return m
  for (const c of existing) {
    if (c?.name) m.set(normalizeNameKey(String(c.name)), c)
  }
  return m
}

function toSanityCabin(
  cab: Cabin,
  index: number,
  // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity shape
  existingByName: Map<string, any>,
) {
  const name = normalizeContent(cab.name)
  const existing = existingByName.get(normalizeNameKey(name))

  // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity object
  const out: Record<string, any> = {
    _key: `cabin-${index}`,
    _type: "cabin",
    name,
    slug: { _type: "slug", current: slugifyName(name) },
  }
  if (cab.sizeText) out.size = cab.sizeText
  if (cab.viewType) {
    out.viewType = cab.viewType
    out.subtitle = cab.viewType
  }
  if (cab.bedType) out.bedType = cab.bedType
  if (cab.hasBalcony) out.hasBalcony = true
  if (cab.sanityAssetId) {
    out.image = { _type: "image", asset: { _type: "reference", _ref: cab.sanityAssetId } }
  }

  // Preserve existing description verbatim (do not wipe per spec).
  if (
    existing?.description &&
    typeof existing.description === "string" &&
    existing.description.trim()
  ) {
    out.description = existing.description
  }

  // Filter existing amenities: keep only items that aren't size/view/bed/balcony strings
  // (those now live in structured fields).
  if (Array.isArray(existing?.amenities)) {
    const cleaned = (existing.amenities as unknown[])
      .filter((a): a is string => typeof a === "string" && a.trim().length > 0)
      .filter((a) => !isStructuralAmenity(a))
    if (cleaned.length > 0) out.amenities = cleaned
  }

  // Preserve existing price if positive (vietnamescape source doesn't expose price).
  if (existing?.price && typeof existing.price === "number" && existing.price > 0) {
    out.price = existing.price
  }

  return out
}

async function main() {
  console.log(
    `=== Patch Vietnamescape Cabins → Sanity (${dataset}${dryRun ? ", DRY RUN" : ""}) ===\n`,
  )

  const dataPath = resolve(process.cwd(), "scripts/output/vietnamescape-cabins.json")
  if (!existsSync(dataPath)) {
    console.error(`Missing ${dataPath}`)
    process.exit(1)
  }
  const data: ExtractionResult = JSON.parse(readFileSync(dataPath, "utf-8"))

  const approvalPath = resolve(process.cwd(), "scripts/output/cabin-approval.json")
  if (!existsSync(approvalPath)) {
    console.error(`Missing ${approvalPath} — run preview script first`)
    process.exit(1)
  }
  const approval: Approval = JSON.parse(readFileSync(approvalPath, "utf-8"))
  const approvedSet = new Set(approval.approvals.filter((a) => a.approved).map((a) => a.slug))

  const slugs = data.results.map((r) => r.slug)
  // biome-ignore lint/suspicious/noExplicitAny: dynamic
  const cruises: Array<{ slug: string; transId: string | null; cabinTypes: any[] | null }> =
    await client.fetch(
      `*[_type == "cruise" && slug.current in $slugs && !(_id in path("drafts.**"))]{
      "slug": slug.current,
      "transId": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0]._id,
      "cabinTypes": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0].cabinTypes
    }`,
      { slugs },
    )
  const transBySlug = new Map(cruises.map((c) => [c.slug, c.transId]))
  const existingBySlug = new Map(cruises.map((c) => [c.slug, c.cabinTypes || []]))

  let patched = 0
  let notApproved = 0
  let noTrans = 0
  let noCabins = 0
  let errors = 0

  for (const r of data.results) {
    if (onlySlugs && !onlySlugs.has(r.slug)) {
      continue
    }
    if (!approvedSet.has(r.slug)) {
      notApproved++
      continue
    }
    if (!r.cabinTypes.length) {
      noCabins++
      continue
    }
    const transId = transBySlug.get(r.slug)
    if (!transId) {
      noTrans++
      console.warn(`  no EN translation: ${r.slug}`)
      continue
    }

    const existingByName = buildExistingCabinMap(existingBySlug.get(r.slug))
    const sanityCabins = r.cabinTypes.map((c, i) => toSanityCabin(c, i, existingByName))

    if (dryRun) {
      console.log(`WOULD PATCH ${r.slug} (${sanityCabins.length} cabins):`)
      for (const c of sanityCabins) {
        const carried: string[] = []
        if (c.description) carried.push("desc")
        if (c.amenities?.length) carried.push(`amen×${c.amenities.length}`)
        if (c.price) carried.push(`$${c.price}`)
        console.log(
          `  - ${c.name}` +
            (c.size ? ` · ${c.size}` : "") +
            (c.viewType ? ` · ${c.viewType}` : "") +
            (c.bedType ? ` · ${c.bedType}` : "") +
            (c.hasBalcony ? ` · balcony` : "") +
            (c.image ? ` · img:${c.image.asset._ref.slice(0, 24)}…` : " · NO-IMG") +
            (carried.length ? ` · [carried: ${carried.join(", ")}]` : " · [no carry]"),
        )
      }
      patched++
      continue
    }

    try {
      await client.patch(transId).set({ cabinTypes: sanityCabins }).commit()
      patched++
      console.log(`PATCHED ${r.slug} — ${sanityCabins.length} cabins`)
    } catch (err) {
      errors++
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`ERROR ${r.slug}: ${msg.slice(0, 120)}`)
    }
  }

  console.log(`\n=== Summary ===`)
  console.log(`Patched:        ${patched}${dryRun ? " (dry-run)" : ""}`)
  console.log(`Not approved:   ${notApproved}`)
  console.log(`No translation: ${noTrans}`)
  console.log(`No cabins:      ${noCabins}`)
  console.log(`Errors:         ${errors}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
