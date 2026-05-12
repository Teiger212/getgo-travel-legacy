/**
 * Two-phase indochinatoday cabin image pipeline. Mirrors vietnamescape version
 * but reads from scripts/output/indochina-cabins.json.
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/upload-indochina-cabin-images.ts --download
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/upload-indochina-cabin-images.ts --upload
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

const client = createClient({ projectId, dataset, apiVersion: "2024-01-01", token, useCdn: false })

type Cabin = {
  name: string
  sourceThumbUrl: string | null
  localImagePath?: string | null
  sanityAssetId?: string | null
}
type ExtractionResult = { results: Array<{ slug: string; cabinTypes: Cabin[] }> }

function slugifyCabin(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
}

async function fetchToFile(url: string, dest: string): Promise<boolean> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (Macintosh) Chrome/124 Safari/537.36" },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      if (!res.body) throw new Error("empty body")
      // biome-ignore lint/suspicious/noExplicitAny: web stream
      await pipeline(Readable.fromWeb(res.body as any), createWriteStream(dest))
      if (statSync(dest).size < 512) throw new Error("suspiciously small file")
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      if (attempt === 3) {
        console.error(`  FAIL: ${url} → ${msg}`)
        return false
      }
      await new Promise((r) => setTimeout(r, 500 * attempt))
    }
  }
  return false
}

async function downloadPhase() {
  const dataPath = resolve(process.cwd(), "scripts/output/indochina-cabins.json")
  const data: ExtractionResult = JSON.parse(readFileSync(dataPath, "utf-8"))
  const outRoot = resolve(process.cwd(), "scripts/output/cabin-images-indochina")
  mkdirSync(outRoot, { recursive: true })
  let downloaded = 0,
    skipped = 0,
    failed = 0,
    noUrl = 0
  for (const r of data.results) {
    if (!r.cabinTypes.length) continue
    const dir = resolve(outRoot, r.slug)
    mkdirSync(dir, { recursive: true })
    for (const cab of r.cabinTypes) {
      if (!cab.sourceThumbUrl) {
        noUrl++
        cab.localImagePath = null
        continue
      }
      const ext = (extname(new URL(cab.sourceThumbUrl).pathname) || ".jpg").toLowerCase()
      const dest = resolve(dir, `${slugifyCabin(cab.name)}${ext}`)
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
  console.log(
    `\nDownloaded: ${downloaded}  skipped: ${skipped}  no URL: ${noUrl}  failed: ${failed}`,
  )
}

async function uploadPhase() {
  const dataPath = resolve(process.cwd(), "scripts/output/indochina-cabins.json")
  const data: ExtractionResult = JSON.parse(readFileSync(dataPath, "utf-8"))
  let uploaded = 0,
    alreadyHas = 0,
    noFile = 0,
    failed = 0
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
      try {
        const asset = await client.assets.upload("image", createReadStream(cab.localImagePath), {
          filename: basename(cab.localImagePath),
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
  console.log(
    `\nUploaded: ${uploaded}  alreadyHas: ${alreadyHas}  noFile: ${noFile}  failed: ${failed}`,
  )
}

async function main() {
  if (doDownload) await downloadPhase()
  if (doUpload) await uploadPhase()
}
main().catch((err) => {
  console.error(err)
  process.exit(1)
})
