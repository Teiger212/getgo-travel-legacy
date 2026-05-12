/**
 * Render side-by-side diff HTML for vietnamescape cabin re-extraction.
 *
 * Pulls existing cabinTypes from Sanity, pairs with newly extracted entries,
 * writes a static HTML page for human review. Approval list written to
 * scripts/output/cabin-approval.json (operator edits manually).
 *
 * Run: pnpm exec tsx scripts/preview-vietnamescape-cabins.ts
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
const token = process.env.SANITY_API_TOKEN
if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID")
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token,
  useCdn: false,
})

type ExtractedCabin = {
  name: string
  sizeText: string | null
  viewType: string | null
  bedType: string | null
  hasBalcony: boolean
  sourceThumbUrl: string | null
}

type ExtractionResult = {
  results: Array<{
    slug: string
    sourceUrl: string
    cabinTypes: ExtractedCabin[]
    warnings: string[]
  }>
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity untyped
function esc(s: any): string {
  if (s === null || s === undefined) return ""
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

// biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity shape
function existingCabinRow(cab: any): string {
  const amenityList = Array.isArray(cab.amenities) ? cab.amenities.slice(0, 8).join(", ") : ""
  return `
    <div class="cabin existing">
      <div class="name">${esc(cab.name || "(unnamed)")}</div>
      <div class="kv">size: <b>${esc(cab.size) || "—"}</b></div>
      <div class="kv">subtitle: <b>${esc(cab.subtitle) || "—"}</b></div>
      <div class="kv">viewType: <b>${esc(cab.viewType) || "—"}</b></div>
      <div class="kv">bedType: <b>${esc(cab.bedType) || "—"}</b></div>
      <div class="kv">hasBalcony: <b>${cab.hasBalcony ? "✓" : "—"}</b></div>
      <div class="kv">image: <b>${cab.image?.asset?._ref ? "asset:" + esc(cab.image.asset._ref) : "—"}</b></div>
      <div class="kv">description: <span class="desc">${esc((cab.description || "").slice(0, 240)) || "—"}</span></div>
      <div class="kv">amenities: <span class="amenities">${esc(amenityList) || "—"}</span></div>
    </div>`
}

function extractedCabinRow(cab: ExtractedCabin): string {
  return `
    <div class="cabin extracted">
      <div class="name">${esc(cab.name)}</div>
      <div class="kv">size: <b>${esc(cab.sizeText) || "—"}</b></div>
      <div class="kv">subtitle: <b>${esc(cab.viewType) || "—"}</b> <span class="hint">(= viewType)</span></div>
      <div class="kv">viewType: <b>${esc(cab.viewType) || "—"}</b></div>
      <div class="kv">bedType: <b>${esc(cab.bedType) || "—"}</b></div>
      <div class="kv">hasBalcony: <b>${cab.hasBalcony ? "✓" : "—"}</b></div>
      ${
        cab.sourceThumbUrl
          ? `<img loading="lazy" src="${esc(cab.sourceThumbUrl)}" alt="${esc(cab.name)}" />`
          : `<div class="missing-img">no image extracted</div>`
      }
    </div>`
}

async function main() {
  const extractionPath = resolve(process.cwd(), "scripts/output/vietnamescape-cabins.json")
  if (!existsSync(extractionPath)) {
    console.error("Run scripts/extract-vietnamescape-cabins.ts first")
    process.exit(1)
  }
  const extraction: ExtractionResult = JSON.parse(readFileSync(extractionPath, "utf-8"))

  const slugs = extraction.results.map((r) => r.slug)
  console.log(`Loading existing Sanity data for ${slugs.length} vietnamescape cruises...`)

  // biome-ignore lint/suspicious/noExplicitAny: dynamic
  const existing: Array<{ slug: string; transId: string | null; cabinTypes: any[] }> =
    await client.fetch(
      `*[_type == "cruise" && slug.current in $slugs && !(_id in path("drafts.**"))]{
      "slug": slug.current,
      "transId": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0]._id,
      "cabinTypes": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0].cabinTypes
    }`,
      { slugs },
    )
  const bySlug = new Map(existing.map((e) => [e.slug, e]))

  const sections: string[] = []
  const approval: Array<{ slug: string; approved: boolean; note: string }> = []

  for (const r of extraction.results) {
    const ex = bySlug.get(r.slug)
    const existingCabins = ex?.cabinTypes || []
    const maxLen = Math.max(existingCabins.length, r.cabinTypes.length)

    const rows: string[] = []
    for (let i = 0; i < maxLen; i++) {
      const left = existingCabins[i]
        ? existingCabinRow(existingCabins[i])
        : `<div class="cabin empty">—</div>`
      const right = r.cabinTypes[i]
        ? extractedCabinRow(r.cabinTypes[i])
        : `<div class="cabin empty">—</div>`
      rows.push(`<div class="row">${left}${right}</div>`)
    }

    const warnings = r.warnings.length
      ? `<div class="warnings">${esc(r.warnings.join(" · "))}</div>`
      : ""

    sections.push(`
      <section data-slug="${esc(r.slug)}">
        <h2>${esc(r.slug)} <small>(${existingCabins.length} existing → ${r.cabinTypes.length} extracted)</small></h2>
        ${warnings}
        <a href="${esc(r.sourceUrl)}" target="_blank" rel="noopener">source</a>
        <div class="headers"><div>EXISTING (Sanity)</div><div>EXTRACTED (source)</div></div>
        ${rows.join("\n")}
      </section>
    `)

    approval.push({ slug: r.slug, approved: true, note: "" })
  }

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>Vietnamescape cabin preview</title>
<style>
  body { font: 14px/1.5 -apple-system, system-ui, sans-serif; max-width: 1400px; margin: 24px auto; padding: 0 16px; color: #1a1a1a; }
  h1 { font-size: 22px; margin: 0 0 24px; }
  h2 { font-size: 18px; margin-top: 32px; border-top: 2px solid #ddd; padding-top: 16px; }
  h2 small { color: #888; font-weight: normal; }
  .warnings { background: #fffbea; border: 1px solid #f0c14b; padding: 6px 10px; margin-top: 4px; border-radius: 4px; font-size: 12px; color: #8a6d3b; }
  .headers { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #888; font-weight: 600; }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px; }
  .cabin { padding: 10px 14px; border-radius: 6px; border: 1px solid #ddd; background: #fafafa; }
  .cabin.existing { background: #fafafa; }
  .cabin.extracted { background: #f0f9ff; border-color: #93c5fd; }
  .cabin.empty { background: #fef2f2; border-color: #fecaca; color: #b91c1c; text-align: center; }
  .name { font-weight: 700; font-size: 15px; margin-bottom: 4px; }
  .kv { font-size: 12px; color: #555; }
  .kv b { color: #1a1a1a; }
  .hint { color: #888; font-size: 11px; }
  .desc { color: #555; font-style: italic; }
  .amenities { color: #444; font-size: 11px; }
  .missing-img { color: #b91c1c; font-size: 11px; padding: 8px; background: #fef2f2; border-radius: 4px; }
  img { max-width: 100%; margin-top: 8px; border-radius: 4px; }
  a { color: #2563eb; font-size: 12px; }
</style></head>
<body>
  <h1>Vietnamescape cabin re-extraction preview</h1>
  <p style="color:#666">${extraction.results.length} cruises · ${extraction.results.reduce((a, r) => a + r.cabinTypes.length, 0)} extracted cabins. Existing Sanity data on left, newly extracted on right. Review then edit scripts/output/cabin-approval.json (set <code>approved: false</code> for any you want to skip).</p>
  ${sections.join("\n")}
</body></html>`

  const outDir = resolve(process.cwd(), "scripts/output")
  mkdirSync(outDir, { recursive: true })
  const htmlPath = resolve(outDir, "cabin-preview.html")
  writeFileSync(htmlPath, html)

  const approvalPath = resolve(outDir, "cabin-approval.json")
  if (!existsSync(approvalPath)) {
    writeFileSync(approvalPath, JSON.stringify({ approvals: approval }, null, 2))
    console.log(`Wrote: ${approvalPath} (default: all approved)`)
  } else {
    console.log(`Existing ${approvalPath} preserved (edit manually)`)
  }
  console.log(`Wrote: ${htmlPath}`)
  console.log(`\nOpen in browser:`)
  console.log(`  open ${htmlPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
