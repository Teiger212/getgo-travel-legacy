/**
 * Step 4: LLM synthesis — read crosscheck + research data, produce REPORT.md + migrations.json
 * Uses Claude Haiku to interpret search results and pick best-fit region.
 *
 * Reads:  plans/tour-region-audit/crosscheck.json
 *         plans/tour-region-audit/research/{slug}.json
 * Writes: plans/tour-region-audit/REPORT.md
 *         plans/tour-region-audit/migrations.json
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import Anthropic from "@anthropic-ai/sdk"
import { readFileSync, writeFileSync, readdirSync, existsSync } from "fs"
import { resolve } from "path"

const anthropicKey = process.env.ANTHROPIC_API_KEY
let anthropic: Anthropic | null = null
try {
  if (anthropicKey) {
    anthropic = new Anthropic({ apiKey: anthropicKey })
  }
} catch {
  // Will fall back to crosscheck-only mode
}
const LLM_ENABLED = !!anthropic

const REGIONS = [
  { value: "halong", label: "Ha Long Bay" },
  { value: "hanoi", label: "Hanoi" },
  { value: "sapa", label: "Sapa & Northwest" },
  { value: "northeast", label: "Cao Bang & the Northeast" },
  { value: "ninhbinh", label: "Ninh Binh" },
  { value: "hue", label: "Hue & Central" },
  { value: "hoian", label: "Hoi An & Da Nang" },
  { value: "centralHighlands", label: "Central Highlands" },
  { value: "southCoast", label: "Nha Trang & the South Coast" },
  { value: "hochiminh", label: "Ho Chi Minh City" },
  { value: "mekong", label: "Mekong Delta" },
]

const REGION_LIST = REGIONS.map((r) => `${r.value} (${r.label})`).join(", ")

interface CrosscheckEntry {
  _id: string
  name: string
  slug: string
  currentRegion: string | null
  classification: string
  matchedRegions: string[]
  suggestedRegion: string | null
  reason: string
}

interface ResearchResult {
  _id: string
  name: string
  slug: string
  currentRegion: string | null
  classification: string
  crosscheckSuggestion: string | null
  searchQuery: string
  searchResults: Array<{ title: string; url: string; description: string }>
  error?: string
}

interface ReportEntry {
  index: number
  name: string
  currentRegion: string
  correct: boolean
  suggestedRegion: string | null
  confidence: "high" | "medium" | "low"
  notes: string
  sources: string
}

interface MigrationEntry {
  _id: string
  name: string
  currentRegion: string | null
  newRegion: string | null
  confidence: string
  status: "pending" | "manual-review"
}

async function llmClassify(research: ResearchResult): Promise<{
  region: string | null
  confidence: "high" | "medium" | "low"
  reasoning: string
}> {
  const snippets = research.searchResults
    .map((r, i) => `${i + 1}. "${r.title}" - ${r.description} (${r.url})`)
    .join("\n")

  if (!snippets) {
    return { region: null, confidence: "low", reasoning: "No search results found" }
  }
  if (!anthropic) {
    return { region: null, confidence: "low", reasoning: "LLM unavailable" }
  }

  const prompt = `You are classifying a Vietnam tour into one of 11 regions.

Tour name: "${research.name}"
Current assigned region: ${research.currentRegion || "none"}

Search results about this tour:
${snippets}

Available regions: ${REGION_LIST}

Based on the search results, which single region best fits this tour?
If the tour clearly spans multiple regions, say "multi-region".
If search results are irrelevant or inconclusive, say "unknown".

Reply in exactly this JSON format (no markdown):
{"region": "regionValue", "confidence": "high|medium|low", "reasoning": "one sentence explanation"}`

  const response = await anthropic!.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 200,
    messages: [{ role: "user", content: prompt }],
  })

  const text = response.content[0].type === "text" ? response.content[0].text : ""

  try {
    const parsed = JSON.parse(text)
    return {
      region: parsed.region === "multi-region" || parsed.region === "unknown" ? null : parsed.region,
      confidence: parsed.confidence || "low",
      reasoning: parsed.reasoning || "",
    }
  } catch {
    return { region: null, confidence: "low", reasoning: `Failed to parse LLM response: ${text}` }
  }
}

// Wrapper that catches API errors and falls back gracefully
async function safeLlmClassify(research: ResearchResult): Promise<{
  region: string | null
  confidence: "high" | "medium" | "low"
  reasoning: string
}> {
  try {
    return await llmClassify(research)
  } catch (err: any) {
    console.error(`    LLM error for "${research.name}": ${err.message}`)
    return { region: null, confidence: "low", reasoning: `LLM API error: ${err.message}` }
  }
}

// Simple promise pool
async function pool<T, R>(items: T[], concurrency: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = []
  let index = 0
  async function worker() {
    while (index < items.length) {
      const i = index++
      results[i] = await fn(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()))
  return results
}

function regionLabel(value: string | null): string {
  if (!value) return "(none)"
  return REGIONS.find((r) => r.value === value)?.label || value
}

async function main() {
  const baseDir = resolve(__dirname, "../plans/tour-region-audit")
  const crosscheckPath = resolve(baseDir, "crosscheck.json")
  const researchDir = resolve(baseDir, "research")

  const entries: CrosscheckEntry[] = JSON.parse(readFileSync(crosscheckPath, "utf-8"))

  // Load research files
  const researchMap = new Map<string, ResearchResult>()
  if (existsSync(researchDir)) {
    for (const file of readdirSync(researchDir)) {
      if (file.endsWith(".json")) {
        const data: ResearchResult = JSON.parse(readFileSync(resolve(researchDir, file), "utf-8"))
        researchMap.set(data.slug, data)
      }
    }
  }
  console.log(`Loaded ${entries.length} crosscheck entries, ${researchMap.size} research files\n`)

  // Process tours that were web-searched with LLM
  const toClassify = [...researchMap.values()].filter((r) => r.searchResults.length > 0)
  if (!LLM_ENABLED) {
    console.log(`LLM unavailable — using crosscheck results only (no API credits or key)`)
  }
  console.log(`Running LLM classification on ${LLM_ENABLED ? toClassify.length : 0} tours...`)

  const llmResults = new Map<string, Awaited<ReturnType<typeof llmClassify>>>()
  if (toClassify.length > 0 && LLM_ENABLED) {
    const classified = await pool(toClassify, 5, async (r) => {
      console.log(`  Classifying: ${r.name}`)
      const result = await safeLlmClassify(r)
      return { slug: r.slug, result }
    })
    for (const { slug, result } of classified) {
      llmResults.set(slug, result)
    }
  }

  // Build report and migrations
  const reportEntries: ReportEntry[] = []
  const migrations: MigrationEntry[] = []

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]
    const research = researchMap.get(entry.slug)
    const llm = llmResults.get(entry.slug)

    let correct = true
    let suggestedRegion: string | null = null
    let confidence: "high" | "medium" | "low" = "high"
    let notes = ""
    let sources = ""

    switch (entry.classification) {
      case "looks-correct":
        correct = true
        notes = "Destinations match region"
        confidence = "high"
        break

      case "obvious-mismatch":
        correct = false
        if (llm && llm.region) {
          suggestedRegion = llm.region
          confidence = llm.confidence
          notes = `Cross-check: ${entry.reason}. LLM: ${llm.reasoning}`
        } else {
          suggestedRegion = entry.suggestedRegion
          confidence = "high"
          notes = entry.reason
        }
        if (research) {
          sources = research.searchResults.map((r) => r.url).join(", ")
        }
        break

      case "multi-region":
        correct = true // keep current, flag for review
        notes = `Multi-region: ${entry.matchedRegions.map(regionLabel).join(", ")}`
        confidence = "medium"
        break

      case "non-vietnam":
        correct = false
        suggestedRegion = null
        notes = entry.reason
        confidence = "high"
        break

      case "needs-research":
        if (llm) {
          if (llm.region && llm.region !== entry.currentRegion) {
            correct = false
            suggestedRegion = llm.region
            confidence = llm.confidence
            notes = llm.reasoning
          } else if (llm.region === entry.currentRegion) {
            correct = true
            notes = `Verified by web search: ${llm.reasoning}`
            confidence = llm.confidence
          } else {
            correct = true // can't determine, keep current
            notes = `Inconclusive: ${llm.reasoning}`
            confidence = "low"
          }
          if (research) {
            sources = research.searchResults.map((r) => r.url).join(", ")
          }
        } else {
          correct = true
          notes = "No research results available"
          confidence = "low"
        }
        break
    }

    reportEntries.push({
      index: i + 1,
      name: entry.name,
      currentRegion: regionLabel(entry.currentRegion),
      correct,
      suggestedRegion: suggestedRegion ? regionLabel(suggestedRegion) : null,
      confidence,
      notes,
      sources,
    })

    if (!correct) {
      migrations.push({
        _id: entry._id,
        name: entry.name,
        currentRegion: entry.currentRegion,
        newRegion: suggestedRegion,
        confidence,
        status: entry.classification === "multi-region" ? "manual-review" : "pending",
      })
    }
  }

  // Write REPORT.md
  let report = "# Tour Region Audit Report\n\n"
  report += `Generated: ${new Date().toISOString()}\n\n`

  const correctCount = reportEntries.filter((r) => r.correct).length
  const incorrectCount = reportEntries.filter((r) => !r.correct).length
  report += `**Summary:** ${correctCount} correct, ${incorrectCount} need fixing, ${reportEntries.length} total\n\n`

  report += "| # | Tour Name | Current Region | Correct? | Suggested Region | Confidence | Notes | Sources |\n"
  report += "|---|-----------|---------------|----------|-----------------|------------|-------|---------|\n"

  for (const entry of reportEntries) {
    const correctStr = entry.correct ? "YES" : "**NO**"
    const suggested = entry.suggestedRegion || "-"
    const truncatedSources = entry.sources
      ? entry.sources.split(", ").slice(0, 2).map((u) => `[link](${u})`).join(", ")
      : "-"
    const truncatedNotes = entry.notes.length > 80 ? entry.notes.slice(0, 77) + "..." : entry.notes

    report += `| ${entry.index} | ${entry.name} | ${entry.currentRegion} | ${correctStr} | ${suggested} | ${entry.confidence} | ${truncatedNotes} | ${truncatedSources} |\n`
  }

  const reportPath = resolve(baseDir, "REPORT.md")
  writeFileSync(reportPath, report)
  console.log(`\nReport written to ${reportPath}`)

  // Write migrations.json
  const migrationsPath = resolve(baseDir, "migrations.json")
  writeFileSync(migrationsPath, JSON.stringify(migrations, null, 2))
  console.log(`Migrations written to ${migrationsPath} (${migrations.length} entries)`)
  console.log(`\nNext: review REPORT.md, then set status to "approved" in migrations.json for entries you want to fix.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
