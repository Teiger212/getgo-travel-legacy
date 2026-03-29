/**
 * Apply geo-aware region fixes to Sanity tours.
 * Reads the audit results and updates tours with correct regions (as arrays).
 *
 * For multi-destination tours, assigns multiple regions instead of picking one.
 *
 * Usage:
 *   pnpm exec tsx scripts/apply-region-fixes-geo.ts --dry-run
 *   pnpm exec tsx scripts/apply-region-fixes-geo.ts
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"
import { readFileSync } from "fs"
import { resolve } from "path"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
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

const dryRun = process.argv.includes("--dry-run")

// ── Manual fixes ───────────────────────────────────────────────────────
// These are curated from the geo audit + manual review.
// Format: slug → regions array
//
// Rules applied:
// - Departure city (Hanoi/HCMC) excluded unless it's a destination itself
// - Multi-destination tours get multiple regions
// - Phu Quoc = mekong (Kien Giang province)
// - Ban Gioc/Ba Be = northeast (Cao Bang/Bac Kan)
// - Mai Chau = sapa (Hoa Binh, northwest circuit)
// - Da Lat = centralHighlands (Lam Dong)
// - Nha Trang = southCoast (Khanh Hoa)

const FIXES: Record<string, string[]> = {
  // ── High confidence: clearly wrong single region ──
  "4-day-nha-trang-beach-escape": ["southCoast"],
  "5-day-phu-quoc-tour": ["mekong"],
  "phu-quoc-island-tour-4-days-3-nights": ["mekong"],
  "saigon-to-phu-quoc-3-days": ["mekong"],
  "paradise-on-phu-quoc-island-4-days": ["mekong"],
  "vung-tau-coastal-escape": ["hochiminh"],
  "duong-lam-village-full-day-tour": ["hanoi"],

  // ── Ban Gioc / Ba Be = northeast ──
  "ban-goc-waterfall-ba-be-lake-group-tour-3-days-2-nights": ["northeast"],
  "3-day-ba-be-lake-and-ban-gioc-tour": ["northeast"],

  // ── Sapa tours mislabeled as Hanoi ──
  "hanoi-sapa-3-days-by-bus-classic-sapa-tour": ["sapa"],
  "hanoi-ta-xua-moc-chau-6-days-5-nights": ["sapa"],
  "the-northern-of-vietnam-9-days": ["sapa"],
  "2-day-vietnam-tours-hanoi-sapa-cat-cat-village-by-bus": ["sapa"],
  "mai-chau-1-day-tour": ["sapa"],
  "hanoi-to-mai-chau-day-tour": ["sapa"],

  // ── Ninh Binh day trip from Hanoi ──
  "tam-chuc-dia-tang-phi-lai-pagoda-day-trip": ["ninhbinh"],

  // ── Cu Chi + Mekong combo → both regions ──
  "cu-chi-tunnels-and-mekong-delta-day-trip-tour": ["hochiminh", "mekong"],
  "ho-chi-minh-cu-chi-mekong-delta": ["hochiminh", "mekong"],

  // ── Southern Vietnam tours ──
  "southern-vietnam-tour": ["hochiminh", "mekong"],
  "family-highlights-of-southern-vietnam": ["hochiminh", "mekong"],

  // ── Combo tours: Ninh Binh + Ha Long (get both) ──
  "3-day-hanoi-ninh-binh-bai-tu-long": ["ninhbinh", "halong"],
  "hanoi-ninh-binh-halong-bay-package-4-day": ["ninhbinh", "halong"],
  "ninh-binh-halong-bay-package-5-day": ["ninhbinh", "halong"],
  "ninh-binh-and-halong-bay-2-day-tour": ["ninhbinh", "halong"],
  "hanoi-lan-ha-bay-ninh-binh-tour": ["ninhbinh", "halong"],

  // ── Hoi An + Hue combo ──
  "discover-hoi-an-to-hue-in-4-days-3-nights": ["hoian", "hue"],

  // ── Multi-region tours ──
  "8-days-north-central-vietnam-full-activities": ["hanoi", "hoian"],
  "honeymoon-vietnam-10-days-tours": ["hanoi", "hoian", "halong"],
  "vietnam-7-day-highlights-tour": ["hanoi", "halong", "hoian"],
  "hanoi-to-ho-chi-minh-city-amazing-7-days": ["hanoi", "halong", "hochiminh"],
  "around-vietnam-tour-6-days": ["hanoi", "halong"],
  "north-vietnam-discovery-with-pu-luong": ["sapa", "ninhbinh", "halong"],

  // ── Mekong cruise ──
  "8-day-luxury-cruise-saigon-to-phnom-penh": ["mekong"],

  // ── Tours with NO region currently (from the 29 skipped) ──
  "perfume-pagoda-day-trip": ["hanoi"],
  "glimpse-south-vietnam": ["hochiminh", "mekong"],
  "3-day-central-vietnam-tour": ["hoian", "hue"],
  "7-day-vietnam-tour-package": ["hanoi", "halong", "hoian"],
  "the-best-of-vietnam-13-days": ["hanoi", "halong", "hoian", "hochiminh"],
  "luxury-golf-tour-in-north-vietnam": ["hanoi", "halong"],
  "8-day-mystery-north-vietnam": ["hanoi", "halong", "sapa"],
  "9-day-vietnam-highlights-tour": ["hanoi", "halong", "hoian", "hochiminh"],
  "north-vietnam-private-adventure-14-days": ["hanoi", "halong", "sapa", "ninhbinh"],
}

async function main() {
  console.log(`Mode: ${dryRun ? "DRY RUN" : "LIVE"}`)
  console.log(`Fixes to apply: ${Object.keys(FIXES).length}\n`)

  // Fetch all tours to match slugs to IDs
  const tours = await client.fetch<{ _id: string; slug: string; regions: string[] | null }[]>(
    `*[_type == "tour"]{ _id, "slug": slug.current, regions }`,
  )

  let applied = 0
  let skipped = 0
  let notFound = 0

  for (const [slug, newRegions] of Object.entries(FIXES)) {
    // Find all docs with this slug (published + drafts)
    const matches = tours.filter((t) => t.slug === slug)

    if (matches.length === 0) {
      console.log(`  NOT FOUND: ${slug}`)
      notFound++
      continue
    }

    for (const doc of matches) {
      const current = doc.regions ?? []
      const sorted = [...newRegions].sort()
      const currentSorted = [...current].sort()

      if (JSON.stringify(sorted) === JSON.stringify(currentSorted)) {
        skipped++
        continue
      }

      if (dryRun) {
        console.log(`  WOULD FIX ${doc._id}: [${current.join(", ")}] → [${newRegions.join(", ")}]`)
      } else {
        await client.patch(doc._id).set({ regions: newRegions }).commit()
        console.log(`  FIXED ${doc._id}: [${current.join(", ")}] → [${newRegions.join(", ")}]`)
        await new Promise((r) => setTimeout(r, 200))
      }
      applied++
    }
  }

  console.log(`\nDone. Applied: ${applied}, Skipped (already correct): ${skipped}, Not found: ${notFound}`)
  if (dryRun) console.log("(dry run — no changes were made)")
}

main().catch(console.error)
