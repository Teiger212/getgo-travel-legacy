/**
 * Mirror vietnamescape cabinTypes structure from EN to VI, applying translations
 * from the i18n patch file.
 *
 * For each vietnamescape cruise:
 *   - EN cabin[i] (cabin-i _key) maps to VI cabin[i] positionally.
 *   - VI gets: same _key + image + size + hasBalcony from EN side.
 *   - name/description/viewType/bedType/subtitle pulled from i18n patch (VI translations).
 *   - Slug derived from translated name.
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/patch-vietnamescape-cabins-vi.ts --dry-run
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/patch-vietnamescape-cabins-vi.ts --dataset staging
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset =
  datasetIdx >= 0 ? args[datasetIdx + 1] : process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
const patchPathArg = args.indexOf("--patch")
const patchPathOverride = patchPathArg >= 0 ? args[patchPathArg + 1] : null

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

type EnCabin = {
  name: string
  sizeText: string | null
  viewType: string | null
  bedType: string | null
  hasBalcony: boolean
  sanityAssetId?: string | null
}

type ExtractionResult = {
  results: Array<{ slug: string; sourceUrl: string; cabinTypes: EnCabin[] }>
}

// Fixed VI vocabulary for structural fields — overrides LLM output when the
// LLM left these short strings untranslated (which it does inconsistently).
const VI_VIEW_TYPE: Record<string, string> = {
  "ocean view": "Tầm nhìn ra biển",
  "sea view": "Tầm nhìn ra biển",
  "bay view": "Tầm nhìn ra vịnh",
  "garden view": "Tầm nhìn ra vườn",
  "city view": "Tầm nhìn thành phố",
  "harbour view": "Tầm nhìn ra cảng",
  "harbor view": "Tầm nhìn ra cảng",
  "panoramic view": "Tầm nhìn toàn cảnh",
  "mountain view": "Tầm nhìn núi",
  "island view": "Tầm nhìn ra đảo",
  "cove view": "Tầm nhìn vịnh nhỏ",
}
const VI_BED_TYPE: Record<string, string> = {
  "double/twin": "Giường đôi/đơn",
  double: "Giường đôi",
  "king bed": "Giường king",
  "queen bed": "Giường queen",
  "twin bed": "Giường đơn",
  "double bed": "Giường đôi",
  "family occupancy": "Phòng gia đình",
  "triple occupancy": "Phòng ba người",
  "quadruple occupancy": "Phòng bốn người",
  "connecting occupancy": "Phòng thông nhau",
}

function preferVi(
  translated: string | null | undefined,
  enValue: string | null,
  map: Record<string, string>,
): string | null {
  // Fixed vocabulary: prefer deterministic map (consistent, idiomatic) when an
  // entry exists for the EN value.
  if (enValue) {
    const mapped = map[enValue.trim().toLowerCase()]
    if (mapped) return mapped
  }
  // Fall back to LLM output if it's a non-empty, non-verbatim translation.
  if (translated && typeof translated === "string" && translated.trim()) {
    const tNorm = translated.trim().toLowerCase()
    const eNorm = (enValue || "").trim().toLowerCase()
    if (tNorm !== eNorm) return translated
  }
  return null
}

function slugifyName(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-À-ỹ]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 96)
}

function findLatestPatchPath(): string {
  if (patchPathOverride) return resolve(process.cwd(), patchPathOverride)
  const dir = resolve(process.cwd(), ".planning/i18n-patches")
  const files = readdirSync(dir)
    .filter((f) => f.endsWith("-cruise-vi.json"))
    .map((f) => ({ f, mtime: statSync(resolve(dir, f)).mtime.getTime() }))
    .sort((a, b) => b.mtime - a.mtime)
  if (!files.length) throw new Error("No -cruise-vi.json patch found in .planning/i18n-patches/")
  return resolve(dir, files[0].f)
}

async function main() {
  const dataPath = resolve(process.cwd(), "scripts/output/vietnamescape-cabins.json")
  const data: ExtractionResult = JSON.parse(readFileSync(dataPath, "utf-8"))

  const patchPath = findLatestPatchPath()
  console.log(`[vi-patch] using patch: ${patchPath}`)
  // biome-ignore lint/suspicious/noExplicitAny: dynamic shape
  const patchFile: { entries: any[] } = JSON.parse(readFileSync(patchPath, "utf-8"))

  // Index patch by slug → patch.set
  const patchBySlug = new Map<string, Record<string, string | number | boolean>>()
  for (const e of patchFile.entries) {
    const slugMatch = /imported-cruiseTranslation-(.+?)-vi$/.exec(e._id)
    if (!slugMatch) continue
    patchBySlug.set(slugMatch[1], e.patch?.set || {})
  }

  // Get VI doc IDs and existing cabinTypes
  const slugs = data.results.map((r) => r.slug)
  // biome-ignore lint/suspicious/noExplicitAny: dynamic shape
  const viDocs: Array<{ slug: string; transId: string | null; cabinTypes: any[] | null }> =
    await client.fetch(
      `*[_type == "cruise" && slug.current in $slugs && !(_id in path("drafts.**"))]{
      "slug": slug.current,
      "transId": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "vi"][0]._id,
      "cabinTypes": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "vi"][0].cabinTypes
    }`,
      { slugs },
    )
  const viBySlug = new Map(viDocs.map((d) => [d.slug, d]))

  let patched = 0
  let noTrans = 0
  let noPatchData = 0
  let errors = 0

  for (const r of data.results) {
    if (!r.cabinTypes.length) continue
    const vi = viBySlug.get(r.slug)
    if (!vi?.transId) {
      noTrans++
      continue
    }
    const setBag = patchBySlug.get(r.slug)
    if (!setBag) {
      noPatchData++
      console.warn(`[vi-patch] no patch entry for ${r.slug}`)
      continue
    }

    const existingVi = Array.isArray(vi.cabinTypes) ? vi.cabinTypes : []

    const viCabins = r.cabinTypes.map((en, i) => {
      const key = `cabin-${i}`
      const sel = (field: string) => setBag[`cabinTypes[_key=="${key}"].${field}`]
      const translatedName = (sel("name") as string) || existingVi[i]?.name || en.name
      const translatedDescription = (sel("description") as string) || existingVi[i]?.description
      const rawView = (sel("viewType") as string) || existingVi[i]?.viewType
      const rawBed = (sel("bedType") as string) || existingVi[i]?.bedType
      const rawSubtitle = (sel("subtitle") as string) || existingVi[i]?.subtitle
      const translatedView = preferVi(rawView, en.viewType, VI_VIEW_TYPE)
      const translatedBed = preferVi(rawBed, en.bedType, VI_BED_TYPE)
      const translatedSubtitle = preferVi(rawSubtitle, en.viewType, VI_VIEW_TYPE) || translatedView

      // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity object
      const out: Record<string, any> = {
        _key: key,
        _type: "cabin",
        name: translatedName,
        slug: { _type: "slug", current: slugifyName(translatedName) },
      }
      if (en.sizeText) out.size = en.sizeText
      if (translatedView) out.viewType = translatedView
      if (translatedSubtitle) out.subtitle = translatedSubtitle
      if (translatedBed) out.bedType = translatedBed
      if (en.hasBalcony) out.hasBalcony = true
      if (en.sanityAssetId) {
        out.image = { _type: "image", asset: { _type: "reference", _ref: en.sanityAssetId } }
      }
      if (
        translatedDescription &&
        typeof translatedDescription === "string" &&
        translatedDescription.trim()
      ) {
        out.description = translatedDescription
      }
      // Carry forward existing VI amenities if any
      if (Array.isArray(existingVi[i]?.amenities) && existingVi[i].amenities.length > 0) {
        out.amenities = existingVi[i].amenities
      }
      return out
    })

    if (dryRun) {
      console.log(`WOULD PATCH ${r.slug} (${viCabins.length} cabins):`)
      for (const c of viCabins) {
        console.log(
          `  - ${c.name}` +
            (c.size ? ` · ${c.size}` : "") +
            (c.viewType ? ` · ${c.viewType}` : "") +
            (c.bedType ? ` · ${c.bedType}` : "") +
            (c.hasBalcony ? ` · balcony` : "") +
            (c.image ? ` · img` : " · NO-IMG"),
        )
      }
      patched++
      continue
    }

    try {
      await client.patch(vi.transId).set({ cabinTypes: viCabins }).commit()
      patched++
      console.log(`PATCHED VI ${r.slug} — ${viCabins.length} cabins`)
    } catch (err) {
      errors++
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`ERROR ${r.slug}: ${msg.slice(0, 120)}`)
    }
  }

  console.log(`\n=== Summary ===`)
  console.log(`Patched:        ${patched}${dryRun ? " (dry-run)" : ""}`)
  console.log(`No VI trans:    ${noTrans}`)
  console.log(`No patch data:  ${noPatchData}`)
  console.log(`Errors:         ${errors}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
