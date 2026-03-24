/**
 * Cruise Content Completeness Audit
 *
 * Queries all cruises from Sanity and checks for missing content fields.
 * Outputs a markdown report to scripts/output/cruise-content-audit.md
 *
 * Run: pnpm exec tsx scripts/audit-cruise-content.ts
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"
import { writeFileSync, mkdirSync } from "fs"
import { resolve } from "path"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const apiVersion = "2024-01-01"

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
  process.exit(1)
}

const client = createClient({ projectId, dataset, apiVersion, useCdn: true })

const QUERY = `*[_type == "cruise"] | order(internalName asc) {
  _id,
  internalName,
  "slug": slug.current,
  mainImage,
  gallery,
  "translation": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] {
    name,
    description,
    fullDescription,
    itinerary,
    inclusions,
    exclusions,
    bookingFeatures,
    cabinTypes[] {
      name,
      slug,
      image,
      description,
      price
    }
  }
}`

interface CabinAudit {
  name: string
  hasImage: boolean
  hasDescription: boolean
  hasPrice: boolean
}

interface CruiseAuditResult {
  id: string
  internalName: string
  slug: string
  hasMainImage: boolean
  galleryCount: number
  galleryOk: boolean
  hasName: boolean
  hasDescription: boolean
  hasFullDescription: boolean
  itineraryDays: number
  itineraryOk: boolean
  hasInclusions: boolean
  hasExclusions: boolean
  cabinCount: number
  cabinsOk: boolean
  cabins: CabinAudit[]
  score: number
  maxScore: number
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity data is untyped
function auditCruise(cruise: any): CruiseAuditResult {
  const translation = cruise.translation ?? {}

  const hasMainImage = !!(cruise.mainImage?.asset?._ref || cruise.mainImage?._id)
  const galleryImages = cruise.gallery ?? []
  const galleryCount = galleryImages.length
  const galleryOk = galleryCount >= 2

  const hasName = !!(translation.name && translation.name.trim().length > 0)
  const hasDescription = !!(translation.description && translation.description.trim().length > 0)
  const hasFullDescription =
    !!(translation.fullDescription && translation.fullDescription.length > 0)

  const itinerary = translation.itinerary ?? []
  const itineraryDays = itinerary.length
  const itineraryOk = itineraryDays >= 1

  const inclusions = translation.inclusions ?? []
  const hasInclusions = inclusions.length >= 1

  const exclusions = translation.exclusions ?? []
  const hasExclusions = exclusions.length >= 1

  const cabinTypes = translation.cabinTypes ?? []
  const cabinCount = cabinTypes.length
  const cabinsOk = cabinCount >= 1

  // biome-ignore lint/suspicious/noExplicitAny: Sanity data is untyped
  const cabins: CabinAudit[] = cabinTypes.map((c: any) => ({
    name: c.name ?? "(unnamed)",
    hasImage: !!(c.image?.asset?._ref || c.image?._id),
    hasDescription: !!(c.description && c.description.trim().length > 0),
    hasPrice: typeof c.price === "number" && c.price > 0,
  }))

  // Score: 8 primary checks
  const checks = [
    hasMainImage,
    galleryOk,
    hasDescription,
    hasFullDescription,
    itineraryOk,
    hasInclusions,
    hasExclusions,
    cabinsOk,
  ]
  const score = checks.filter(Boolean).length
  const maxScore = checks.length

  return {
    id: cruise._id,
    internalName: cruise.internalName ?? cruise.slug,
    slug: cruise.slug ?? "(no-slug)",
    hasMainImage,
    galleryCount,
    galleryOk,
    hasName,
    hasDescription,
    hasFullDescription,
    itineraryDays,
    itineraryOk,
    hasInclusions,
    hasExclusions,
    cabinCount,
    cabinsOk,
    cabins,
    score,
    maxScore,
  }
}

function scoreBar(score: number, max: number): string {
  return `${score}/${max}`
}

function okOrMissing(ok: boolean, label?: string): string {
  return ok ? "OK" : label ?? "MISSING"
}

function generateMarkdown(results: CruiseAuditResult[]): string {
  const now = new Date().toISOString()
  const total = results.length
  const complete = results.filter((r) => r.score === r.maxScore).length
  const incomplete = total - complete

  const lines: string[] = []

  lines.push("# Cruise Content Audit")
  lines.push("")
  lines.push(`Generated: ${now}`)
  lines.push(`Total cruises: ${total}`)
  lines.push(`Complete: ${complete} | Incomplete: ${incomplete}`)
  lines.push("")
  lines.push("## Summary")
  lines.push("")
  lines.push(
    "| Cruise | Hero | Gallery | Description | Full Description | Itinerary | Inclusions | Exclusions | Cabins | Score |",
  )
  lines.push(
    "|--------|------|---------|-------------|-----------------|-----------|------------|------------|--------|-------|",
  )

  for (const r of results) {
    const galleryLabel = r.galleryOk ? "OK" : `${r.galleryCount} imgs`
    const row = [
      r.internalName,
      okOrMissing(r.hasMainImage),
      okOrMissing(r.galleryOk, galleryLabel),
      okOrMissing(r.hasDescription),
      okOrMissing(r.hasFullDescription),
      okOrMissing(r.itineraryOk, `${r.itineraryDays} days`),
      okOrMissing(r.hasInclusions),
      okOrMissing(r.hasExclusions),
      okOrMissing(r.cabinsOk, `${r.cabinCount} cabins`),
      scoreBar(r.score, r.maxScore),
    ]
    lines.push(`| ${row.join(" | ")} |`)
  }

  lines.push("")
  lines.push("## Detailed Gaps")
  lines.push("")

  const incomplete_results = results.filter((r) => r.score < r.maxScore)

  if (incomplete_results.length === 0) {
    lines.push("All cruises have complete content. No gaps found.")
  } else {
    for (const r of incomplete_results) {
      lines.push(`### ${r.internalName} (${scoreBar(r.score, r.maxScore)})`)
      lines.push("")

      if (!r.hasMainImage) lines.push("- [ ] Missing: hero/main image")
      if (!r.galleryOk)
        lines.push(`- [ ] Missing: gallery photos (has ${r.galleryCount}, needs 2+)`)
      if (!r.hasDescription) lines.push("- [ ] Missing: short description")
      if (!r.hasFullDescription) lines.push("- [ ] Missing: full description (rich text)")
      if (!r.itineraryOk)
        lines.push(
          `- [ ] Missing: itinerary (has ${r.itineraryDays} day${r.itineraryDays !== 1 ? "s" : ""}, needs 1+)`,
        )
      if (!r.hasInclusions) lines.push("- [ ] Missing: inclusions list")
      if (!r.hasExclusions) lines.push("- [ ] Missing: exclusions list")
      if (!r.cabinsOk)
        lines.push(`- [ ] Missing: cabin types (has ${r.cabinCount}, needs 1+)`)

      for (const cabin of r.cabins) {
        if (!cabin.hasImage) lines.push(`- [ ] Cabin "${cabin.name}": missing photo`)
        if (!cabin.hasDescription)
          lines.push(`- [ ] Cabin "${cabin.name}": missing description`)
        if (!cabin.hasPrice) lines.push(`- [ ] Cabin "${cabin.name}": missing/invalid price`)
      }

      lines.push("")
    }
  }

  return lines.join("\n")
}

async function main() {
  console.log("Fetching cruises from Sanity...")
  // biome-ignore lint/suspicious/noExplicitAny: Sanity data is untyped
  const cruises: any[] = await client.fetch(QUERY)
  console.log(`Found ${cruises.length} cruise(s)`)

  const results = cruises.map(auditCruise)

  // Console summary
  const complete = results.filter((r) => r.score === r.maxScore).length
  const incomplete = results.length - complete

  console.log("\n--- Content Audit Summary ---")
  console.log(
    `Total: ${results.length} | Complete: ${complete} | Incomplete: ${incomplete}`,
  )
  console.log("")

  if (results.length > 0) {
    const header = `${"Cruise".padEnd(40)} ${"Score".padEnd(6)} ${"Gaps"}`
    console.log(header)
    console.log("-".repeat(70))
    for (const r of results) {
      const score = `${r.score}/${r.maxScore}`
      const gaps: string[] = []
      if (!r.hasMainImage) gaps.push("hero")
      if (!r.galleryOk) gaps.push(`gallery(${r.galleryCount})`)
      if (!r.hasDescription) gaps.push("desc")
      if (!r.hasFullDescription) gaps.push("fullDesc")
      if (!r.itineraryOk) gaps.push("itinerary")
      if (!r.hasInclusions) gaps.push("inclusions")
      if (!r.hasExclusions) gaps.push("exclusions")
      if (!r.cabinsOk) gaps.push("cabins")
      console.log(
        `${r.internalName.substring(0, 40).padEnd(40)} ${score.padEnd(6)} ${gaps.join(", ") || "—"}`,
      )
    }
  }

  // Write markdown report
  const outDir = resolve(process.cwd(), "scripts/output")
  mkdirSync(outDir, { recursive: true })
  const outPath = resolve(outDir, "cruise-content-audit.md")

  const markdown = generateMarkdown(results)
  writeFileSync(outPath, markdown, "utf-8")
  console.log(`\nFull report written to: ${outPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
