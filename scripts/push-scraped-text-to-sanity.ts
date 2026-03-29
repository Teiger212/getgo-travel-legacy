/**
 * Push scraped text data (highlights, includes, excludes, itinerary, price)
 * into Sanity tour documents. Only fills empty fields — never overwrites existing data.
 *
 * Usage:
 *   pnpm exec tsx scripts/push-scraped-text-to-sanity.ts --dry-run
 *   pnpm exec tsx scripts/push-scraped-text-to-sanity.ts
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { readFileSync } from "fs"
import { resolve } from "path"
import { createClient } from "next-sanity"

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2024-01-01",
  useCdn: false,
  token: process.env.SANITY_API_TOKEN!,
})

const dryRun = process.argv.includes("--dry-run")

interface ScrapedTour {
  slug: string
  parsed: {
    description: string
    highlights: string[]
    includes: string[]
    excludes: string[]
    itinerary: { day: string; title: string; description: string }[]
    price: string | null
  }
}

async function main() {
  console.log(`Mode: ${dryRun ? "DRY RUN" : "LIVE"}\n`)

  const scraped: ScrapedTour[] = JSON.parse(
    readFileSync(resolve(__dirname, "output/rescrape-results.json"), "utf-8"),
  )
  const scrapedMap = new Map(scraped.map((s) => [s.slug, s]))

  // Fetch all tours with their English translation data
  const tours = await client.fetch<any[]>(`*[_type == "tour"]{
    _id, "slug": slug.current, price, durationDays,
    "enTrans": *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0]{
      _id, highlights, includes, excludes, itinerary
    }
  }`)

  console.log(`Sanity tours: ${tours.length}`)
  console.log(`Scraped tours: ${scraped.length}\n`)

  let updatedParent = 0
  let updatedTrans = 0
  let skipped = 0

  for (const tour of tours) {
    const s = scrapedMap.get(tour.slug)
    if (!s) { skipped++; continue }

    const enTrans = tour.enTrans
    if (!enTrans?._id) { skipped++; continue }

    // Build translation patch — only fill empty fields
    const transPatch: Record<string, any> = {}

    if ((!enTrans.highlights || enTrans.highlights.length === 0) && s.parsed.highlights.length > 0) {
      transPatch.highlights = s.parsed.highlights
    }

    if ((!enTrans.includes || enTrans.includes.length === 0) && s.parsed.includes.length > 0) {
      transPatch.includes = s.parsed.includes
    }

    if ((!enTrans.excludes || enTrans.excludes.length === 0) && s.parsed.excludes.length > 0) {
      transPatch.excludes = s.parsed.excludes
    }

    if ((!enTrans.itinerary || enTrans.itinerary.length === 0) && s.parsed.itinerary.length > 0) {
      transPatch.itinerary = s.parsed.itinerary.map((entry, idx) => ({
        _type: "object",
        _key: `itin-${idx}`,
        dayNumber: idx + 1,
        title: `${entry.day}: ${entry.title}`,
        description: entry.description,
      }))
    }

    // Build parent patch — only fill empty price
    const parentPatch: Record<string, any> = {}
    if (!tour.price && s.parsed.price) {
      const priceNum = parseInt(s.parsed.price, 10)
      if (priceNum > 0 && priceNum < 50000) {
        parentPatch.price = priceNum
      }
    }

    // Apply patches
    const transFields = Object.keys(transPatch)
    const parentFields = Object.keys(parentPatch)

    if (transFields.length === 0 && parentFields.length === 0) {
      skipped++
      continue
    }

    if (dryRun) {
      console.log(`${tour.slug}: trans=[${transFields.join(",")}] parent=[${parentFields.join(",")}]`)
    } else {
      if (transFields.length > 0) {
        await client.patch(enTrans._id).set(transPatch).commit()
        updatedTrans++
      }
      if (parentFields.length > 0) {
        await client.patch(tour._id).set(parentPatch).commit()
        updatedParent++
      }

      if ((updatedTrans + updatedParent) % 50 === 0) {
        console.log(`  Progress: ${updatedTrans} translations, ${updatedParent} parents...`)
      }
    }

    await new Promise((r) => setTimeout(r, 100))
  }

  console.log(`\n-- Done --`)
  console.log(`  Translations updated: ${updatedTrans}`)
  console.log(`  Parents updated (price): ${updatedParent}`)
  console.log(`  Skipped (no new data): ${skipped}`)
  if (dryRun) console.log(`  (dry run — no changes made)`)
}

main().catch(console.error)
