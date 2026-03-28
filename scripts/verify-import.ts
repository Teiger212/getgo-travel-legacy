/**
 * Sanity Import Verification
 *
 * Queries a Sanity dataset and reports completeness of imported content.
 *
 * Usage:
 *   pnpm exec tsx scripts/verify-import.ts                  # verify staging
 *   pnpm exec tsx scripts/verify-import.ts --dataset staging
 *   pnpm exec tsx scripts/verify-import.ts --dataset production
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

// --- Config ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const apiToken = process.env.SANITY_API_TOKEN

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
  process.exit(1)
}

if (!apiToken) {
  console.error("Missing SANITY_API_TOKEN in .env.local")
  process.exit(1)
}

// --- CLI args ---

const args = process.argv.slice(2)
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "staging"

// --- Sanity client ---

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token: apiToken,
  useCdn: false,
})

// --- Verification queries ---

async function main() {
  console.log(`=== Staging Dataset Verification ===`)
  console.log(`Dataset: ${dataset}\n`)

  // Count documents by type
  const tourCount = await client.fetch<number>(`count(*[_type == "tour"])`)
  const tourTranslationCount = await client.fetch<number>(`count(*[_type == "tourTranslation"])`)
  const cruiseCount = await client.fetch<number>(`count(*[_type == "cruise"])`)
  const cruiseTranslationCount = await client.fetch<number>(
    `count(*[_type == "cruiseTranslation"])`,
  )

  console.log(`--- Document Counts ---`)
  console.log(`Tours: ${tourCount} parent docs, ${tourTranslationCount} translations`)
  console.log(`Cruises: ${cruiseCount} parent docs, ${cruiseTranslationCount} translations`)

  // Tours missing translations
  const toursMissingTranslation = await client.fetch<number>(
    `count(*[_type == "tour" && count(*[_type == "tourTranslation" && tour._ref == ^._id]) == 0])`,
  )
  if (toursMissingTranslation > 0) {
    console.log(`  WARNING: ${toursMissingTranslation} tours missing translations`)
  }

  // Cruises missing translations
  const cruisesMissingTranslation = await client.fetch<number>(
    `count(*[_type == "cruise" && count(*[_type == "cruiseTranslation" && cruise._ref == ^._id]) == 0])`,
  )
  if (cruisesMissingTranslation > 0) {
    console.log(`  WARNING: ${cruisesMissingTranslation} cruises missing translations`)
  }

  // Content completeness
  console.log(`\n--- Content Completeness ---`)

  const toursWithImages = await client.fetch<number>(
    `count(*[_type == "tour" && defined(sourceImageUrls) && length(sourceImageUrls) > 0])`,
  )
  console.log(`Tours with images: ${toursWithImages}/${tourCount}`)

  const toursWithItinerary = await client.fetch<number>(
    `count(*[_type == "tourTranslation" && defined(itinerary) && length(itinerary) > 0])`,
  )
  console.log(`Tour translations with itinerary: ${toursWithItinerary}/${tourTranslationCount}`)

  const toursWithDescription = await client.fetch<number>(
    `count(*[_type == "tourTranslation" && defined(description) && length(description) > 10])`,
  )
  console.log(`Tour translations with description: ${toursWithDescription}/${tourTranslationCount}`)

  const toursWithHighlights = await client.fetch<number>(
    `count(*[_type == "tourTranslation" && defined(highlights) && length(highlights) > 0])`,
  )
  console.log(`Tour translations with highlights: ${toursWithHighlights}/${tourTranslationCount}`)

  const cruisesWithCabins = await client.fetch<number>(
    `count(*[_type == "cruiseTranslation" && defined(cabinTypes) && length(cabinTypes) > 0])`,
  )
  console.log(
    `Cruise translations with cabin types: ${cruisesWithCabins}/${cruiseTranslationCount}`,
  )

  const cruisesWithItinerary = await client.fetch<number>(
    `count(*[_type == "cruiseTranslation" && defined(itinerary) && length(itinerary) > 0])`,
  )
  console.log(
    `Cruise translations with itinerary: ${cruisesWithItinerary}/${cruiseTranslationCount}`,
  )

  const cruisesWithImages = await client.fetch<number>(
    `count(*[_type == "cruise" && defined(sourceImageUrls) && length(sourceImageUrls) > 0])`,
  )
  console.log(`Cruises with images: ${cruisesWithImages}/${cruiseCount}`)

  // Region distribution
  console.log(`\n--- Tour Region Distribution ---`)
  const regionDist = await client.fetch<Array<{ region: string; count: number }>>(
    `*[_type == "tour" && defined(region)] | order(region) {
      "region": region,
      "count": 1
    }`,
  )
  const regionCounts: Record<string, number> = {}
  for (const item of regionDist) {
    regionCounts[item.region] = (regionCounts[item.region] || 0) + 1
  }
  for (const [region, count] of Object.entries(regionCounts).sort()) {
    console.log(`  ${region}: ${count}`)
  }
  const noRegion = await client.fetch<number>(`count(*[_type == "tour" && !defined(region)])`)
  if (noRegion > 0) {
    console.log(`  (no region): ${noRegion}`)
  }

  // Sample tours
  console.log(`\n--- Sample Tours (3 random) ---`)
  const sampleTours = await client.fetch<
    Array<{
      _id: string
      internalName: string
      region: string
      price: number
      durationDays: number
      sourceImageUrls: string[]
      translation: {
        name: string
        highlights: string[]
        itinerary: Array<{ dayNumber: number; title: string }>
      }
    }>
  >(
    `*[_type == "tour"] | order(_createdAt desc) [0..2] {
      _id,
      internalName,
      region,
      price,
      durationDays,
      sourceImageUrls,
      "translation": *[_type == "tourTranslation" && tour._ref == ^._id][0] {
        name,
        highlights,
        "itinerary": itinerary[] { dayNumber, title }
      }
    }`,
  )

  for (const tour of sampleTours) {
    console.log(`\n  === ${tour.translation?.name || tour.internalName} ===`)
    console.log(`  ID: ${tour._id}`)
    console.log(`  Region: ${tour.region || "unset"}`)
    console.log(`  Price: $${tour.price || "N/A"}`)
    console.log(`  Duration: ${tour.durationDays || "N/A"} days`)
    console.log(`  Highlights: ${tour.translation?.highlights?.length || 0} items`)
    console.log(`  Itinerary: ${tour.translation?.itinerary?.length || 0} days`)
    console.log(`  Images: ${tour.sourceImageUrls?.length || 0} URLs`)
  }

  // Sample cruises
  console.log(`\n--- Sample Cruises (3 random) ---`)
  const sampleCruises = await client.fetch<
    Array<{
      _id: string
      internalName: string
      location: string
      price: number
      sourceImageUrls: string[]
      translation: {
        name: string
        cabinTypes: Array<{ name: string; price: number }>
        itinerary: Array<{ dayTitle: string }>
      }
    }>
  >(
    `*[_type == "cruise"] | order(_createdAt desc) [0..2] {
      _id,
      internalName,
      location,
      price,
      sourceImageUrls,
      "translation": *[_type == "cruiseTranslation" && cruise._ref == ^._id][0] {
        name,
        "cabinTypes": cabinTypes[] { name, price },
        "itinerary": itinerary[] { dayTitle }
      }
    }`,
  )

  for (const cruise of sampleCruises) {
    console.log(`\n  === ${cruise.translation?.name || cruise.internalName} ===`)
    console.log(`  ID: ${cruise._id}`)
    console.log(`  Location: ${cruise.location || "unset"}`)
    console.log(`  Price: $${cruise.price || "N/A"}`)
    console.log(`  Cabin types: ${cruise.translation?.cabinTypes?.length || 0}`)
    if (cruise.translation?.cabinTypes?.length) {
      for (const cabin of cruise.translation.cabinTypes) {
        console.log(`    - ${cabin.name}: $${cabin.price || "N/A"}`)
      }
    }
    console.log(`  Itinerary: ${cruise.translation?.itinerary?.length || 0} days`)
    console.log(`  Images: ${cruise.sourceImageUrls?.length || 0} URLs`)
  }

  console.log(`\n--- End of Verification ---`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
