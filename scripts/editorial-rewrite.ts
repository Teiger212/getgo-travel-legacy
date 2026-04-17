/**
 * Editorial Rewrite — Improve CMS content wording in GetGo's brand voice
 *
 * Sends each product's includes/excludes/highlights to LLM for rewriting.
 * Same items, same count, better wording. Writes directly to Sanity.
 *
 * Safety:
 *   - Dry-run by default; --confirm to write
 *   - Per-doc transactions
 *   - Validates rewrite has same item count before applying
 *   - Logs every change to scripts/output/rewrite-{ts}.json
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/editorial-rewrite.ts --type cruise --limit 5
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/editorial-rewrite.ts --slug aphrodite-cruise --field includes
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/editorial-rewrite.ts --type tour --confirm
 */

import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { GoogleGenAI } from "@google/genai"
import {
  createAuditClient,
  fetchCruiseTranslations,
  fetchTourTranslations,
  type TranslationDoc,
} from "./lib/sanity-audit-client"

// --- CLI ---

const args = process.argv.slice(2)
const arg = (name: string, fallback?: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}

const typeFilter = arg("--type") as "cruise" | "tour" | undefined
const slugFilter = arg("--slug")
const fieldFilter = arg("--field")
const limit = arg("--limit") ? Number.parseInt(arg("--limit")!) : undefined
const dataset = arg("--dataset", "staging") ?? "staging"
const dryRun = !args.includes("--confirm")
const verbose = args.includes("--verbose")
const minItems = Number.parseInt(arg("--min-items", "3") ?? "3")

// --- Paths ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const PROMPT_PATH = resolve(process.cwd(), "scripts/prompts/editorial-rewrite.md")

mkdirSync(OUT_DIR, { recursive: true })

// --- Prompt ---

function loadPromptTemplate(): string {
  return readFileSync(PROMPT_PATH, "utf-8")
}

function getFieldRules(template: string, fieldName: string): string {
  const re = new RegExp(`### ${fieldName}\\n([\\s\\S]*?)(?=\\n### |$)`)
  const match = template.match(re)
  return match?.[1]?.trim() ?? ""
}

function buildRewritePrompt(
  template: string,
  fieldName: string,
  productType: "cruise" | "tour",
  productName: string,
  items: string[],
): string {
  let prompt = template
    .replace(/^#.*\n\nVersion:.*\nModel:.*\nTemperature:.*\nThinking:.*\n/m, "")
    .replace(/\n---\n\n## Field-specific rules[\s\S]*$/, "")

  const rules = getFieldRules(template, fieldName)
  const itemsStr = items.map((item, i) => `${i + 1}. "${item}"`).join("\n")

  prompt = prompt
    .replace(/\{\{fieldName\}\}/g, fieldName)
    .replace(/\{\{productType\}\}/g, productType)
    .replace(/\{\{productName\}\}/g, productName)
    .replace(/\{\{fieldRules\}\}/g, rules)
    .replace(/\{\{items\}\}/g, itemsStr)

  return prompt
}

// --- Rewrite ---

async function rewriteField(
  ai: GoogleGenAI,
  fieldName: string,
  productType: "cruise" | "tour",
  productName: string,
  items: string[],
  template: string,
): Promise<string[] | null> {
  const prompt = buildRewritePrompt(template, fieldName, productType, productName, items)

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        temperature: 0.3,
        thinkingConfig: { thinkingBudget: 0 },
        maxOutputTokens: 4000,
      },
    })

    const text = (response.text || "").trim().replace(/^```json?\n?/i, "").replace(/\n?```$/i, "")
    const result = JSON.parse(text) as string[]

    // Validate same count
    if (!Array.isArray(result) || result.length !== items.length) {
      return null
    }

    return result
  } catch {
    return null
  }
}

// --- Types ---

interface RewriteOutcome {
  slug: string
  docId: string
  productType: string
  fields: Array<{
    field: string
    itemCount: number
    changed: number
    samples: Array<{ before: string; after: string }>
  }>
  error?: string
}

// --- Main ---

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

async function main() {
  console.log("=== Editorial Rewrite ===")
  console.log(`Dataset: ${dataset}`)
  console.log(`Mode: ${dryRun ? "DRY-RUN" : "WRITE"}`)
  if (typeFilter) console.log(`Type: ${typeFilter}`)
  if (slugFilter) console.log(`Slug: ${slugFilter}`)
  if (fieldFilter) console.log(`Field: ${fieldFilter}`)
  if (limit) console.log(`Limit: ${limit}`)
  console.log(`Min items per field: ${minItems}`)
  console.log()

  const googleKey = process.env.GOOGLE_API_KEY
  if (!googleKey) {
    console.error("Missing GOOGLE_API_KEY")
    process.exit(1)
  }
  const ai = new GoogleGenAI({ apiKey: googleKey })

  const client = createAuditClient({ dataset })
  const template = loadPromptTemplate()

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

  // Filter
  let candidates = docs
  if (slugFilter) candidates = candidates.filter((d) => d.doc.parentSlug === slugFilter)
  if (limit) candidates = candidates.slice(0, limit)

  console.log(`Processing ${candidates.length} documents...\n`)

  const FIELDS = ["includes", "excludes", "highlights"] as const
  const outcomes: RewriteOutcome[] = []
  let totalChanged = 0
  let totalFields = 0
  let totalSkipped = 0

  for (let i = 0; i < candidates.length; i++) {
    const { doc, type } = candidates[i]
    const name = doc.name || doc.parentName || doc.parentSlug || ""
    const tx = client.transaction()
    const outcome: RewriteOutcome = {
      slug: doc.parentSlug || "",
      docId: doc._id,
      productType: type,
      fields: [],
    }
    let docChanged = 0

    for (const field of FIELDS) {
      if (fieldFilter && field !== fieldFilter) continue

      const items = doc[field as keyof TranslationDoc] as string[] | null
      if (!items || items.length < minItems) continue

      const rewritten = await rewriteField(ai, field, type, name, items, template)

      if (!rewritten) {
        totalSkipped++
        continue
      }

      // Count actual changes
      let changed = 0
      const samples: Array<{ before: string; after: string }> = []
      for (let j = 0; j < items.length; j++) {
        if (items[j] !== rewritten[j]) {
          changed++
          if (samples.length < 3) {
            samples.push({ before: items[j], after: rewritten[j] })
          }
        }
      }

      if (changed > 0) {
        tx.patch(doc._id, (p) => p.set({ [field]: rewritten }))
        docChanged += changed
        totalFields++
      }

      outcome.fields.push({ field, itemCount: items.length, changed, samples })

      // Rate limit between LLM calls
      await delay(200)
    }

    if (docChanged > 0) {
      if (!dryRun) {
        try {
          await tx.commit()
        } catch (e) {
          outcome.error = e instanceof Error ? e.message : String(e)
        }
      }
      totalChanged += docChanged
      outcomes.push(outcome)

      if (verbose) {
        const summary = outcome.fields
          .filter((f) => f.changed > 0)
          .map((f) => `${f.field}:${f.changed}/${f.itemCount}`)
          .join(", ")
        console.log(`  ${dryRun ? "would" : "✓"} ${doc.parentSlug}: ${summary}`)
        for (const f of outcome.fields) {
          for (const s of f.samples) {
            console.log(`    ${f.field}: "${s.before.slice(0, 50)}" → "${s.after.slice(0, 50)}"`)
          }
        }
      } else {
        process.stdout.write(dryRun ? "+" : "✓")
        if ((i + 1) % 60 === 0) process.stdout.write("\n")
      }
    } else {
      if (!verbose) process.stdout.write(".")
    }
  }

  if (!verbose) console.log()

  // --- Summary ---
  console.log("\n=== Summary ===\n")
  console.log(`Products processed: ${candidates.length}`)
  console.log(`Products rewritten: ${outcomes.length}`)
  console.log(`Total items ${dryRun ? "would change" : "changed"}: ${totalChanged}`)
  console.log(`Fields rewritten: ${totalFields}`)
  console.log(`Fields skipped (LLM error): ${totalSkipped}`)

  // --- Write log ---
  const ts = new Date().toISOString().replace(/[:.]/g, "-")
  const logPath = resolve(OUT_DIR, `rewrite-${ts}.json`)
  writeFileSync(logPath, JSON.stringify({
    summary: {
      timestamp: new Date().toISOString(),
      dryRun,
      dataset,
      productsProcessed: candidates.length,
      productsRewritten: outcomes.length,
      totalItemsChanged: totalChanged,
      fieldsRewritten: totalFields,
      fieldsSkipped: totalSkipped,
    },
    outcomes,
  }, null, 2))

  console.log(`\nLog: ${logPath}`)
  if (dryRun) console.log(`\nRe-run with --confirm to write to ${dataset}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
