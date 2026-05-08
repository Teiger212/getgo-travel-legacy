/**
 * Migrate cruise → tour: creates new tour + tourTranslation docs, copies
 * compatible fields, deletes the original cruise + cruiseTranslation.
 *
 * Used to fix products that were imported as cruise but are actually
 * multi-stop tour packages (e.g. "Ha Long Bay Tour from Hanoi 2 Days").
 *
 * Sanity does not allow `_type` swaps in place, so this is a create-then-delete.
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.development -- node scripts/migrate-cruise-to-tour.mjs --dry-run
 *   pnpm exec dotenvx run -f .env.development -- node scripts/migrate-cruise-to-tour.mjs --confirm
 */
import { createClient } from "next-sanity"

const args = process.argv.slice(2)
const dryRun = !args.includes("--confirm")
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
if (dataset === "production") throw new Error("Refusing to run on production")

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset,
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
})

// Slugs to reclassify cruise → tour
const SLUGS = [
  "3-day-hanoi-ninh-binh-bai-tu-long",
  "halong-bay-tour-from-hanoi-2-days",
  "halong-bay-tours-from-hanoi",
  "hanoi-halong-bay-tour-package",
  "hanoi-sapa-halong-tour",
]

console.log(`Mode: ${dryRun ? "DRY-RUN" : "WRITE"} on ${dataset}`)
console.log(`Slugs to reclassify: ${SLUGS.length}\n`)

for (const slug of SLUGS) {
  const cruise = await client.fetch(
    `*[_type=="cruise" && slug.current==$slug][0]{
      _id, slug, internalName, durationDays, durationNights, regions,
      mainImage, gallery, price, rating, reviewCount, isFeatured, badge, bestFor,
      "translations": *[_type=="cruiseTranslation" && references(^._id)]{
        _id, language, name, description, fullDescription, groupSize,
        highlights, includes, excludes, bookingFeatures, itinerary, seo
      }
    }`,
    { slug },
  )

  if (!cruise) {
    console.log(`  ✗ ${slug}: not found`)
    continue
  }

  const newTourId = cruise._id.replace(/^imported-cruise-/, "imported-tour-")
  const tourDoc = {
    _id: newTourId,
    _type: "tour",
    internalName: cruise.internalName,
    slug: cruise.slug,
    durationDays: cruise.durationDays ?? null,
    durationNights: cruise.durationNights ?? null,
    regions: cruise.regions ?? [],
    countries: ["Vietnam"],
    mainImage: cruise.mainImage,
    gallery: cruise.gallery,
    price: cruise.price ?? null,
    rating: cruise.rating ?? null,
    reviewCount: cruise.reviewCount ?? null,
    isFeatured: cruise.isFeatured ?? false,
    badge: cruise.badge,
    bestFor: cruise.bestFor ?? [],
  }

  const tourTranslations = (cruise.translations ?? []).map((t) => {
    const newId = t._id.replace(/^imported-cruiseTranslation-/, "imported-tourTranslation-")
    // Map cruise itinerary days (no dayNumber field) to tour shape (dayNumber required)
    const itinerary = (t.itinerary ?? []).map((day, idx) => ({
      ...day,
      dayNumber: day.dayNumber ?? idx + 1,
    }))
    return {
      _id: newId,
      _type: "tourTranslation",
      tour: { _type: "reference", _ref: newTourId },
      language: t.language,
      name: t.name,
      description: t.description,
      fullDescription: t.fullDescription,
      groupSize: t.groupSize,
      highlights: t.highlights,
      includes: t.includes,
      excludes: t.excludes,
      itinerary,
      seo: t.seo,
    }
  })

  console.log(`  ${slug}`)
  console.log(`    cruise._id: ${cruise._id}  → tour._id: ${newTourId}`)
  console.log(`    translations: ${tourTranslations.length}`)
  console.log(`    fields preserved: name, description, fullDescription, highlights, includes, excludes, itinerary, seo`)
  console.log(
    `    fields dropped (cruise-only): cabinCount, launchYear, cruiseArea, cabinTypes, bookingFeatures, amenities`,
  )

  if (!dryRun) {
    const tx = client.transaction()
    tx.createIfNotExists(tourDoc)
    for (const tt of tourTranslations) tx.createIfNotExists(tt)
    // Delete old translations FIRST (they reference the cruise)
    for (const t of cruise.translations ?? []) tx.delete(t._id)
    tx.delete(cruise._id)
    await tx.commit()
    console.log(`    ✓ committed`)
  }
}

if (dryRun) console.log("\nRe-run with --confirm to apply.")
