/**
 * Batch download images and upload to Sanity.
 *
 * Phase 1: Download images to local disk (scripts/output/images/)
 * Phase 2: Upload to Sanity and patch documents with asset references
 *
 * Usage:
 *   pnpm exec tsx scripts/download-and-upload-images.ts --download   # Phase 1 only
 *   pnpm exec tsx scripts/download-and-upload-images.ts --upload     # Phase 2 only
 *   pnpm exec tsx scripts/download-and-upload-images.ts              # Both phases
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "fs"
import { basename, extname, resolve } from "path"
import { createClient } from "next-sanity"
import { pipeline } from "stream/promises"
import { createWriteStream } from "fs"

const outDir = resolve(__dirname, "output")
const imgDir = resolve(outDir, "images")
const manifestPath = resolve(outDir, "image-manifest.json")

mkdirSync(imgDir, { recursive: true })

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2024-01-01",
  useCdn: false,
  token: process.env.SANITY_API_TOKEN!,
})

const MAX_GALLERY = 8
const CONCURRENCY = 5

interface ImageJob {
  slug: string
  type: "tour" | "cruise"
  role: "main" | "gallery" | "cabin"
  cabinName?: string
  url: string
  localPath?: string
  sanityAssetId?: string
}

// ── Phase 1: Download ──────────────────────────────────────────────────

async function downloadImage(url: string, dest: string): Promise<boolean> {
  if (existsSync(dest)) return true // already downloaded
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) })
    if (!res.ok || !res.body) return false
    const contentType = res.headers.get("content-type") || ""
    if (!contentType.includes("image")) return false
    await pipeline(res.body as any, createWriteStream(dest))
    return true
  } catch {
    return false
  }
}

function sanitizeFilename(slug: string, role: string, idx: number, url: string): string {
  const ext = extname(new URL(url).pathname).split("?")[0] || ".jpg"
  if (role === "main") return `${slug}-main${ext}`
  if (role === "cabin") return `${slug}-cabin-${idx}${ext}`
  return `${slug}-gallery-${idx}${ext}`
}

async function downloadPhase(jobs: ImageJob[]) {
  console.log(`\nDownloading ${jobs.length} images (concurrency: ${CONCURRENCY})...\n`)

  let done = 0
  let failed = 0

  // Process in batches
  for (let i = 0; i < jobs.length; i += CONCURRENCY) {
    const batch = jobs.slice(i, i + CONCURRENCY)
    const results = await Promise.all(
      batch.map(async (job) => {
        const filename = sanitizeFilename(job.slug, job.role, jobs.filter((j) => j.slug === job.slug && j.role === job.role).indexOf(job), job.url)
        const dest = resolve(imgDir, filename)
        job.localPath = dest
        const ok = await downloadImage(job.url, dest)
        return ok
      }),
    )

    for (const ok of results) {
      if (ok) done++
      else failed++
    }

    if ((i + CONCURRENCY) % 100 === 0 || i + CONCURRENCY >= jobs.length) {
      console.log(`  ${done + failed}/${jobs.length} — ${done} ok, ${failed} failed`)
    }
  }

  console.log(`\nDownload complete: ${done} ok, ${failed} failed`)
}

// ── Phase 2: Upload to Sanity ──────────────────────────────────────────

async function uploadToSanity(localPath: string, filename: string): Promise<string | null> {
  try {
    const asset = await client.assets.upload("image", createReadStream(localPath), { filename })
    return asset._id
  } catch (err: any) {
    console.error(`  Upload failed for ${filename}: ${err.message?.slice(0, 60)}`)
    return null
  }
}

async function uploadPhase(jobs: ImageJob[]) {
  const toUpload = jobs.filter((j) => j.localPath && existsSync(j.localPath) && !j.sanityAssetId)
  console.log(`\nUploading ${toUpload.length} images to Sanity...\n`)

  let done = 0
  let failed = 0

  for (let i = 0; i < toUpload.length; i++) {
    const job = toUpload[i]
    const filename = basename(job.localPath!)
    const assetId = await uploadToSanity(job.localPath!, filename)

    if (assetId) {
      job.sanityAssetId = assetId
      done++
    } else {
      failed++
    }

    if ((i + 1) % 50 === 0 || i + 1 === toUpload.length) {
      console.log(`  ${i + 1}/${toUpload.length} — ${done} ok, ${failed} failed`)
      // Save manifest periodically
      writeFileSync(manifestPath, JSON.stringify(jobs, null, 2))
    }

    // Small delay to not overwhelm Sanity API
    await new Promise((r) => setTimeout(r, 200))
  }

  console.log(`\nUpload complete: ${done} ok, ${failed} failed`)
}

// ── Phase 3: Patch Sanity documents ────────────────────────────────────

async function patchPhase(jobs: ImageJob[]) {
  // Group by slug
  const bySlug = new Map<string, ImageJob[]>()
  for (const j of jobs) {
    if (!j.sanityAssetId) continue
    const list = bySlug.get(j.slug) || []
    list.push(j)
    bySlug.set(j.slug, list)
  }

  console.log(`\nPatching ${bySlug.size} documents in Sanity...\n`)

  // Fetch all tour and cruise IDs
  const tourDocs = await client.fetch<{ _id: string; slug: string }[]>(`*[_type == "tour"]{ _id, "slug": slug.current }`)
  const cruiseDocs = await client.fetch<{ _id: string; slug: string }[]>(`*[_type == "cruise"]{ _id, "slug": slug.current }`)
  const slugToId = new Map<string, string>()
  for (const d of [...tourDocs, ...cruiseDocs]) {
    if (d.slug) slugToId.set(d.slug, d._id)
  }

  let patched = 0
  for (const [slug, slugJobs] of bySlug) {
    const docId = slugToId.get(slug)
    if (!docId) {
      console.log(`  ${slug} — no Sanity doc found, skipping`)
      continue
    }

    const mainJob = slugJobs.find((j) => j.role === "main")
    const galleryJobs = slugJobs.filter((j) => j.role === "gallery" && j.sanityAssetId !== mainJob?.sanityAssetId)
    const cabinJobs = slugJobs.filter((j) => j.role === "cabin")

    const patch = client.patch(docId)

    if (mainJob?.sanityAssetId) {
      patch.set({
        mainImage: {
          _type: "image",
          asset: { _type: "reference", _ref: mainJob.sanityAssetId },
        },
      })
    }

    if (galleryJobs.length > 0) {
      patch.set({
        gallery: galleryJobs.map((j, idx) => ({
          _type: "image",
          _key: `gallery-${idx}`,
          asset: { _type: "reference", _ref: j.sanityAssetId },
        })),
      })
    }

    try {
      await patch.commit()
      patched++
      if (patched % 20 === 0) console.log(`  Patched ${patched}...`)
    } catch (err: any) {
      console.log(`  ${slug} — patch failed: ${err.message?.slice(0, 60)}`)
    }

    await new Promise((r) => setTimeout(r, 100))
  }

  console.log(`\nPatched ${patched} documents`)
}

// ── Build job list ─────────────────────────────────────────────────────

function buildJobs(): ImageJob[] {
  const imageData = JSON.parse(readFileSync(resolve(outDir, "scraped-images.json"), "utf-8"))
  const jobs: ImageJob[] = []

  for (const entry of imageData) {
    if (!entry.mainImage) continue

    // Main image
    jobs.push({ slug: entry.slug, type: entry.type, role: "main", url: entry.mainImage })

    // Gallery (deduplicated, capped)
    const seen = new Set([entry.mainImage])
    let galleryCount = 0
    for (const url of entry.gallery) {
      if (seen.has(url) || galleryCount >= MAX_GALLERY) continue
      seen.add(url)
      galleryCount++
      jobs.push({ slug: entry.slug, type: entry.type, role: "gallery", url })
    }

    // Cabin images
    if (entry.cabinImages) {
      for (const cabin of entry.cabinImages) {
        if (cabin.image && !seen.has(cabin.image)) {
          seen.add(cabin.image)
          jobs.push({ slug: entry.slug, type: entry.type, role: "cabin", cabinName: cabin.name, url: cabin.image })
        }
      }
    }
  }

  return jobs
}

// ── Main ───────────────────────────────────────────────────────────────

async function main() {
  const doDownload = process.argv.includes("--download") || !process.argv.includes("--upload")
  const doUpload = process.argv.includes("--upload") || !process.argv.includes("--download")

  // Load or build manifest
  let jobs: ImageJob[]
  if (existsSync(manifestPath) && !process.argv.includes("--rebuild")) {
    jobs = JSON.parse(readFileSync(manifestPath, "utf-8"))
    console.log(`Loaded manifest: ${jobs.length} jobs`)
  } else {
    jobs = buildJobs()
    writeFileSync(manifestPath, JSON.stringify(jobs, null, 2))
    console.log(`Built manifest: ${jobs.length} jobs`)
  }

  const mainCount = jobs.filter((j) => j.role === "main").length
  const galleryCount = jobs.filter((j) => j.role === "gallery").length
  const cabinCount = jobs.filter((j) => j.role === "cabin").length
  console.log(`  Main: ${mainCount}, Gallery: ${galleryCount}, Cabin: ${cabinCount}`)

  if (doDownload) await downloadPhase(jobs)

  // Save manifest after download
  writeFileSync(manifestPath, JSON.stringify(jobs, null, 2))

  if (doUpload) {
    await uploadPhase(jobs)
    writeFileSync(manifestPath, JSON.stringify(jobs, null, 2))
    await patchPhase(jobs)
  }

  writeFileSync(manifestPath, JSON.stringify(jobs, null, 2))
  console.log(`\nDone. Manifest saved to ${manifestPath}`)
}

main().catch(console.error)
