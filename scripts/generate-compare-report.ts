/**
 * Generate side-by-side HTML comparison report from visual-compare screenshots.
 * Highlights content differences between staging and production.
 *
 * Usage:
 *   pnpm exec tsx scripts/generate-compare-report.ts
 *   open scripts/output/visual-compare/report.html
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

const COMPARE_DIR = resolve(process.cwd(), "scripts/output/visual-compare")
const SOURCE_COMPARE_CRUISES = resolve(process.cwd(), "scripts/output/source-compare-2026-04-17T12-03-46-657Z.json")
const SOURCE_COMPARE_TOURS = resolve(process.cwd(), "scripts/output/source-compare-2026-04-17T13-56-58-882Z.json")

// Load diff data
interface ArrayDiff {
  missingFromCms: string[]
  cmsOnlyNeedsReview: string[]
  matched: Array<{ source: string; cms: string; similarity: number }>
  overallSimilarity: number
}

interface CompareResult {
  slug: string
  productType: "cruise" | "tour"
  fields: Record<string, ArrayDiff | null>
  summary: { totalMissing: number; totalNeedsReview: number; totalMatched: number }
}

function loadDiffData(): Map<string, CompareResult> {
  const map = new Map<string, CompareResult>()
  for (const path of [SOURCE_COMPARE_CRUISES, SOURCE_COMPARE_TOURS]) {
    try {
      const data = JSON.parse(readFileSync(path, "utf-8"))
      for (const r of data.results) {
        map.set(r.slug, r)
      }
    } catch {
      // File may not exist
    }
  }
  return map
}

// Find screenshot pairs — supports multi-viewport (base, --inclusions, --deep)
interface ScreenshotPair {
  slug: string
  type: string
  viewports: Array<{
    label: string
    staging: string
    production: string
  }>
}

function findPairs(): ScreenshotPair[] {
  const files = new Set(readdirSync(COMPARE_DIR).filter((f) => f.endsWith(".png")))
  const products = new Map<string, { type: string; slug: string }>()

  for (const file of files) {
    const match = file.match(/^(cruise|tour)-(.+?)--(staging|production)(?:--(\w+))?\.png$/)
    if (!match) continue
    const [, type, slug] = match
    const key = `${type}-${slug}`
    if (!products.has(key)) products.set(key, { type, slug })
  }

  const viewportSuffixes = [
    { suffix: "", label: "Description" },
    { suffix: "--inclusions", label: "Inclusions / Highlights" },
    { suffix: "--deep", label: "Excludes / Itinerary / Cabins" },
  ]

  return Array.from(products.values())
    .map((p) => {
      const prefix = `${p.type}-${p.slug}`
      const viewports = viewportSuffixes
        .filter((v) => {
          const staging = `${prefix}--staging${v.suffix}.png`
          const production = `${prefix}--production${v.suffix}.png`
          return files.has(staging) && files.has(production)
        })
        .map((v) => ({
          label: v.label,
          staging: `${prefix}--staging${v.suffix}.png`,
          production: `${prefix}--production${v.suffix}.png`,
        }))
      return { slug: p.slug, type: p.type, viewports }
    })
    .filter((p) => p.viewports.length > 0)
    .sort((a, b) => a.type.localeCompare(b.type) || a.slug.localeCompare(b.slug))
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

function renderDiffBadges(diff: CompareResult | undefined): string {
  if (!diff) return '<span class="badge neutral">No diff data</span>'

  const { totalMissing, totalNeedsReview, totalMatched } = diff.summary
  const badges: string[] = []

  if (totalMissing > 0)
    badges.push(`<span class="badge enriched">+${totalMissing} enriched</span>`)
  if (totalNeedsReview > 0)
    badges.push(`<span class="badge review">?${totalNeedsReview} review</span>`)
  if (totalMatched > 0)
    badges.push(`<span class="badge matched">=${totalMatched} matched</span>`)
  if (totalMissing === 0 && totalNeedsReview === 0 && totalMatched === 0)
    badges.push('<span class="badge neutral">No field changes</span>')

  return badges.join(" ")
}

function renderFieldDiff(diff: CompareResult | undefined): string {
  if (!diff) return ""

  const sections: string[] = []

  for (const [field, fieldDiff] of Object.entries(diff.fields)) {
    if (!fieldDiff || !("missingFromCms" in fieldDiff)) continue
    const d = fieldDiff as ArrayDiff

    if (d.missingFromCms.length === 0 && d.cmsOnlyNeedsReview.length === 0 && d.matched.length === 0) continue

    let html = `<details class="field-diff"><summary><strong>${field}</strong>`
    html += ` <span class="field-stats">`
    if (d.missingFromCms.length) html += `<span class="enriched">+${d.missingFromCms.length}</span> `
    if (d.cmsOnlyNeedsReview.length) html += `<span class="review">?${d.cmsOnlyNeedsReview.length}</span> `
    if (d.matched.length) html += `<span class="matched">=${d.matched.length}</span>`
    html += `</span></summary><div class="diff-content">`

    if (d.missingFromCms.length > 0) {
      html += `<div class="diff-group"><div class="diff-label enriched">Added from source (enriched)</div><ul>`
      for (const item of d.missingFromCms) {
        html += `<li class="added">${escapeHtml(item)}</li>`
      }
      html += `</ul></div>`
    }

    if (d.matched.length > 0) {
      html += `<div class="diff-group"><div class="diff-label matched">Matched</div><ul>`
      for (const m of d.matched) {
        html += `<li class="match"><span class="src">${escapeHtml(m.source)}</span> <span class="arrow">≈</span> <span class="cms">${escapeHtml(m.cms)}</span></li>`
      }
      html += `</ul></div>`
    }

    if (d.cmsOnlyNeedsReview.length > 0) {
      html += `<div class="diff-group"><div class="diff-label review">CMS-only (needs review)</div><ul>`
      for (const item of d.cmsOnlyNeedsReview) {
        html += `<li class="review-item">${escapeHtml(item)}</li>`
      }
      html += `</ul></div>`
    }

    html += `</div></details>`
    sections.push(html)
  }

  return sections.join("")
}

function generateHtml(
  pairs: ReturnType<typeof findPairs>,
  diffs: Map<string, CompareResult>,
): string {
  const cruises = pairs.filter((p) => p.type === "cruise")
  const tours = pairs.filter((p) => p.type === "tour")

  const renderProduct = (p: ScreenshotPair) => {
    const diff = diffs.get(p.slug)
    const viewportsHtml = p.viewports
      .map(
        (v) => `
        <div class="viewport-section">
          <div class="viewport-label">${v.label}</div>
          <div class="screenshots">
            <div class="screenshot">
              <div class="env-label staging-label">STAGING</div>
              <img src="${v.staging}" loading="lazy" alt="Staging ${v.label}: ${p.slug}" />
            </div>
            <div class="screenshot">
              <div class="env-label production-label">PRODUCTION</div>
              <img src="${v.production}" loading="lazy" alt="Production ${v.label}: ${p.slug}" />
            </div>
          </div>
        </div>`,
      )
      .join("")

    return `
      <div class="product" id="${p.type}-${p.slug}">
        <div class="product-header">
          <h3>${p.type === "cruise" ? "🚢" : "🗺️"} ${p.slug.replace(/-/g, " ")}</h3>
          <div class="badges">${renderDiffBadges(diff)}</div>
        </div>
        ${renderFieldDiff(diff)}
        ${viewportsHtml}
      </div>`
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Content A/B Comparison — Staging vs Production</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f5f5; color: #1a1a1a; padding: 2rem; }
  h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
  .subtitle { color: #666; margin-bottom: 2rem; font-size: 0.9rem; }
  .stats { display: flex; gap: 2rem; margin-bottom: 2rem; padding: 1rem; background: #fff; border-radius: 8px; border: 1px solid #e0e0e0; }
  .stat { text-align: center; }
  .stat-value { font-size: 1.5rem; font-weight: 700; }
  .stat-label { font-size: 0.75rem; color: #888; text-transform: uppercase; }
  .toc { margin-bottom: 2rem; padding: 1rem; background: #fff; border-radius: 8px; border: 1px solid #e0e0e0; }
  .toc h2 { font-size: 1rem; margin-bottom: 0.5rem; }
  .toc-list { display: flex; flex-wrap: wrap; gap: 0.25rem 0.75rem; font-size: 0.8rem; }
  .toc-list a { color: #0f766e; text-decoration: none; }
  .toc-list a:hover { text-decoration: underline; }
  .section-title { font-size: 1.2rem; margin: 2rem 0 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid #0f766e; }
  .product { background: #fff; border-radius: 8px; border: 1px solid #e0e0e0; margin-bottom: 2rem; overflow: hidden; }
  .product-header { padding: 1rem 1.5rem; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; }
  .product-header h3 { font-size: 1rem; text-transform: capitalize; }
  .badges { display: flex; gap: 0.5rem; flex-wrap: wrap; }
  .badge { font-size: 0.7rem; padding: 2px 8px; border-radius: 99px; font-weight: 600; }
  .badge.enriched { background: #dcfce7; color: #166534; }
  .badge.review { background: #fef3c7; color: #92400e; }
  .badge.matched { background: #dbeafe; color: #1e40af; }
  .badge.neutral { background: #f3f4f6; color: #6b7280; }
  .field-diff { margin: 0; border-bottom: 1px solid #eee; }
  .field-diff summary { padding: 0.5rem 1.5rem; cursor: pointer; font-size: 0.85rem; }
  .field-diff summary:hover { background: #fafafa; }
  .field-stats .enriched { color: #166534; }
  .field-stats .review { color: #92400e; }
  .field-stats .matched { color: #1e40af; }
  .diff-content { padding: 0.5rem 1.5rem 1rem; }
  .diff-group { margin-bottom: 0.75rem; }
  .diff-label { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; margin-bottom: 0.25rem; }
  .diff-label.enriched { color: #166534; }
  .diff-label.matched { color: #1e40af; }
  .diff-label.review { color: #92400e; }
  .diff-content ul { list-style: none; font-size: 0.8rem; }
  .diff-content li { padding: 2px 0; }
  li.added { color: #166534; }
  li.added::before { content: "+ "; font-weight: 700; }
  li.review-item { color: #92400e; }
  li.review-item::before { content: "? "; font-weight: 700; }
  li.match { color: #555; }
  .src { color: #1e40af; }
  .cms { color: #6b7280; }
  .arrow { color: #ccc; margin: 0 0.25rem; }
  .screenshots { display: grid; grid-template-columns: 1fr 1fr; gap: 0; }
  .screenshot { position: relative; }
  .screenshot img { width: 100%; display: block; border-top: 1px solid #eee; }
  .env-label { position: sticky; top: 0; z-index: 10; text-align: center; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; padding: 4px; }
  .staging-label { background: #dcfce7; color: #166534; }
  .production-label { background: #fef3c7; color: #92400e; }
  .viewport-section { border-top: 1px solid #eee; }
  .viewport-label { text-align: center; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; padding: 6px; background: #f9fafb; color: #374151; border-bottom: 1px solid #eee; }
</style>
</head>
<body>
<h1>Content A/B Comparison</h1>
<p class="subtitle">Staging (enriched + rewritten) vs Production (original) — ${pairs.length} products</p>

<div class="stats">
  <div class="stat"><div class="stat-value">${pairs.length}</div><div class="stat-label">Products</div></div>
  <div class="stat"><div class="stat-value">${cruises.length}</div><div class="stat-label">Cruises</div></div>
  <div class="stat"><div class="stat-value">${tours.length}</div><div class="stat-label">Tours</div></div>
</div>

<div class="toc">
  <h2>Quick nav</h2>
  <div class="toc-list">
    ${pairs.map((p) => `<a href="#${p.type}-${p.slug}">${p.slug.replace(/-/g, " ").slice(0, 30)}</a>`).join("")}
  </div>
</div>

<h2 class="section-title">Cruises (${cruises.length})</h2>
${cruises.map(renderProduct).join("")}

<h2 class="section-title">Tours (${tours.length})</h2>
${tours.map(renderProduct).join("")}

</body>
</html>`
}

// Main
const pairs = findPairs()
const diffs = loadDiffData()
console.log(`Found ${pairs.length} screenshot pairs`)

const html = generateHtml(pairs, diffs)
const outPath = resolve(COMPARE_DIR, "report.html")
writeFileSync(outPath, html)
console.log(`Report: ${outPath}`)
console.log(`\nopen ${outPath}`)
