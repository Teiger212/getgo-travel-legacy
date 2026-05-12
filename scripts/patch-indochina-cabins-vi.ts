/**
 * Mirror indochinatoday cabinTypes structure from EN to VI translations.
 *
 * Since indochinatoday source pages don't expose per-cabin spec translations,
 * we mirror the EN-side structured fields (size, image, hasBalcony) and apply
 * a deterministic Vietnamese vocabulary for viewType / bedType / subtitle.
 * Cabin name and description stay English (cruise cabin names are conventionally
 * English in VI tourism copy; descriptions can be properly localized later).
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/patch-indochina-cabins-vi.ts --dry-run
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/patch-indochina-cabins-vi.ts --dataset staging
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

const client = createClient({ projectId, dataset, apiVersion: "2024-01-01", token, useCdn: false })

type Cabin = {
  name: string
  sizeText: string | null
  viewType: string | null
  bedType: string | null
  hasBalcony: boolean
  description: string | null
  sanityAssetId?: string | null
}

type ExtractionResult = { results: Array<{ slug: string; cabinTypes: Cabin[] }> }

const VI_VIEW_TYPE: Record<string, string> = {
  "ocean view": "Tầm nhìn ra biển",
  "sea view": "Tầm nhìn ra biển",
  "bay view": "Tầm nhìn ra vịnh",
  "garden view": "Tầm nhìn ra vườn",
  "city view": "Tầm nhìn thành phố",
  "panoramic view": "Tầm nhìn toàn cảnh",
  "mountain view": "Tầm nhìn núi",
  "island view": "Tầm nhìn ra đảo",
  "cove view": "Tầm nhìn vịnh nhỏ",
  "harbour view": "Tầm nhìn ra cảng",
  "harbor view": "Tầm nhìn ra cảng",
}
const VI_BED_TYPE: Record<string, string> = {
  "double/twin": "Giường đôi/đơn",
  double: "Giường đôi",
  twin: "Giường đơn",
  "king bed": "Giường king",
  "queen bed": "Giường queen",
  "twin bed": "Giường đơn",
  "double bed": "Giường đôi",
  "family occupancy": "Phòng gia đình",
  "triple occupancy": "Phòng ba người",
  "quadruple occupancy": "Phòng bốn người",
  "connecting occupancy": "Phòng thông nhau",
}

function viFromMap(map: Record<string, string>, en: string | null): string | null {
  if (!en) return null
  return map[en.trim().toLowerCase()] || null
}

function slugifyName(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-À-ỹ]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 96)
}

function toViCabin(en: Cabin, index: number) {
  const viView = viFromMap(VI_VIEW_TYPE, en.viewType)
  const viBed = viFromMap(VI_BED_TYPE, en.bedType)
  // biome-ignore lint/suspicious/noExplicitAny: dynamic
  const out: Record<string, any> = {
    _key: `cabin-${index}`,
    _type: "cabin",
    name: en.name,
    slug: { _type: "slug", current: slugifyName(en.name) },
  }
  if (en.sizeText) out.size = en.sizeText
  if (viView) {
    out.viewType = viView
    out.subtitle = viView
  } else if (en.viewType) {
    out.viewType = en.viewType
    out.subtitle = en.viewType
  }
  if (viBed) out.bedType = viBed
  else if (en.bedType) out.bedType = en.bedType
  if (en.hasBalcony) out.hasBalcony = true
  if (en.sanityAssetId) {
    out.image = { _type: "image", asset: { _type: "reference", _ref: en.sanityAssetId } }
  }
  if (en.description) out.description = en.description
  return out
}

async function main() {
  console.log(`=== Mirror Indochina Cabins EN→VI (${dataset}${dryRun ? ", DRY RUN" : ""}) ===\n`)
  const dataPath = resolve(process.cwd(), "scripts/output/indochina-cabins.json")
  if (!existsSync(dataPath)) {
    console.error(`Missing ${dataPath}`)
    process.exit(1)
  }
  const data: ExtractionResult = JSON.parse(readFileSync(dataPath, "utf-8"))

  const slugs = data.results.map((r) => r.slug)
  // biome-ignore lint/suspicious/noExplicitAny: dynamic
  const viDocs: Array<{ slug: string; transId: string | null }> = await client.fetch(
    `*[_type == "cruise" && slug.current in $slugs && !(_id in path("drafts.**"))]{
      "slug": slug.current,
      "transId": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "vi"][0]._id
    }`,
    { slugs },
  )
  const viBySlug = new Map(viDocs.map((d) => [d.slug, d.transId]))

  let patched = 0,
    noTrans = 0,
    noCabins = 0,
    errors = 0
  for (const r of data.results) {
    if (!r.cabinTypes.length) {
      noCabins++
      continue
    }
    const transId = viBySlug.get(r.slug)
    if (!transId) {
      noTrans++
      console.warn(`no VI translation: ${r.slug}`)
      continue
    }

    const viCabins = r.cabinTypes.map((c, i) => toViCabin(c, i))
    if (dryRun) {
      console.log(`WOULD PATCH ${r.slug} (${viCabins.length} cabins):`)
      for (const c of viCabins) {
        console.log(
          `  - ${c.name}${c.size ? ` · ${c.size}` : ""}${c.viewType ? ` · ${c.viewType}` : ""}${c.bedType ? ` · ${c.bedType}` : ""}${c.hasBalcony ? ` · balcony` : ""}${c.image ? ` · img` : ""}`,
        )
      }
      patched++
      continue
    }
    try {
      await client.patch(transId).set({ cabinTypes: viCabins }).commit()
      patched++
      console.log(`PATCHED VI ${r.slug} — ${viCabins.length} cabins`)
    } catch (err) {
      errors++
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`ERROR ${r.slug}: ${msg.slice(0, 120)}`)
    }
  }
  console.log(`\n=== Summary ===`)
  console.log(
    `Patched: ${patched}${dryRun ? " (dry-run)" : ""}  noTrans: ${noTrans}  noCabins: ${noCabins}  errors: ${errors}`,
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
