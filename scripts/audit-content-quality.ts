/**
 * Deep Content Quality Audit (Hybrid: Deterministic + LLM)
 *
 * Layer 1: Deterministic checks (markdown artifacts, HTML, duplication, format)
 * Layer 2: LLM quality scoring via Gemini Flash (coherence, relevance, tone)
 *
 * Usage:
 *   pnpm exec tsx scripts/audit-content-quality.ts
 *   pnpm exec tsx scripts/audit-content-quality.ts --type cruise
 *   pnpm exec tsx scripts/audit-content-quality.ts --type tour
 *   pnpm exec tsx scripts/audit-content-quality.ts --deterministic-only
 *   pnpm exec tsx scripts/audit-content-quality.ts --dataset production
 *   pnpm exec tsx scripts/audit-content-quality.ts --limit 20
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"
import { GoogleGenAI } from "@google/genai"

// --- CLI args ---

const args = process.argv.slice(2)
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "staging"
const typeIdx = args.indexOf("--type")
const typeFilter = typeIdx >= 0 ? args[typeIdx + 1] : undefined
const deterministicOnly = args.includes("--deterministic-only")
const limitIdx = args.indexOf("--limit")
const limit = limitIdx >= 0 ? Number.parseInt(args[limitIdx + 1]) : undefined

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const REPORT_PATH = resolve(OUT_DIR, "quality-report.json")
mkdirSync(OUT_DIR, { recursive: true })

// --- Sanity client ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const apiToken = process.env.SANITY_API_TOKEN
if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID")
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token: apiToken,
  useCdn: true,
})

// biome-ignore lint/suspicious/noExplicitAny: Sanity query returns dynamic structure
type Doc = Record<string, any>

// --- Issue types ---

type Severity = "error" | "warning" | "info"
type Layer = "deterministic" | "llm"

interface Issue {
  field: string
  severity: Severity
  layer: Layer
  message: string
}

interface DocReport {
  type: "cruise" | "tour"
  slug: string
  name: string
  source: string
  issues: Issue[]
  deterministicScore: number
  llmScore: number | null
  llmNotes: string | null
}

// =====================================================================
// LAYER 1: DETERMINISTIC CHECKS
// =====================================================================

const MD_PATTERNS = [
  { pattern: /^#{1,6}\s/m, name: "markdown heading" },
  { pattern: /\*\*[^*]+\*\*/m, name: "bold markdown" },
  { pattern: /\[([^\]]+)\]\(http/m, name: "markdown link" },
  { pattern: /^\s*[-*]\s/m, name: "markdown list" },
  { pattern: /```/m, name: "code fence" },
  { pattern: /^\s*>\s/m, name: "blockquote" },
]

const HTML_PATTERNS = [
  { pattern: /<\/?(?:p|div|span|br|strong|em|a|ul|li|h[1-6]|img|table|tr|td)\b/i, name: "HTML tag" },
  { pattern: /&(?:nbsp|amp|lt|gt|quot|#\d+);/i, name: "HTML entity" },
]

const SPAM_PATTERNS = [
  { pattern: /\b(?:click here|book now|contact us|call us|whatsapp)\b/i, name: "CTA spam" },
  { pattern: /(?:best price|lowest price|guaranteed|limited time)/i, name: "marketing spam" },
  { pattern: /\+84\s?\d/i, name: "phone number in content" },
  { pattern: /[\w.-]+@[\w.-]+\.\w+/i, name: "email in content" },
]

function checkTextQuality(text: string, fieldName: string): Issue[] {
  const issues: Issue[] = []
  if (!text || text.trim().length === 0) return issues

  // Markdown artifacts
  for (const { pattern, name } of MD_PATTERNS) {
    if (pattern.test(text)) {
      issues.push({
        field: fieldName,
        severity: "warning",
        layer: "deterministic",
        message: `Contains ${name} artifacts`,
      })
    }
  }

  // HTML leakage
  for (const { pattern, name } of HTML_PATTERNS) {
    if (pattern.test(text)) {
      issues.push({
        field: fieldName,
        severity: "error",
        layer: "deterministic",
        message: `Contains ${name} leakage`,
      })
    }
  }

  // Spam/CTA in descriptions
  for (const { pattern, name } of SPAM_PATTERNS) {
    if (pattern.test(text)) {
      issues.push({
        field: fieldName,
        severity: "warning",
        layer: "deterministic",
        message: `Contains ${name}`,
      })
    }
  }

  // Suspiciously short
  if (text.length < 30 && fieldName.includes("description")) {
    issues.push({
      field: fieldName,
      severity: "warning",
      layer: "deterministic",
      message: `Very short (${text.length} chars)`,
    })
  }

  // Suspiciously long (likely scraped full page)
  if (text.length > 3000 && fieldName === "description") {
    issues.push({
      field: fieldName,
      severity: "warning",
      layer: "deterministic",
      message: `Very long (${text.length} chars) — may be full page scrape`,
    })
  }

  // Repeated content (same sentence 3+ times)
  const sentences = text.split(/[.!?]+/).map((s) => s.trim().toLowerCase()).filter((s) => s.length > 20)
  const seen = new Map<string, number>()
  for (const s of sentences) {
    seen.set(s, (seen.get(s) || 0) + 1)
  }
  for (const [, count] of seen) {
    if (count >= 3) {
      issues.push({
        field: fieldName,
        severity: "warning",
        layer: "deterministic",
        message: `Contains repeated sentences (${count}x)`,
      })
      break
    }
  }

  // Terminology violations
  if (/\bHalong\b/.test(text)) {
    issues.push({ field: fieldName, severity: "info", layer: "deterministic", message: '"Halong" should be "Ha Long"' })
  }
  if (/\btourist/i.test(text)) {
    issues.push({ field: fieldName, severity: "info", layer: "deterministic", message: '"tourist" should be "traveler"' })
  }
  if (/\bcustomer/i.test(text)) {
    issues.push({ field: fieldName, severity: "info", layer: "deterministic", message: '"customer" should be "guest"' })
  }

  return issues
}

function checkHighlights(highlights: string[] | null): Issue[] {
  const issues: Issue[] = []
  if (!highlights || highlights.length === 0) return issues

  // Duplicate highlights
  const lower = highlights.map((h) => h.toLowerCase().trim())
  const unique = new Set(lower)
  if (unique.size < lower.length) {
    issues.push({
      field: "highlights",
      severity: "warning",
      layer: "deterministic",
      message: `${lower.length - unique.size} duplicate highlights`,
    })
  }

  // Very short highlights (likely incomplete)
  const short = highlights.filter((h) => h.length < 10)
  if (short.length > 0) {
    issues.push({
      field: "highlights",
      severity: "info",
      layer: "deterministic",
      message: `${short.length} very short highlights (<10 chars)`,
    })
  }

  // Check each highlight for artifacts
  for (const h of highlights) {
    const hIssues = checkTextQuality(h, "highlights")
    issues.push(...hIssues)
  }

  return issues
}

function checkItinerary(itinerary: Doc[] | null, type: "cruise" | "tour"): Issue[] {
  const issues: Issue[] = []
  if (!itinerary || itinerary.length === 0) return issues

  // Missing day titles
  const noTitle = itinerary.filter((d) => !d.title || d.title.trim().length === 0)
  if (noTitle.length > 0) {
    issues.push({
      field: "itinerary",
      severity: "warning",
      layer: "deterministic",
      message: `${noTitle.length} days without titles`,
    })
  }

  // Check day text for artifacts
  for (const day of itinerary) {
    if (day.title) issues.push(...checkTextQuality(day.title, "itinerary.title"))
    if (day.description) issues.push(...checkTextQuality(day.description, "itinerary.description"))
  }

  return issues
}

function checkCabinTypes(cabinTypes: Doc[] | null): Issue[] {
  const issues: Issue[] = []
  if (!cabinTypes || cabinTypes.length === 0) return issues

  // Duplicate cabin names
  const names = cabinTypes.map((c) => (c.name || "").toLowerCase().trim())
  const unique = new Set(names)
  if (unique.size < names.length) {
    issues.push({
      field: "cabinTypes",
      severity: "warning",
      layer: "deterministic",
      message: `${names.length - unique.size} duplicate cabin names`,
    })
  }

  // Check cabin descriptions
  for (const cabin of cabinTypes) {
    if (cabin.description) {
      issues.push(...checkTextQuality(cabin.description, `cabin[${cabin.name}].description`))
    }
    if (cabin.name) {
      issues.push(...checkTextQuality(cabin.name, `cabin[${cabin.name}].name`))
    }
  }

  return issues
}

function checkNumericOutliers(doc: Doc, type: "cruise" | "tour"): Issue[] {
  const issues: Issue[] = []

  if (doc.price != null) {
    if (doc.price <= 0) {
      issues.push({ field: "price", severity: "error", layer: "deterministic", message: `Invalid price: $${doc.price}` })
    } else if (type === "cruise" && doc.price > 5000) {
      issues.push({ field: "price", severity: "warning", layer: "deterministic", message: `Unusually high price: $${doc.price}` })
    } else if (type === "tour" && doc.price > 10000) {
      issues.push({ field: "price", severity: "warning", layer: "deterministic", message: `Unusually high price: $${doc.price}` })
    }
  }

  if (doc.rating != null) {
    if (doc.rating < 0 || doc.rating > 5) {
      issues.push({ field: "rating", severity: "error", layer: "deterministic", message: `Invalid rating: ${doc.rating}` })
    }
  }

  if (doc.reviewCount != null && doc.reviewCount < 0) {
    issues.push({ field: "reviewCount", severity: "error", layer: "deterministic", message: `Negative review count: ${doc.reviewCount}` })
  }

  return issues
}

function detectSource(id: string): string {
  if (id.includes("vietnamescape")) return "vietnamescape"
  if (id.includes("indochina")) return "indochina"
  if (id.startsWith("imported-")) return "imported"
  return "manual"
}

function deterministicAudit(doc: Doc, type: "cruise" | "tour"): Issue[] {
  const t = doc.translation || {}
  const issues: Issue[] = []

  // Text quality checks
  if (t.name) issues.push(...checkTextQuality(t.name, "name"))
  if (t.description) issues.push(...checkTextQuality(t.description, "description"))
  if (t.duration) issues.push(...checkTextQuality(t.duration, "duration"))

  // Name stuffing (cruise/tour name repeated in description)
  if (t.name && t.description) {
    const nameCount = (t.description.match(new RegExp(t.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi")) || []).length
    if (nameCount >= 4) {
      issues.push({
        field: "description",
        severity: "warning",
        layer: "deterministic",
        message: `Name "${t.name}" repeated ${nameCount}x in description (SEO stuffing)`,
      })
    }
  }

  // Highlights
  issues.push(...checkHighlights(t.highlights))

  // Itinerary
  issues.push(...checkItinerary(t.itinerary, type))

  // Includes/excludes text quality
  if (Array.isArray(t.includes)) {
    for (const inc of t.includes as string[]) {
      issues.push(...checkTextQuality(inc, "includes"))
    }
  }

  // Numeric outliers
  issues.push(...checkNumericOutliers(doc, type))

  // Cabin types (cruise only)
  if (type === "cruise") {
    issues.push(...checkCabinTypes(t.cabinTypes))
  }

  // Missing slug
  if (!doc.slug) {
    issues.push({ field: "slug", severity: "error", layer: "deterministic", message: "Missing slug" })
  }

  // Deduplicate (same field + same message)
  const seen = new Set<string>()
  return issues.filter((issue) => {
    const key = `${issue.field}|${issue.message}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// =====================================================================
// LAYER 2: LLM QUALITY SCORING
// =====================================================================

const LLM_SYSTEM = `You are a content quality auditor for a Vietnam travel agency website.
Evaluate cruise/tour product content for quality issues.

Score 1-10 on these dimensions:
- coherence: Does the text flow logically? Is it well-written or machine-garbled?
- relevance: Does the description actually describe THIS specific product? Or is it generic/wrong?
- tone: Does it sound like a professional travel site? Or scraped junk, marketing spam, or robotic?
- completeness: Are there obvious gaps, placeholder text, or truncated content?

Return ONLY valid JSON:
{
  "score": <1-10 overall>,
  "coherence": <1-10>,
  "relevance": <1-10>,
  "tone": <1-10>,
  "completeness": <1-10>,
  "issues": ["issue 1", "issue 2"],
  "notes": "brief overall assessment"
}`

interface LlmResult {
  score: number
  coherence: number
  relevance: number
  tone: number
  completeness: number
  issues: string[]
  notes: string
}

async function llmAudit(
  ai: GoogleGenAI,
  doc: Doc,
  type: "cruise" | "tour",
): Promise<{ score: number; issues: Issue[]; notes: string }> {
  const t = doc.translation || {}

  // Build a concise content summary for LLM
  const parts: string[] = []
  parts.push(`Product type: ${type}`)
  parts.push(`Name: ${t.name || doc.internalName || "unknown"}`)
  if (doc.slug) parts.push(`Slug: ${doc.slug}`)
  if (type === "cruise" && doc.location) parts.push(`Location: ${doc.location}`)
  if (type === "tour" && doc.regions) parts.push(`Regions: ${(doc.regions as string[]).join(", ")}`)
  if (t.duration) parts.push(`Duration: ${t.duration}`)
  if (doc.price) parts.push(`Price: $${doc.price}`)
  if (t.description) parts.push(`Description: ${(t.description as string).slice(0, 800)}`)
  if (t.highlights?.length) parts.push(`Highlights (${t.highlights.length}): ${(t.highlights as string[]).slice(0, 5).join(" | ")}`)
  if (t.itinerary?.length) {
    const days = (t.itinerary as Doc[]).slice(0, 3).map((d) => d.title || "untitled").join(" → ")
    parts.push(`Itinerary (${t.itinerary.length} days): ${days}`)
  }
  if (t.includes?.length) parts.push(`Includes (${t.includes.length} items)`)
  if (type === "cruise" && t.cabinTypes?.length) {
    const cabins = (t.cabinTypes as Doc[]).map((c) => c.name).join(", ")
    parts.push(`Cabin types (${t.cabinTypes.length}): ${cabins}`)
  }

  const content = parts.join("\n")

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Audit this ${type} product listing:\n\n${content}`,
      config: {
        systemInstruction: LLM_SYSTEM,
        temperature: 0,
        thinkingConfig: { thinkingBudget: 0 },
        maxOutputTokens: 1000,
      },
    })

    const text = (response.text || "").trim().replace(/^```json?\n?/i, "").replace(/\n?```$/i, "")
    const result: LlmResult = JSON.parse(text)

    const issues: Issue[] = (result.issues || []).map((msg) => ({
      field: "content",
      severity: result.score <= 4 ? ("error" as Severity) : ("warning" as Severity),
      layer: "llm" as Layer,
      message: msg,
    }))

    return { score: result.score, issues, notes: result.notes || "" }
  } catch {
    return { score: -1, issues: [], notes: "LLM audit failed" }
  }
}

// =====================================================================
// DUPLICATE DETECTION (cross-document)
// =====================================================================

function detectDuplicates(docs: DocReport[], allDescriptions: Map<string, string[]>): void {
  // Find docs sharing >80% of the same description
  const descs = Array.from(allDescriptions.entries())
  for (let i = 0; i < descs.length; i++) {
    for (let j = i + 1; j < descs.length; j++) {
      const [slugA, wordsA] = descs[i]
      const [slugB, wordsB] = descs[j]
      if (wordsA.length < 10 || wordsB.length < 10) continue

      const setA = new Set(wordsA)
      const overlap = wordsB.filter((w) => setA.has(w)).length
      const similarity = overlap / Math.max(wordsA.length, wordsB.length)

      if (similarity > 0.8) {
        const reportA = docs.find((d) => d.slug === slugA)
        const reportB = docs.find((d) => d.slug === slugB)
        if (reportA) {
          reportA.issues.push({
            field: "description",
            severity: "warning",
            layer: "deterministic",
            message: `Near-duplicate description with "${slugB}" (${Math.round(similarity * 100)}% overlap)`,
          })
        }
        if (reportB) {
          reportB.issues.push({
            field: "description",
            severity: "warning",
            layer: "deterministic",
            message: `Near-duplicate description with "${slugA}" (${Math.round(similarity * 100)}% overlap)`,
          })
        }
      }
    }
  }
}

// =====================================================================
// MAIN
// =====================================================================

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

async function main() {
  console.log("=== Deep Content Quality Audit ===")
  console.log(`Dataset: ${dataset}`)
  console.log(`Mode: ${deterministicOnly ? "deterministic only" : "hybrid (deterministic + LLM)"}`)
  if (typeFilter) console.log(`Filter: ${typeFilter}`)
  if (limit) console.log(`Limit: ${limit}`)
  console.log()

  const ai = !deterministicOnly && process.env.GOOGLE_API_KEY
    ? new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY })
    : null

  if (!deterministicOnly && !ai) {
    console.warn("WARNING: No GOOGLE_API_KEY — running deterministic only\n")
  }

  const allReports: DocReport[] = []
  const allDescriptions = new Map<string, string[]>()

  // --- Fetch & audit cruises ---
  if (!typeFilter || typeFilter === "cruise") {
    const cruises: Doc[] = await client.fetch(
      `*[_type == "cruise" && !(_id in path("drafts.**"))] | order(internalName asc) {
        _id, "slug": slug.current, internalName,
        location, launchYear, cabinCount, durationNights, rating, reviewCount, price,
        mainImage, gallery,
        "translation": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] {
          name, description, duration, highlights, fullDescription, itinerary,
          includes, excludes, bestFor,
          cabinTypes[]{ name, bedType, viewType, hasBalcony, maxOccupancy, image, description, size, price, amenities }
        }
      }`,
    )

    const toAudit = limit ? cruises.slice(0, limit) : cruises
    console.log(`Auditing ${toAudit.length} cruises...`)

    for (let i = 0; i < toAudit.length; i++) {
      const doc = toAudit[i]
      const t = doc.translation || {}

      // Layer 1
      const detIssues = deterministicAudit(doc, "cruise")
      const errorCount = detIssues.filter((x) => x.severity === "error").length
      const warnCount = detIssues.filter((x) => x.severity === "warning").length
      const detScore = Math.max(0, 10 - errorCount * 2 - warnCount * 0.5)

      // Layer 2
      let llmScore: number | null = null
      let llmNotes: string | null = null
      let llmIssues: Issue[] = []

      if (ai) {
        const llm = await llmAudit(ai, doc, "cruise")
        llmScore = llm.score
        llmNotes = llm.notes
        llmIssues = llm.issues
        if (i < toAudit.length - 1) await delay(200)
      }

      const report: DocReport = {
        type: "cruise",
        slug: doc.slug || "",
        name: t.name || doc.internalName || "",
        source: detectSource(doc._id),
        issues: [...detIssues, ...llmIssues],
        deterministicScore: Math.round(detScore * 10) / 10,
        llmScore,
        llmNotes,
      }

      allReports.push(report)

      // Track descriptions for dupe detection
      if (t.description) {
        const words = (t.description as string).toLowerCase().split(/\s+/).filter((w: string) => w.length > 3)
        allDescriptions.set(doc.slug, words)
      }

      const issueCount = report.issues.length
      const marker = issueCount === 0 ? "✓" : issueCount <= 3 ? "~" : "✗"
      process.stdout.write(`  ${marker}`)
      if ((i + 1) % 40 === 0) process.stdout.write(`\n`)
    }
    console.log()
  }

  // --- Fetch & audit tours ---
  if (!typeFilter || typeFilter === "tour") {
    const tours: Doc[] = await client.fetch(
      `*[_type == "tour" && !(_id in path("drafts.**"))] | order(internalName asc) {
        _id, "slug": slug.current, internalName,
        durationDays, price, rating, reviewCount, regions, countries, tourType, groupSize,
        mainImage, gallery,
        "translation": *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] {
          name, description, duration, highlights, fullDescription, itinerary,
          includes, excludes, bestFor
        }
      }`,
    )

    const toAudit = limit ? tours.slice(0, limit) : tours
    console.log(`Auditing ${toAudit.length} tours...`)

    for (let i = 0; i < toAudit.length; i++) {
      const doc = toAudit[i]
      const t = doc.translation || {}

      // Layer 1
      const detIssues = deterministicAudit(doc, "tour")
      const errorCount = detIssues.filter((x) => x.severity === "error").length
      const warnCount = detIssues.filter((x) => x.severity === "warning").length
      const detScore = Math.max(0, 10 - errorCount * 2 - warnCount * 0.5)

      // Layer 2
      let llmScore: number | null = null
      let llmNotes: string | null = null
      let llmIssues: Issue[] = []

      if (ai) {
        const llm = await llmAudit(ai, doc, "tour")
        llmScore = llm.score
        llmNotes = llm.notes
        llmIssues = llm.issues
        if (i < toAudit.length - 1) await delay(200)
      }

      const report: DocReport = {
        type: "tour",
        slug: doc.slug || "",
        name: t.name || doc.internalName || "",
        source: detectSource(doc._id),
        issues: [...detIssues, ...llmIssues],
        deterministicScore: Math.round(detScore * 10) / 10,
        llmScore,
        llmNotes,
      }

      allReports.push(report)

      if (t.description) {
        const words = (t.description as string).toLowerCase().split(/\s+/).filter((w: string) => w.length > 3)
        allDescriptions.set(doc.slug, words)
      }

      const issueCount = report.issues.length
      const marker = issueCount === 0 ? "✓" : issueCount <= 3 ? "~" : "✗"
      process.stdout.write(`  ${marker}`)
      if ((i + 1) % 40 === 0) process.stdout.write(`\n`)
    }
    console.log()
  }

  // --- Cross-document duplicate detection ---
  console.log("\nChecking cross-document duplicates...")
  detectDuplicates(allReports, allDescriptions)

  // --- Summary ---
  console.log("\n=== Quality Summary ===\n")

  const byType = (type: string) => allReports.filter((r) => r.type === type)
  const avgScore = (reports: DocReport[], key: "deterministicScore" | "llmScore") => {
    const valid = reports.filter((r) => r[key] != null && (r[key] as number) >= 0)
    if (valid.length === 0) return "N/A"
    return (valid.reduce((s, r) => s + (r[key] as number), 0) / valid.length).toFixed(1)
  }

  for (const type of ["cruise", "tour"] as const) {
    const reports = byType(type)
    if (reports.length === 0) continue

    const errors = reports.reduce((s, r) => s + r.issues.filter((i) => i.severity === "error").length, 0)
    const warnings = reports.reduce((s, r) => s + r.issues.filter((i) => i.severity === "warning").length, 0)
    const infos = reports.reduce((s, r) => s + r.issues.filter((i) => i.severity === "info").length, 0)
    const clean = reports.filter((r) => r.issues.length === 0).length

    console.log(`${type.toUpperCase()}S (${reports.length})`)
    console.log(`  Deterministic score: ${avgScore(reports, "deterministicScore")}/10`)
    if (ai) console.log(`  LLM score: ${avgScore(reports, "llmScore")}/10`)
    console.log(`  Clean (0 issues): ${clean}/${reports.length}`)
    console.log(`  Errors: ${errors}, Warnings: ${warnings}, Info: ${infos}`)

    // Top issues by frequency
    const issueCounts = new Map<string, number>()
    for (const r of reports) {
      for (const issue of r.issues) {
        const key = `${issue.message}`
        issueCounts.set(key, (issueCounts.get(key) || 0) + 1)
      }
    }
    const topIssues = Array.from(issueCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
    if (topIssues.length > 0) {
      console.log("  Top issues:")
      for (const [msg, count] of topIssues) {
        console.log(`    ${count}x — ${msg}`)
      }
    }

    // Worst docs
    const worst = [...reports].sort((a, b) => b.issues.length - a.issues.length).slice(0, 5)
    if (worst.length > 0 && worst[0].issues.length > 0) {
      console.log("  Worst docs:")
      for (const r of worst) {
        if (r.issues.length === 0) break
        console.log(`    ${r.slug}: ${r.issues.length} issues (det=${r.deterministicScore}${r.llmScore != null ? `, llm=${r.llmScore}` : ""})`)
      }
    }
    console.log()
  }

  // --- Save report ---
  writeFileSync(REPORT_PATH, JSON.stringify({
    generatedAt: new Date().toISOString(),
    dataset,
    mode: deterministicOnly ? "deterministic" : "hybrid",
    totalDocs: allReports.length,
    reports: allReports,
  }, null, 2))

  console.log(`Full report: ${REPORT_PATH}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
