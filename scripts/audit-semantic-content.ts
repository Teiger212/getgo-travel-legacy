/**
 * Semantic Content Quality Audit
 *
 * 3-layer audit for detecting content that doesn't belong in CMS fields:
 *   L1:   Enhanced deterministic checks (free, fast)
 *   L1.5: Statistical anomaly vs reference bank (free, fast)
 *   L2:   LLM semantic confirmation (Gemini Flash, ~$0.001/item)
 *
 * Usage:
 *   pnpm exec tsx scripts/audit-semantic-content.ts --build-reference
 *   pnpm exec tsx scripts/audit-semantic-content.ts
 *   pnpm exec tsx scripts/audit-semantic-content.ts --deterministic-only --type cruise
 *   pnpm exec tsx scripts/audit-semantic-content.ts --field includes --verbose
 *   pnpm exec tsx scripts/audit-semantic-content.ts --fix
 */

import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { GoogleGenAI } from "@google/genai"
import {
  createAuditClient,
  detectSource,
  fetchCruiseTranslations,
  fetchTourTranslations,
  type TranslationDoc,
} from "./lib/sanity-audit-client"
import {
  buildReferenceBank,
  getFieldMeta,
  loadReferenceBank,
  saveReferenceBank,
  scoreItem,
  scoreItemAnomaly,
  type ReferenceBank,
} from "./lib/reference-bank"
import { runSemanticChecks, type CheckResult, type Severity } from "./lib/semantic-checks"

// --- CLI ---

const args = process.argv.slice(2)
const arg = (name: string, fallback?: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}

const doBuildReference = args.includes("--build-reference")
const deterministicOnly = args.includes("--deterministic-only")
const verbose = args.includes("--verbose")
const generateFixes = args.includes("--fix")
const typeFilter = arg("--type") as "cruise" | "tour" | undefined
const fieldFilter = arg("--field")
const dataset = arg("--dataset", "staging") ?? "staging"
const limit = arg("--limit") ? Number.parseInt(arg("--limit")!) : undefined

const OUT_DIR = resolve(process.cwd(), "scripts/output")
mkdirSync(OUT_DIR, { recursive: true })

// --- Types ---

interface SemanticFinding {
  field: string
  severity: Severity
  issue: string
  current: string
  suggested: string
  layer: "L1" | "L1.5" | "L2"
  score?: number
  check?: string
}

interface DocResult {
  doc_id: string
  doc_type: "cruise" | "tour"
  doc_name: string
  parent_slug: string
  source: string
  findings: SemanticFinding[]
  summary: {
    totalItemsScanned: number
    l1Flags: number
    l15Flags: number
    l2Flags: number
  }
}

// --- Target fields ---

const TARGET_FIELDS: Array<{
  key: string
  extract: (doc: TranslationDoc, type: "cruise" | "tour") => Array<{ index: number; value: string; fieldPath: string }>
}> = [
  {
    key: "includes",
    extract: (doc) =>
      (doc.includes ?? []).map((v, i) => ({ index: i, value: v, fieldPath: `includes[${i}]` })),
  },
  {
    key: "excludes",
    extract: (doc) =>
      (doc.excludes ?? []).map((v, i) => ({ index: i, value: v, fieldPath: `excludes[${i}]` })),
  },
  {
    key: "highlights",
    extract: (doc) =>
      (doc.highlights ?? []).map((v, i) => ({ index: i, value: v, fieldPath: `highlights[${i}]` })),
  },
  {
    key: "bookingFeatures",
    extract: (doc) =>
      (doc.bookingFeatures ?? []).map((v, i) => ({
        index: i,
        value: v,
        fieldPath: `bookingFeatures[${i}]`,
      })),
  },
  {
    key: "cabinTypes.amenities",
    extract: (doc, type) => {
      if (type !== "cruise" || !doc.cabinTypes) return []
      const items: Array<{ index: number; value: string; fieldPath: string }> = []
      for (let ci = 0; ci < doc.cabinTypes.length; ci++) {
        const cabin = doc.cabinTypes[ci]
        for (let ai = 0; ai < (cabin.amenities ?? []).length; ai++) {
          items.push({
            index: ai,
            value: cabin.amenities![ai],
            fieldPath: `cabinTypes[${ci}].amenities[${ai}]`,
          })
        }
      }
      return items
    },
  },
]

// --- L2: LLM confirmation (prompt loaded from scripts/prompts/semantic-field-audit.md) ---

const PROMPT_PATH = resolve(__dirname, "prompts/semantic-field-audit.md")

function loadPromptTemplate(): string {
  return readFileSync(PROMPT_PATH, "utf-8")
}

/** Extract the field-specific guidance section from the prompt template */
function getFieldGuidance(template: string, fieldKey: string): string {
  // fieldKey is like "cruise.includes" — extract the field name
  const fieldName = fieldKey.split(".").pop() ?? fieldKey
  // Match ### fieldName\n...content...\n\n### (or end)
  const re = new RegExp(`### ${fieldName}\\n([\\s\\S]*?)(?=\\n### |$)`)
  const match = template.match(re)
  return match?.[1]?.trim() ?? ""
}

function buildLlmPrompt(
  template: string,
  fieldKey: string,
  productType: "cruise" | "tour",
  productName: string,
  validExamples: string[],
  items: Array<{ fieldPath: string; value: string }>,
): string {
  const fieldName = fieldKey.split(".").pop() ?? fieldKey
  const guidance = getFieldGuidance(template, fieldName)
  const examplesStr = validExamples.map((e) => `- ${e}`).join("\n")
  const itemsStr = items.map((item, i) => `${i + 1}. [${item.fieldPath}] "${item.value}"`).join("\n")

  // Extract the system + task sections, fill in template vars
  // We use the full template as the prompt, replacing placeholders
  let prompt = template
    // Strip the YAML-like header
    .replace(/^#.*\n\nVersion:.*\nModel:.*\nTemperature:.*\nThinking:.*\n/m, "")
    // Strip the field-specific guidance reference section at the bottom
    .replace(/\n---\n\n## Field-specific guidance[\s\S]*$/, "")

  prompt = prompt
    .replace(/\{\{fieldName\}\}/g, fieldName)
    .replace(/\{\{productType\}\}/g, productType)
    .replace(/\{\{productName\}\}/g, productName)
    .replace(/\{\{fieldGuidance\}\}/g, guidance)
    .replace(/\{\{validExamples\}\}/g, examplesStr)
    .replace(/\{\{itemList\}\}/g, itemsStr)

  return prompt
}

async function llmConfirmBatch(
  ai: GoogleGenAI,
  items: Array<{ fieldPath: string; value: string; fieldKey: string }>,
  bank: ReferenceBank,
  docType: "cruise" | "tour",
  docName: string,
): Promise<Map<string, { belongs: boolean; reason: string; confidence: number }>> {
  const results = new Map<string, { belongs: boolean; reason: string; confidence: number }>()

  if (items.length === 0) return results

  const template = loadPromptTemplate()

  // Group by field key to provide relevant examples
  const groups = new Map<string, typeof items>()
  for (const item of items) {
    if (!groups.has(item.fieldKey)) groups.set(item.fieldKey, [])
    groups.get(item.fieldKey)!.push(item)
  }

  for (const [fieldKey, fieldItems] of groups) {
    const examples = bank.fields[fieldKey]?.validExamples?.slice(0, 15) ?? []
    const prompt = buildLlmPrompt(template, fieldKey, docType, docName, examples, fieldItems)

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature: 0,
          thinkingConfig: { thinkingBudget: 0 },
          maxOutputTokens: 2000,
        },
      })

      const text = (response.text || "").trim().replace(/^```json?\n?/i, "").replace(/\n?```$/i, "")
      const parsed = JSON.parse(text) as Array<{
        index: number
        valid: boolean
        reason: string
        confidence: number
      }>

      for (const result of parsed) {
        const item = fieldItems[result.index - 1]
        if (item) {
          results.set(item.fieldPath, {
            belongs: result.valid,
            reason: result.reason,
            confidence: result.confidence ?? 0.5,
          })
        }
      }
    } catch {
      // LLM call failed — don't flag items (conservative)
      if (verbose) console.warn(`  LLM batch failed for ${fieldKey}`)
    }
  }

  return results
}

// --- Audit a single doc ---

function auditDoc(
  doc: TranslationDoc,
  type: "cruise" | "tour",
  bank: ReferenceBank | null,
): { findings: SemanticFinding[]; totalItems: number } {
  const findings: SemanticFinding[] = []
  let totalItems = 0

  for (const target of TARGET_FIELDS) {
    if (fieldFilter && target.key !== fieldFilter) continue

    const items = target.extract(doc, type)
    totalItems += items.length

    const fieldKey = `${type}.${target.key}`
    const meta = bank ? getFieldMeta(bank, fieldKey) : undefined

    for (const { value, fieldPath } of items) {
      if (!value || value.trim().length === 0) continue

      // Layer 1: deterministic
      const l1Results = runSemanticChecks(value, meta)
      for (const result of l1Results) {
        findings.push({
          field: fieldPath,
          severity: result.severity,
          issue: result.issue,
          current: value,
          suggested: "__REMOVE__",
          layer: "L1",
          check: result.check,
        })
      }

      // Layer 1.5: statistical (only if bank exists and L1 didn't flag)
      if (bank && l1Results.length === 0) {
        const anomaly = scoreItemAnomaly(value, fieldKey, bank)
        if (anomaly) {
          findings.push({
            field: fieldPath,
            severity: anomaly.severity,
            issue: anomaly.issue,
            current: value,
            suggested: "__REMOVE__",
            layer: "L1.5",
            score: scoreItem(value, fieldKey, bank),
            check: anomaly.check,
          })
        }
      }
    }
  }

  return { findings, totalItems }
}

// --- Main ---

async function main() {
  const client = createAuditClient({ dataset })

  // --- Build reference bank mode ---
  if (doBuildReference) {
    console.log("=== Building Reference Bank ===\n")
    const bank = await buildReferenceBank(client, dataset)
    saveReferenceBank(bank)
    return
  }

  // --- Audit mode ---
  console.log("=== Semantic Content Audit ===")
  console.log(`Dataset: ${dataset}`)
  console.log(`Mode: ${deterministicOnly ? "deterministic + statistical" : "hybrid (L1 + L1.5 + L2)"}`)
  if (typeFilter) console.log(`Type: ${typeFilter}`)
  if (fieldFilter) console.log(`Field: ${fieldFilter}`)
  if (limit) console.log(`Limit: ${limit}`)
  console.log()

  // Load reference bank
  let bank: ReferenceBank | null = null
  try {
    bank = loadReferenceBank()
    console.log(`Reference bank loaded (${bank.generatedAt}, v${bank.version})`)
  } catch {
    console.warn("No reference bank found — running L1 only (run --build-reference first)")
  }

  // LLM setup
  const ai = !deterministicOnly && process.env.GOOGLE_API_KEY
    ? new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY })
    : null
  if (!deterministicOnly && !ai) {
    console.warn("No GOOGLE_API_KEY — skipping L2")
  }

  // Fetch docs
  const docs: Array<{ doc: TranslationDoc; type: "cruise" | "tour" }> = []

  if (!typeFilter || typeFilter === "cruise") {
    const cruises = await fetchCruiseTranslations(client)
    for (const doc of cruises) docs.push({ doc, type: "cruise" })
  }
  if (!typeFilter || typeFilter === "tour") {
    const tours = await fetchTourTranslations(client)
    for (const doc of tours) docs.push({ doc, type: "tour" })
  }

  const toAudit = limit ? docs.slice(0, limit) : docs
  console.log(`\nAuditing ${toAudit.length} documents...\n`)

  const allResults: DocResult[] = []
  let totalFindings = 0
  let totalItemsScanned = 0

  for (let i = 0; i < toAudit.length; i++) {
    const { doc, type } = toAudit[i]
    const { findings, totalItems } = auditDoc(doc, type, bank)

    // L2: LLM semantic review
    // Sends items that passed L1+L1.5 to LLM for semantic classification,
    // plus confirms/rejects L1.5 borderline flags.
    let l2Flags = 0
    if (ai && bank) {
      // Collect all flagged field paths so we can find survivors
      const flaggedPaths = new Set(findings.map((f) => f.field))

      // Build list of items to send to LLM:
      // 1. L1.5 borderline items (for confirmation)
      // 2. Unflagged items (for discovery — catches "Where You'll Stay" etc.)
      const llmCandidates: Array<{ fieldPath: string; value: string; fieldKey: string }> = []

      // Add L1.5 borderline
      for (const f of findings) {
        if (f.layer === "L1.5" && f.score !== undefined && f.score >= 0.05 && f.score < 0.30) {
          llmCandidates.push({
            fieldPath: f.field,
            value: f.current,
            fieldKey: `${type}.${f.field.replace(/\[\d+\].*/, "")}`,
          })
        }
      }

      // Add survivors (items not flagged by L1 or L1.5)
      for (const target of TARGET_FIELDS) {
        if (fieldFilter && target.key !== fieldFilter) continue
        const items = target.extract(doc, type)
        for (const { value, fieldPath } of items) {
          if (!value || value.trim().length === 0) continue
          if (flaggedPaths.has(fieldPath)) continue // Already flagged
          llmCandidates.push({
            fieldPath,
            value,
            fieldKey: `${type}.${target.key}`,
          })
        }
      }

      if (llmCandidates.length > 0) {
        const docName = doc.name || doc.parentName || ""
        const llmResults = await llmConfirmBatch(ai, llmCandidates, bank, type, docName)

        // Process L1.5 findings — remove if LLM says valid
        for (let j = findings.length - 1; j >= 0; j--) {
          const f = findings[j]
          if (f.layer === "L1.5") {
            const llmResult = llmResults.get(f.field)
            if (llmResult?.belongs) {
              findings.splice(j, 1) // LLM confirmed it belongs — remove flag
            } else if (llmResult && !llmResult.belongs) {
              findings[j].layer = "L2"
              findings[j].issue += ` (LLM: ${llmResult.reason})`
              l2Flags++
            }
          }
        }

        // Process survivors — add findings for items LLM flagged as invalid
        for (const [fieldPath, result] of llmResults) {
          if (flaggedPaths.has(fieldPath)) continue // Already handled above
          if (!result.belongs && result.confidence >= 0.7) {
            const candidate = llmCandidates.find((c) => c.fieldPath === fieldPath)
            if (candidate) {
              findings.push({
                field: fieldPath,
                severity: result.confidence >= 0.9 ? "P0" : "P1",
                issue: `LLM: ${result.reason}`,
                current: candidate.value,
                suggested: "__REMOVE__",
                layer: "L2",
              })
              l2Flags++
            }
          }
        }
      }
    }

    const result: DocResult = {
      doc_id: doc._id,
      doc_type: type,
      doc_name: doc.name || doc.parentName || "",
      parent_slug: doc.parentSlug || "",
      source: detectSource(doc._id),
      findings,
      summary: {
        totalItemsScanned: totalItems,
        l1Flags: findings.filter((f) => f.layer === "L1").length,
        l15Flags: findings.filter((f) => f.layer === "L1.5").length,
        l2Flags,
      },
    }

    if (findings.length > 0) {
      allResults.push(result)
      totalFindings += findings.length
    }
    totalItemsScanned += totalItems

    // Progress
    if (verbose && findings.length > 0) {
      console.log(`  ${doc.parentSlug || doc._id}: ${findings.length} findings`)
      for (const f of findings) {
        console.log(`    [${f.layer}/${f.severity}] ${f.field}: ${f.issue}`)
        console.log(`      "${f.current.slice(0, 80)}${f.current.length > 80 ? "..." : ""}"`)
      }
    } else {
      const marker = findings.length === 0 ? "." : findings.length <= 3 ? "~" : "✗"
      process.stdout.write(marker)
      if ((i + 1) % 60 === 0) process.stdout.write(`\n`)
    }
  }

  if (!verbose) console.log()

  // --- Summary ---
  console.log("\n=== Summary ===\n")
  console.log(`Documents scanned: ${toAudit.length}`)
  console.log(`Documents with findings: ${allResults.length}`)
  console.log(`Total items scanned: ${totalItemsScanned}`)
  console.log(`Total findings: ${totalFindings}`)

  const bySeverity = { P0: 0, P1: 0, P2: 0 }
  const byLayer = { L1: 0, "L1.5": 0, L2: 0 }
  const byCheck = new Map<string, number>()

  for (const result of allResults) {
    for (const f of result.findings) {
      bySeverity[f.severity]++
      byLayer[f.layer]++
      byCheck.set(f.check || "unknown", (byCheck.get(f.check || "unknown") || 0) + 1)
    }
  }

  console.log(`\nBy severity: P0=${bySeverity.P0}, P1=${bySeverity.P1}, P2=${bySeverity.P2}`)
  console.log(`By layer: L1=${byLayer.L1}, L1.5=${byLayer["L1.5"]}, L2=${byLayer.L2}`)
  console.log(`\nTop checks:`)
  const topChecks = Array.from(byCheck.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10)
  for (const [check, count] of topChecks) {
    console.log(`  ${count}x ${check}`)
  }

  // Worst docs
  const worst = [...allResults].sort((a, b) => b.findings.length - a.findings.length).slice(0, 10)
  if (worst.length > 0) {
    console.log(`\nWorst documents:`)
    for (const r of worst) {
      console.log(`  ${r.parent_slug}: ${r.findings.length} findings (${r.doc_type}, source=${r.source})`)
    }
  }

  // --- Write report ---
  const ts = new Date().toISOString().replace(/[:.]/g, "-")
  const reportPath = resolve(OUT_DIR, `semantic-audit-${ts}.json`)

  writeFileSync(reportPath, JSON.stringify({
    metadata: {
      generatedAt: new Date().toISOString(),
      dataset,
      mode: deterministicOnly ? "deterministic" : "hybrid",
      referenceBank: bank ? { generatedAt: bank.generatedAt, version: bank.version } : null,
      totalDocs: toAudit.length,
      totalItemsScanned,
      totalFindings,
    },
    results: allResults,
  }, null, 2))

  console.log(`\nReport: ${reportPath}`)

  // --- Generate fixes file ---
  if (generateFixes && allResults.length > 0) {
    const fixPath = resolve(OUT_DIR, `semantic-fixes-${ts}.json`)
    writeFileSync(fixPath, JSON.stringify({
      metadata: {
        model: "semantic-audit-v1",
        dataset,
        total_docs_audited: toAudit.length,
      },
      results: allResults.map((r) => ({
        doc_id: r.doc_id,
        doc_type: r.doc_type,
        doc_name: r.doc_name,
        findings: r.findings.map((f) => ({
          field: f.field,
          severity: f.severity,
          issue: f.issue,
          current: f.current,
          suggested: f.suggested,
        })),
      })),
    }, null, 2))

    console.log(`Fixes file: ${fixPath}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
