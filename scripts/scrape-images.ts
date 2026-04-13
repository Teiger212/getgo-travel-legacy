/**
 * Extract main images and gallery images for tours and cruises using Playwright.
 * Also extracts cabin type images for cruises.
 *
 * Site layouts:
 *
 * indochinatodaytravel.com (tours):
 *   - Main image: first large img in product content (not logo/icon)
 *   - Gallery: product image gallery slider
 *
 * vietnamescapetours.com (tours):
 *   - Main image: first img[src*="suppliers/slides"] or img[src*="tours/slides"]
 *   - Gallery: all such images
 *
 * vietnamescapetours.com (cruises):
 *   - Main image: first img[src*="suppliers/slides"]
 *   - Gallery: all img[src*="suppliers/slides"]
 *   - Cabin images: img[src*="rooms/slides"] paired with cabin name from parent
 *
 * Output: scripts/output/scraped-images.json
 *
 * Usage: pnpm exec tsx scripts/scrape-images.ts
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { existsSync, readFileSync, writeFileSync } from "fs"
import { resolve } from "path"
import { chromium } from "@playwright/test"
import { createClient } from "next-sanity"

const outDir = resolve(__dirname, "output")
const outPath = resolve(outDir, "scraped-images.json")

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2024-01-01",
  useCdn: false,
  token: process.env.SANITY_API_TOKEN,
})

interface ImageResult {
  slug: string
  type: "tour" | "cruise"
  source: string
  sourceUrl: string
  mainImage: string | null
  gallery: string[]
  cabinImages: { name: string; image: string }[]
}

async function main() {
  // Load existing results for resume
  let existing: ImageResult[] = []
  if (existsSync(outPath)) {
    existing = JSON.parse(readFileSync(outPath, "utf-8"))
    console.log(`Resuming — ${existing.length} already done`)
  }
  const doneSet = new Set(existing.map((r) => r.slug))

  // Get tours that need images
  const tourResults = JSON.parse(readFileSync(resolve(outDir, "rescrape-results.json"), "utf-8"))
  const tourWork = tourResults
    .filter((r: any) => r.sourceUrl && !doneSet.has(r.slug))
    .map((r: any) => ({ slug: r.slug, type: "tour" as const, source: r.source, sourceUrl: r.sourceUrl }))

  // Get cruises that need images
  const cruiseData = JSON.parse(readFileSync(resolve(outDir, "scraped-cruises-full.json"), "utf-8"))
  const cruises = cruiseData.cruises || cruiseData
  const cruiseWork = cruises
    .filter((c: any) => c.sourceUrl && !doneSet.has(c.slug))
    .map((c: any) => ({ slug: c.slug, type: "cruise" as const, source: "vietnamescape", sourceUrl: c.sourceUrl }))

  const allWork = [...cruiseWork, ...tourWork] // cruises first (fewer, want cabin images)
  console.log(`Tours: ${tourWork.length}, Cruises: ${cruiseWork.length}, Total: ${allWork.length}\n`)

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
  })

  const results = [...existing]
  let processed = 0

  for (let i = 0; i < allWork.length; i++) {
    const w = allWork[i]
    const pct = `[${i + 1}/${allWork.length}]`

    try {
      const page = await context.newPage()
      await page.goto(w.sourceUrl, { waitUntil: "domcontentloaded", timeout: 15000 })
      await page.waitForTimeout(800)

      let result: ImageResult

      if (w.source === "indochina") {
        result = await page.evaluate((slug: string) => {
          const r: any = { slug, type: "tour", source: "indochina", sourceUrl: location.href, mainImage: null, gallery: [], cabinImages: [] }

          // Product gallery images
          const galleryImgs = document.querySelectorAll(".woocommerce-product-gallery img, .product-images img, .entry-content img")
          const seen = new Set()
          for (const img of galleryImgs) {
            const src = (img as HTMLImageElement).src || (img as HTMLImageElement).dataset.src || ""
            if (!src || src.includes("67-1.png") || src.includes("logo") || src.includes("icon") || src.includes("s.w.org") || src.includes("gravatar")) continue
            if (src.includes("indochinatodaytravel.com/wp-content/uploads") && !seen.has(src)) {
              seen.add(src)
              // Prefer full-size: remove -NNNxNNN suffix
              const fullSrc = src.replace(/-\d+x\d+\./, ".")
              r.gallery.push(fullSrc)
            }
          }
          if (r.gallery.length > 0) r.mainImage = r.gallery[0]
          return r
        }, w.slug)
      } else if (w.type === "cruise") {
        result = await page.evaluate((slug: string) => {
          const r: any = { slug, type: "cruise", source: "vietnamescape", sourceUrl: location.href, mainImage: null, gallery: [], cabinImages: [] }

          // Main gallery: supplier slides
          const seen = new Set()
          const galleryImgs = document.querySelectorAll('img[src*="suppliers/slides"], img[src*="tours/slides"]')
          for (const img of galleryImgs) {
            const src = (img as HTMLImageElement).src
            if (src && !seen.has(src)) {
              seen.add(src)
              r.gallery.push(src)
            }
          }
          if (r.gallery.length > 0) r.mainImage = r.gallery[0]

          // Cabin images: rooms/slides paired with cabin names
          const roomContainer = document.querySelector(".room-cruise, .content-room")
          if (roomContainer) {
            const roomImgs = roomContainer.querySelectorAll('img[src*="rooms/slides"]')
            const cabinSeen = new Set()
            for (const img of roomImgs) {
              const src = (img as HTMLImageElement).src
              if (!src || cabinSeen.has(src)) continue
              cabinSeen.add(src)
              // Extract cabin name from filename: "deluxe-balcony-Rt5i.jpg" -> "Deluxe Balcony"
              const match = src.match(/\/([^/]+)-[A-Za-z0-9]{4}\.\w+$/)
              const name = match ? match[1].replace(/-/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) : "Unknown"
              r.cabinImages.push({ name, image: src })
            }
          }

          return r
        }, w.slug)
      } else {
        // vietnamescape tour
        result = await page.evaluate((slug: string) => {
          const r: any = { slug, type: "tour", source: "vietnamescape", sourceUrl: location.href, mainImage: null, gallery: [], cabinImages: [] }
          const seen = new Set()
          const imgs = document.querySelectorAll('img[src*="suppliers/slides"], img[src*="tours/slides"]')
          for (const img of imgs) {
            const src = (img as HTMLImageElement).src
            if (src && !seen.has(src)) { seen.add(src); r.gallery.push(src) }
          }
          if (r.gallery.length > 0) r.mainImage = r.gallery[0]
          return r
        }, w.slug)
      }

      await page.close()

      const cabinStr = result.cabinImages.length > 0 ? `, ${result.cabinImages.length} cabins` : ""
      console.log(`${pct} ${w.slug} [${w.type}] — ${result.gallery.length} imgs${cabinStr}${result.mainImage ? "" : " NO MAIN"}`)

      results.push(result)
      processed++

    } catch (err: any) {
      console.log(`${pct} ${w.slug} [${w.type}] — FAILED: ${err.message.slice(0, 60)}`)
      results.push({ slug: w.slug, type: w.type, source: w.source, sourceUrl: w.sourceUrl, mainImage: null, gallery: [], cabinImages: [] })
    }

    // Save every 20
    if (processed % 20 === 0) {
      writeFileSync(outPath, JSON.stringify(results, null, 2))
    }

    await new Promise((r) => setTimeout(r, 300 + Math.random() * 500))
  }

  await browser.close()
  writeFileSync(outPath, JSON.stringify(results, null, 2))

  // Stats
  const tours = results.filter((r) => r.type === "tour")
  const cruis = results.filter((r) => r.type === "cruise")
  console.log(`\n-- Results --`)
  console.log(`  Tours: ${tours.filter((r) => r.mainImage).length}/${tours.length} with main image`)
  console.log(`  Cruises: ${cruis.filter((r) => r.mainImage).length}/${cruis.length} with main image`)
  console.log(`  Cruises with cabin images: ${cruis.filter((r) => r.cabinImages.length > 0).length}`)
  console.log(`  Saved to ${outPath}`)
}

main().catch(console.error)
