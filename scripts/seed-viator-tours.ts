/**
 * Seed script: Import ~80 Viator-sourced day tours into Sanity for all 5 locales.
 *
 * 1. Deletes existing tour-viator-* docs (preserves original 8 multi-day tours)
 * 2. Seeds EN docs with main image uploads
 * 3. Seeds vi/zh/ko/ja docs sharing the same image assets
 *
 * Usage:
 *   SANITY_API_TOKEN=<token> npx tsx scripts/seed-viator-tours.ts
 *
 * Options:
 *   --skip-images    Skip image uploads (use existing refs or leave empty)
 *   --skip-existing  Skip docs that already exist in Sanity
 *   --locale <code>  Seed only one locale (e.g., --locale en)
 *   --dry-run        Print what would be created without writing to Sanity
 */

import { createClient, type SanityAssetDocument } from "@sanity/client"
import { randomUUID } from "crypto"
import * as fs from "fs"
import * as path from "path"

// ---------------------------------------------------------------------------
// Sanity client
// ---------------------------------------------------------------------------

const SANITY_PROJECT_ID = "d5dxb0ck"
const SANITY_DATASET = "production"
const SANITY_API_VERSION = "2024-01-01"

const token = process.env.SANITY_API_TOKEN
if (!token) {
  console.error("Error: SANITY_API_TOKEN environment variable is required.")
  process.exit(1)
}

const client = createClient({
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,
  apiVersion: SANITY_API_VERSION,
  token,
  useCdn: false,
})

// ---------------------------------------------------------------------------
// CLI flags
// ---------------------------------------------------------------------------

const args = process.argv.slice(2)
const skipImages = args.includes("--skip-images")
const skipExisting = args.includes("--skip-existing")
const dryRun = args.includes("--dry-run")
const localeFlag = args.includes("--locale")
  ? args[args.indexOf("--locale") + 1]
  : null

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const LOCALES = ["en", "vi", "zh", "ko", "ja"] as const
type Locale = (typeof LOCALES)[number]

// ---------------------------------------------------------------------------
// Load data
// ---------------------------------------------------------------------------

interface ViatorTour {
  title: string
  slug: string
  price: number
  duration: string
  durationDays: number
  region: string
  city: string
  imageUrl: string | null
  description: string
  includes: string[]
  excludes: string[]
  itinerary: { stepNumber: number; title: string; description: string }[]
  rating: number
  reviewCount: number
  tourType: string
}

const toursPath = path.resolve(__dirname, "../src/data/viator-tours.ts")
// We'll import the JSON directly since tsx handles it
const toursJsonPath = path.resolve(__dirname, "../.firecrawl/viator-tours-detailed.json")
const tours: ViatorTour[] = JSON.parse(fs.readFileSync(toursJsonPath, "utf-8"))

interface TranslationEntry {
  name: string
  description: string
}

type TranslationCache = Record<string, Record<string, TranslationEntry>>

const translationsPath = path.resolve(__dirname, "viator-tour-translations.json")
function loadTranslations(): TranslationCache {
  if (fs.existsSync(translationsPath)) {
    return JSON.parse(fs.readFileSync(translationsPath, "utf-8"))
  }
  console.warn("Warning: No translations file found at", translationsPath)
  return {}
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateKey(): string {
  return randomUUID().replace(/-/g, "").slice(0, 12)
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function downloadImage(url: string): Promise<Buffer> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return Buffer.from(await res.arrayBuffer())
}

async function uploadToSanity(
  buffer: Buffer,
  filename: string
): Promise<SanityAssetDocument> {
  return client.assets.upload("image", buffer, {
    filename,
    contentType: "image/jpeg",
  })
}

// ---------------------------------------------------------------------------
// Build document
// ---------------------------------------------------------------------------

function buildTourDoc(
  tour: ViatorTour,
  locale: Locale,
  mainImageRef?: string,
  translatedName?: string,
  translatedDescription?: string
) {
  return {
    _type: "tour" as const,
    _id: `tour-viator-${tour.slug}-${locale}`,
    language: locale,
    name: translatedName ?? tour.title,
    slug: { _type: "slug" as const, current: tour.slug },
    duration: tour.duration,
    durationDays: tour.durationDays,
    price: tour.price,
    priceNote: "per person",
    rating: tour.rating,
    reviewCount: tour.reviewCount,
    description: translatedDescription ?? tour.description,
    featured: false,
    region: tour.region,
    destinations: [tour.city],
    countries: ["Vietnam"],
    tourType: tour.tourType,
    ...(tour.includes.length > 0 ? { includes: tour.includes } : {}),
    ...(tour.excludes.length > 0 ? { excludes: tour.excludes } : {}),
    ...(tour.itinerary.length > 0
      ? {
          itinerary: tour.itinerary.map((step) => ({
            _key: generateKey(),
            _type: "day",
            dayNumber: step.stepNumber,
            title: step.title,
            description: step.description,
          })),
        }
      : {}),
    ...(mainImageRef
      ? {
          mainImage: {
            _type: "image" as const,
            asset: { _type: "reference" as const, _ref: mainImageRef },
          },
        }
      : {}),
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  console.log("Seed Viator Tours")
  console.log(`  Tours to seed: ${tours.length}`)
  console.log(`  Locales: ${localeFlag || LOCALES.join(", ")}`)
  console.log(`  Skip images: ${skipImages}`)
  console.log(`  Skip existing: ${skipExisting}`)
  console.log(`  Dry run: ${dryRun}\n`)

  // Step 1: Seed EN docs with images
  const localesToSeed = localeFlag
    ? ([localeFlag] as Locale[])
    : ([...LOCALES] as Locale[])

  const imageRefs: Record<string, string> = {}
  let created = 0
  let errors = 0

  if (localesToSeed.includes("en")) {
    console.log(`\nStep 1: Seeding ${tours.length} EN tours...`)

    for (let i = 0; i < tours.length; i++) {
      const tour = tours[i]
      console.log(`\n[${i + 1}/${tours.length}] ${tour.title}`)

      // Upload main image
      let mainImageRef: string | undefined
      if (!skipImages && tour.imageUrl) {
        try {
          console.log(`  Downloading image...`)
          const buffer = await downloadImage(tour.imageUrl)
          if (!dryRun) {
            const asset = await uploadToSanity(buffer, `${tour.slug}.jpg`)
            mainImageRef = asset._id
            imageRefs[tour.slug] = mainImageRef
            console.log(`  Uploaded: ${asset._id}`)
          } else {
            console.log(`  [DRY RUN] Would upload image`)
          }
          await sleep(200)
        } catch (err) {
          console.warn(`  Warning: Image upload failed: ${err}`)
        }
      }

      const doc = buildTourDoc(tour, "en", mainImageRef)
      if (!dryRun) {
        try {
          await client.createOrReplace(doc)
          console.log(`  Created: ${doc._id} — $${tour.price} | ${tour.region}`)
          created++
        } catch (err) {
          console.error(`  FAILED: ${err}`)
          errors++
        }
      } else {
        console.log(`  [DRY RUN] Would create: ${doc._id}`)
        created++
      }
    }
  }

  // Step 2: Seed non-EN locales
  const nonENLocales = localesToSeed.filter((l) => l !== "en")
  if (nonENLocales.length > 0) {
    const translations = loadTranslations()

    console.log(
      `\nStep 3: Seeding ${nonENLocales.length} non-EN locales × ${tours.length} tours...`
    )

    for (const locale of nonENLocales) {
      console.log(`\n── Locale: ${locale} ──`)

      for (let i = 0; i < tours.length; i++) {
        const tour = tours[i]
        const mainImageRef = imageRefs[tour.slug]

        // Check translation cache
        const cached = translations[tour.slug]?.[locale]
        const translatedName = cached?.name
        const translatedDescription = cached?.description

        if (!cached) {
          // Use EN fallback
        }

        const doc = buildTourDoc(
          tour,
          locale as Locale,
          mainImageRef,
          translatedName,
          translatedDescription
        )

        if (!dryRun) {
          try {
            await client.createOrReplace(doc)
            created++
          } catch (err) {
            console.error(`  FAILED ${tour.slug}-${locale}: ${err}`)
            errors++
          }
        } else {
          created++
        }
        console.log(`  ${dryRun ? "[DRY RUN] " : ""}${doc._id}`)
      }
    }
  }

  // Step 3: Clean up stale viator docs (only after successful seeding)
  const expectedCount = tours.length * localesToSeed.length
  if (!dryRun && errors === 0 && created === expectedCount) {
    console.log("\nStep 3: Upload verified — cleaning up stale viator docs...")
    const expectedIds = new Set(
      tours.flatMap((t) =>
        localesToSeed.map((l) => `tour-viator-${t.slug}-${l}`)
      )
    )
    const existingIds: string[] = await client.fetch(`*[_type == "tour"]._id`)
    const stale = existingIds.filter(
      (id) => id.startsWith("tour-viator-") && !expectedIds.has(id)
    )

    if (stale.length > 0) {
      for (let i = 0; i < stale.length; i += 100) {
        const batch = stale.slice(i, i + 100)
        let tx = client.transaction()
        for (const id of batch) tx = tx.delete(id)
        await tx.commit()
        console.log(`  Deleted ${batch.length} stale docs`)
      }
      console.log(`  Total stale removed: ${stale.length}`)
    } else {
      console.log("  No stale docs to clean up.")
    }
  } else if (!dryRun && errors > 0) {
    console.log(
      `\nSkipping cleanup — ${errors} errors occurred. Fix and re-run.`
    )
  }

  console.log(`\n${"=".repeat(50)}`)
  console.log(`Done! Created: ${created}, Errors: ${errors}`)
  console.log(`Expected: ${expectedCount} documents`)
}

main().catch((err) => {
  console.error("Fatal error:", err)
  process.exit(1)
})
