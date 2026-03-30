/**
 * Gallery Image Download + Upload to Sanity
 *
 * Discovers gallery/cabin images from scraped data, downloads to temp dir,
 * uploads to Sanity, and patches documents. Processes in batches of 10
 * with disk cleanup between batches to manage disk space.
 *
 * Resume-safe via gallery-manifest.json. Deduplicates against existing
 * image-manifest.json (read-only — never writes to it).
 *
 * Usage:
 *   pnpm exec tsx scripts/download-gallery-images.ts --dry-run
 *   pnpm exec tsx scripts/download-gallery-images.ts --download
 *   pnpm exec tsx scripts/download-gallery-images.ts --upload
 *   pnpm exec tsx scripts/download-gallery-images.ts --patch
 *   pnpm exec tsx scripts/download-gallery-images.ts              # all 3 phases
 *   pnpm exec tsx scripts/download-gallery-images.ts --batch-size 5
 *   pnpm exec tsx scripts/download-gallery-images.ts --type cruise
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { extname, resolve } from "node:path"
import { createClient } from "next-sanity"
import { pipeline } from "node:stream/promises"

// --- CLI args ---

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const doDownload = args.includes("--download") || (!args.some((a) => a.startsWith("--") && !a.startsWith("--batch") && !a.startsWith("--type") && !a.startsWith("--dataset")))
const doUpload = args.includes("--upload") || doDownload === false && !args.includes("--patch") ? false : !args.includes("--download")
const doPatch = args.includes("--patch") || (!args.includes("--download") && !args.includes("--upload") && !dryRun)
const phaseDownload = args.includes("--download") || (!args.includes("--upload") && !args.includes("--patch") && !dryRun)
const phaseUpload = args.includes("--upload") || (!args.includes("--download") && !args.includes("--patch") && !dryRun)
const phasePatch = args.includes("--patch") || (!args.includes("--download") && !args.includes("--upload") && !dryRun)

const batchIdx = args.indexOf("--batch-size")
const BATCH_SIZE = batchIdx >= 0 ? Number.parseInt(args[batchIdx + 1]) : 30
const typeIdx = args.indexOf("--type")
const typeFilter = typeIdx >= 0 ? args[typeIdx + 1] : undefined
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"

// --- Paths ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const IMG_DIR = resolve(OUT_DIR, "gallery-images")
const MANIFEST_PATH = resolve(OUT_DIR, "gallery-manifest.json")
const EXISTING_MANIFEST_PATH = resolve(OUT_DIR, "image-manifest.json")
const SCRAPED_CRUISES = resolve(OUT_DIR, "scraped-cruises-full.json")
const SCRAPED_TOURS = resolve(OUT_DIR, "scraped-tours-full.json")
const CABIN_TYPES = resolve(OUT_DIR, "indochina-cabin-types.json")

mkdirSync(IMG_DIR, { recursive: true })

// --- Sanity client ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const apiToken = process.env.SANITY_API_TOKEN

if (!projectId || !apiToken) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_TOKEN")
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  useCdn: false,
  token: apiToken,
})

// --- Types ---

// biome-ignore lint/suspicious/noExplicitAny: scraped JSON
type ScrapedDoc = Record<string, any>

interface GalleryJob {
  slug: string
  docType: "cruise" | "tour"
  role: "gallery" | "cabin"
  cabinName?: string
  url: string
  localPath?: string
  sanityAssetId?: string
  status: "pending" | "downloaded" | "uploaded" | "patched" | "failed"
}

interface Manifest {
  updatedAt: string
  jobs: GalleryJob[]
}

// --- Helpers ---

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function loadManifest(): Manifest {
  if (!existsSync(MANIFEST_PATH)) return { updatedAt: "", jobs: [] }
  return JSON.parse(readFileSync(MANIFEST_PATH, "utf-8"))
}

function saveManifest(manifest: Manifest): void {
  manifest.updatedAt = new Date().toISOString()
  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2))
}

function getExistingUrls(): Set<string> {
  const set = new Set<string>()
  if (!existsSync(EXISTING_MANIFEST_PATH)) return set
  const data = JSON.parse(readFileSync(EXISTING_MANIFEST_PATH, "utf-8"))
  const entries = Array.isArray(data) ? data : data.images || data.entries || Object.values(data)
  for (const e of entries) {
    if (typeof e === "object" && e.url) set.add(e.url)
  }
  return set
}

function sanitizeFilename(slug: string, role: string, idx: number, url: string): string {
  let ext = ".jpg"
  try {
    ext = extname(new URL(url).pathname).split("?")[0] || ".jpg"
  } catch {
    // keep default
  }
  return `${slug}-${role}-${idx}${ext}`
}

async function downloadImage(url: string, dest: string): Promise<boolean> {
  if (existsSync(dest)) return true
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
    if (!res.ok || !res.body) return false
    const contentType = res.headers.get("content-type") || ""
    if (!contentType.includes("image")) return false
    // biome-ignore lint/suspicious/noExplicitAny: Node stream compat
    await pipeline(res.body as any, createWriteStream(dest))
    return true
  } catch {
    return false
  }
}

// --- Job discovery ---

function discoverJobs(): GalleryJob[] {
  const existingUrls = getExistingUrls()
  const jobs: GalleryJob[] = []
  const seenUrls = new Set<string>()

  const addJob = (job: GalleryJob) => {
    if (existingUrls.has(job.url) || seenUrls.has(job.url)) return
    seenUrls.add(job.url)
    jobs.push(job)
  }

  // --- Cruise gallery images from scraped data ---
  if (!typeFilter || typeFilter === "cruise") {
    if (existsSync(SCRAPED_CRUISES)) {
      const data = JSON.parse(readFileSync(SCRAPED_CRUISES, "utf-8"))
      const cruises: ScrapedDoc[] = data.cruises || data
      for (const cruise of cruises) {
        if (!cruise.slug) continue
        const images = (cruise.images || []) as string[]
        // Cap gallery at 12 per cruise
        for (let i = 0; i < Math.min(images.length, 12); i++) {
          addJob({
            slug: cruise.slug,
            docType: "cruise",
            role: "gallery",
            url: images[i],
            status: "pending",
          })
        }
        // Cabin images from scraped cruise data
        const cabins = (cruise.cabinTypes || []) as ScrapedDoc[]
        for (const cabin of cabins) {
          const cabinImages = (cabin.images || []) as string[]
          for (let i = 0; i < Math.min(cabinImages.length, 4); i++) {
            addJob({
              slug: cruise.slug,
              docType: "cruise",
              role: "cabin",
              cabinName: cabin.name || undefined,
              url: cabinImages[i],
              status: "pending",
            })
          }
        }
      }
    }

    // Cabin images from LLM extraction (indochina-cabin-types.json)
    if (existsSync(CABIN_TYPES)) {
      const data = JSON.parse(readFileSync(CABIN_TYPES, "utf-8"))
      const results = data.results || []
      for (const r of results) {
        if (!r.slug || !r.cabinTypes) continue
        for (const cabin of r.cabinTypes as ScrapedDoc[]) {
          const urls = (cabin.imageUrls || []) as string[]
          for (let i = 0; i < Math.min(urls.length, 4); i++) {
            addJob({
              slug: r.slug,
              docType: "cruise",
              role: "cabin",
              cabinName: cabin.name || undefined,
              url: urls[i],
              status: "pending",
            })
          }
        }
      }
    }
  }

  // --- Tour gallery images ---
  if (!typeFilter || typeFilter === "tour") {
    if (existsSync(SCRAPED_TOURS)) {
      const data = JSON.parse(readFileSync(SCRAPED_TOURS, "utf-8"))
      const tours: ScrapedDoc[] = data.tours || data
      for (const tour of tours) {
        if (!tour.slug) continue
        const images = (tour.images || []) as string[]
        // Cap gallery at 8 per tour
        for (let i = 0; i < Math.min(images.length, 8); i++) {
          addJob({
            slug: tour.slug,
            docType: "tour",
            role: "gallery",
            url: images[i],
            status: "pending",
          })
        }
      }
    }
  }

  return jobs
}

// --- Phase 1: Download ---

async function downloadPhase(manifest: Manifest): Promise<void> {
  const pending = manifest.jobs.filter((j) => j.status === "pending")
  console.log(`\n=== Download Phase ===`)
  console.log(`Pending: ${pending.length}, Batch size: ${BATCH_SIZE}\n`)

  let downloaded = 0
  let failed = 0

  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = pending.slice(i, i + BATCH_SIZE)
    console.log(`  Batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} images)...`)

    // Download batch concurrently (5 at a time within each batch)
    for (let j = 0; j < batch.length; j += 5) {
      const chunk = batch.slice(j, j + 5)
      const results = await Promise.all(
        chunk.map(async (job) => {
          const filename = sanitizeFilename(job.slug, job.role, manifest.jobs.indexOf(job), job.url)
          const localPath = resolve(IMG_DIR, filename)
          const ok = await downloadImage(job.url, localPath)
          if (ok) {
            job.localPath = localPath
            job.status = "downloaded"
            downloaded++
          } else {
            job.status = "failed"
            failed++
          }
          return ok
        }),
      )
    }

    saveManifest(manifest)
    process.stdout.write(`    ✓ ${downloaded} downloaded, ${failed} failed\n`)
  }

  console.log(`\nDownload complete: ${downloaded} succeeded, ${failed} failed`)
}

// --- Phase 2: Upload ---

async function uploadPhase(manifest: Manifest): Promise<void> {
  const ready = manifest.jobs.filter((j) => j.status === "downloaded" && j.localPath)
  console.log(`\n=== Upload Phase ===`)
  console.log(`Ready to upload: ${ready.length}\n`)

  let uploaded = 0
  let failed = 0

  for (let i = 0; i < ready.length; i += BATCH_SIZE) {
    const batch = ready.slice(i, i + BATCH_SIZE)
    console.log(`  Batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} images)...`)

    for (const job of batch) {
      try {
        const filename = job.localPath!.split("/").pop()!
        const asset = await client.assets.upload("image", createReadStream(job.localPath!), {
          filename,
        })
        job.sanityAssetId = asset._id
        job.status = "uploaded"
        uploaded++

        // Delete local file to free disk space
        try {
          rmSync(job.localPath!)
          job.localPath = undefined
        } catch {
          // non-critical
        }
      } catch {
        job.status = "failed"
        failed++
      }
      await delay(200)
    }

    saveManifest(manifest)
    console.log(`    ✓ ${uploaded} uploaded, ${failed} failed (${ready.length - uploaded - failed} remaining)`)
  }

  console.log(`\nUpload complete: ${uploaded} succeeded, ${failed} failed`)
}

// --- Phase 3: Patch ---

async function patchPhase(manifest: Manifest): Promise<void> {
  const ready = manifest.jobs.filter((j) => j.status === "uploaded" && j.sanityAssetId)
  console.log(`\n=== Patch Phase ===`)
  console.log(`Ready to patch: ${ready.length}\n`)

  // Group by slug + docType
  const groups = new Map<string, GalleryJob[]>()
  for (const job of ready) {
    const key = `${job.docType}:${job.slug}`
    const arr = groups.get(key) || []
    arr.push(job)
    groups.set(key, arr)
  }

  let patched = 0
  let failed = 0

  for (const [key, jobs] of groups) {
    const [docType, slug] = key.split(":")
    const galleryJobs = jobs.filter((j) => j.role === "gallery")
    const cabinJobs = jobs.filter((j) => j.role === "cabin")

    // Find Sanity parent doc ID
    const parentType = docType === "cruise" ? "cruise" : "tour"
    const parents = await client.fetch<{ _id: string }[]>(
      `*[_type == $type && slug.current == $slug && !(_id in path("drafts.**"))]{_id}`,
      { type: parentType, slug },
    )

    if (parents.length === 0) {
      console.log(`  SKIP ${slug}: no Sanity doc found`)
      for (const j of jobs) j.status = "failed"
      failed += jobs.length
      continue
    }

    const parentId = parents[0]._id

    // Patch gallery images on parent doc
    if (galleryJobs.length > 0) {
      const galleryRefs = galleryJobs.map((j, idx) => ({
        _type: "image" as const,
        _key: `gallery-${idx}`,
        asset: { _type: "reference" as const, _ref: j.sanityAssetId! },
      }))

      try {
        await client.patch(parentId).set({ gallery: galleryRefs }).commit()
        for (const j of galleryJobs) {
          j.status = "patched"
          patched++
        }
        console.log(`  ✓ ${slug}: ${galleryJobs.length} gallery images`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.log(`  ✗ ${slug} gallery: ${msg.slice(0, 80)}`)
        for (const j of galleryJobs) j.status = "failed"
        failed += galleryJobs.length
      }
    }

    // Patch cabin images on translation doc
    if (cabinJobs.length > 0 && docType === "cruise") {
      const trans = await client.fetch<{ _id: string; cabinTypes: { name: string }[] } | null>(
        `*[_type == "cruiseTranslation" && cruise._ref == $parentId && language == "en"][0]{_id, cabinTypes}`,
        { parentId },
      )

      if (trans?.cabinTypes) {
        const updatedCabins = [...trans.cabinTypes]
        let cabinPatched = 0

        for (const job of cabinJobs) {
          if (!job.cabinName) continue
          const idx = updatedCabins.findIndex(
            (c) => c.name?.toLowerCase() === job.cabinName?.toLowerCase(),
          )
          if (idx >= 0) {
            // biome-ignore lint/suspicious/noExplicitAny: dynamic patch
            ;(updatedCabins[idx] as any).image = {
              _type: "image",
              asset: { _type: "reference", _ref: job.sanityAssetId },
            }
            job.status = "patched"
            patched++
            cabinPatched++
          } else {
            job.status = "failed"
            failed++
          }
        }

        if (cabinPatched > 0) {
          try {
            await client.patch(trans._id).set({ cabinTypes: updatedCabins }).commit()
            console.log(`  ✓ ${slug}: ${cabinPatched} cabin images`)
          } catch {
            console.log(`  ✗ ${slug} cabin patch failed`)
          }
        }
      }
    }

    saveManifest(manifest)
  }

  console.log(`\nPatch complete: ${patched} succeeded, ${failed} failed`)
}

// --- Main ---

async function main() {
  console.log("=== Gallery Image Pipeline ===")
  console.log(`Dataset: ${dataset}`)
  console.log(`Batch size: ${BATCH_SIZE}`)
  if (typeFilter) console.log(`Filter: ${typeFilter}`)
  if (dryRun) console.log("Mode: DRY RUN")
  console.log()

  // Load or create manifest
  let manifest = loadManifest()

  if (manifest.jobs.length === 0 || dryRun) {
    // Discover jobs
    console.log("Discovering gallery images...")
    const jobs = discoverJobs()

    if (dryRun) {
      const cruiseGallery = jobs.filter((j) => j.docType === "cruise" && j.role === "gallery")
      const cruiseCabin = jobs.filter((j) => j.docType === "cruise" && j.role === "cabin")
      const tourGallery = jobs.filter((j) => j.docType === "tour" && j.role === "gallery")

      console.log(`\n--- Job Discovery ---`)
      console.log(`Cruise gallery: ${cruiseGallery.length}`)
      console.log(`Cruise cabin:   ${cruiseCabin.length}`)
      console.log(`Tour gallery:   ${tourGallery.length}`)
      console.log(`Total:          ${jobs.length}`)
      console.log(`\nDeduped against existing manifest (${getExistingUrls().size} URLs)`)

      // Unique slugs
      const cruiseSlugs = new Set(jobs.filter((j) => j.docType === "cruise").map((j) => j.slug))
      const tourSlugs = new Set(jobs.filter((j) => j.docType === "tour").map((j) => j.slug))
      console.log(`Unique cruises: ${cruiseSlugs.size}`)
      console.log(`Unique tours:   ${tourSlugs.size}`)
      return
    }

    // Merge new jobs with existing (preserve already-processed)
    const existingUrls = new Set(manifest.jobs.map((j) => j.url))
    const newJobs = jobs.filter((j) => !existingUrls.has(j.url))
    manifest.jobs.push(...newJobs)
    saveManifest(manifest)
    console.log(`Added ${newJobs.length} new jobs (${manifest.jobs.length} total)`)
  }

  // Status summary
  const byStatus = new Map<string, number>()
  for (const j of manifest.jobs) byStatus.set(j.status, (byStatus.get(j.status) || 0) + 1)
  console.log(`\nManifest: ${Array.from(byStatus.entries()).map(([k, v]) => `${k}=${v}`).join(", ")}`)

  if (phaseDownload) await downloadPhase(manifest)
  if (phaseUpload) await uploadPhase(manifest)
  if (phasePatch) await patchPhase(manifest)

  // Final summary
  const final = new Map<string, number>()
  for (const j of manifest.jobs) final.set(j.status, (final.get(j.status) || 0) + 1)
  console.log(`\n=== Final Status ===`)
  for (const [status, count] of final) console.log(`  ${status}: ${count}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
