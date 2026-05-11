/**
 * Two-phase cabin image pipeline for vietnamescape cruises.
 *
 *   --download : fetch all sourceThumbUrl values to scripts/output/cabin-images/<slug>/<cabin-slug>.<ext>
 *   --upload   : stream each downloaded file to Sanity, write asset._ref back into vietnamescape-cabins.json
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/upload-vietnamescape-cabin-images.ts --download
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/upload-vietnamescape-cabin-images.ts --upload
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { basename, extname, resolve } from "node:path"
import { Readable } from "node:stream"
import { pipeline } from "node:stream/promises"
import { createClient } from "next-sanity"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
const token = process.env.SANITY_API_TOKEN
if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID")
  process.exit(1)
}

const args = process.argv.slice(2)
const doDownload = args.includes("--download")
const doUpload = args.includes("--upload")
if (!doDownload && !doUpload) {
  console.error("Pass --download or --upload")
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
  rawBullets?: string[]
  unmatchedBullets?: string[]
  localImagePath?: string | null
  sanityAssetId?: string | null
}

type ExtractionResult = {
  results: Array<{ slug: string; sourceUrl: string; cabinTypes: Cabin[]; warnings: string[] }>
}

function slugifyCabin(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
}

async function fetchToFile(url: string, dest: string): Promise<boolean> {
  const tries = 3
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      if (!res.body) throw new Error("empty body")
      // biome-ignore lint/suspicious/noExplicitAny: web stream
      await pipeline(Readable.fromWeb(res.body as any), createWriteStream(dest))
      const size = statSync(dest).size
      if (size < 512) throw new Error(`suspiciously small file: ${size}b`)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      if (attempt === tries) {
        console.error(`  FAIL: ${url} → ${msg}`)
        return false
      }
      await new Promise((r) => setTimeout(r, 500 * attempt))
    }
  }
  return false
}

async function downloadPhase() {
  const dataPath = resolve(process.cwd(), "scripts/output/vietnamescape-cabins.json")
  const data: ExtractionResult = JSON.parse(readFileSync(dataPath, "utf-8"))

  const outRoot = resolve(process.cwd(), "scripts/output/cabin-images")
  mkdirSync(outRoot, { recursive: true })

  let downloaded = 0
  let skipped = 0
  let failed = 0
  let noUrl = 0

  for (const r of data.results) {
    if (!r.cabinTypes.length) continue
    const cruiseDir = resolve(outRoot, r.slug)
    mkdirSync(cruiseDir, { recursive: true })

    for (const cab of r.cabinTypes) {
      if (!cab.sourceThumbUrl) {
        noUrl++
        cab.localImagePath = null
        continue
      }
      const ext = (extname(new URL(cab.sourceThumbUrl).pathname) || ".jpg").toLowerCase()
      const filename = `${slugifyCabin(cab.name)}${ext}`
      const dest = resolve(cruiseDir, filename)
      if (existsSync(dest) && statSync(dest).size > 512) {
        cab.localImagePath = dest
        skipped++
        continue
      }
      const ok = await fetchToFile(cab.sourceThumbUrl, dest)
      if (ok) {
        cab.localImagePath = dest
        downloaded++
      } else {
        cab.localImagePath = null
        failed++
      }
    }
  }

  writeFileSync(dataPath, JSON.stringify(data, null, 2))
  console.log(`\n=== Download summary ===`)
  console.log(`Downloaded:        ${downloaded}`)
  console.log(`Already on disk:   ${skipped}`)
  console.log(`No source URL:     ${noUrl}`)
  console.log(`Failed:            ${failed}`)
}

async function uploadPhase() {
  const dataPath = resolve(process.cwd(), "scripts/output/vietnamescape-cabins.json")
  const data: ExtractionResult = JSON.parse(readFileSync(dataPath, "utf-8"))

  let uploaded = 0
  let alreadyHas = 0
  let noFile = 0
  let failed = 0

  for (const r of data.results) {
    for (const cab of r.cabinTypes) {
      if (cab.sanityAssetId) {
        alreadyHas++
        continue
      }
      if (!cab.localImagePath || !existsSync(cab.localImagePath)) {
        noFile++
        continue
      }
      const filename = basename(cab.localImagePath)
      try {
        const asset = await client.assets.upload("image", createReadStream(cab.localImagePath), {
          filename,
        })
        cab.sanityAssetId = asset._id
        uploaded++
        if (uploaded % 10 === 0) console.log(`  uploaded ${uploaded}...`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(`  FAIL ${r.slug}/${cab.name}: ${msg.slice(0, 80)}`)
        failed++
      }
    }
  }

  writeFileSync(dataPath, JSON.stringify(data, null, 2))
  console.log(`\n=== Upload summary ===`)
  console.log(`Uploaded:        ${uploaded}`)
  console.log(`Already in JSON: ${alreadyHas}`)
  console.log(`No local file:   ${noFile}`)
  console.log(`Failed:          ${failed}`)
}

async function main() {
  if (doDownload) await downloadPhase()
  if (doUpload) await uploadPhase()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
