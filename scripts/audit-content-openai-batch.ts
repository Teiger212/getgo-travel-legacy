/**
 * Phase 29 — Content Quality Audit via OpenAI Batch API
 *
 * Submits the same audit task as `audit-content-openai.ts` but uses the
 * Batch API: builds a JSONL of all requests, uploads it, creates a batch
 * job, polls for completion, downloads + parses the output JSONL.
 *
 * Why batch:
 *   - 50% cost discount across all tokens
 *   - 1-6h completion window (asynchronous, fine for one-off audits)
 *   - Doesn't burn the sync rate-limit budget
 *
 * Model: hardcoded to `gpt-5.4` (proven best on the A/B sample — fewer
 * false positives than mini, more usable suggested replacements).
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/audit-content-openai-batch.ts --limit 5
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/audit-content-openai-batch.ts --type both
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/audit-content-openai-batch.ts --resume batch_abc123
 *
 * Flags:
 *   --type cruise|tour|both   (default: both)
 *   --limit N                 (default: all; useful for end-to-end batch lifecycle test)
 *   --resume <batch_id>       (skip submit; just poll + download an existing batch)
 *   --poll-interval N         (seconds between poll attempts; default 60)
 */
import { createReadStream, mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"
import OpenAI from "openai"

// --- CLI args ---

const args = process.argv.slice(2)
const arg = (name: string, fallback?: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}
const typeFilter = (arg("--type", "both") ?? "both") as "cruise" | "tour" | "both"
const limit = Number.parseInt(arg("--limit", "0") ?? "0", 10) || undefined
const resumeBatchId = arg("--resume")
const pollInterval = Number.parseInt(arg("--poll-interval", "60") ?? "60", 10) * 1000

const MODEL = "gpt-5.4"

// --- Env guards ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const apiVersion = "2024-01-01"
const sanityToken = process.env.SANITY_API_TOKEN
const openaiKey = process.env.OPENAI_API_KEY

if (!projectId) exitErr("Missing NEXT_PUBLIC_SANITY_PROJECT_ID")
if (!sanityToken) exitErr("Missing SANITY_API_TOKEN")
if (!openaiKey) exitErr("Missing OPENAI_API_KEY")

function exitErr(msg: string): never {
  console.error(msg)
  process.exit(1)
}

// --- Clients ---

const sanity = createClient({ projectId, dataset, apiVersion, token: sanityToken, useCdn: false })
const openai = new OpenAI({ apiKey: openaiKey })

// --- Output ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
mkdirSync(OUT_DIR, { recursive: true })
const ts = new Date().toISOString().replace(/[:.]/g, "-")
const REPORT_PATH = resolve(OUT_DIR, `openai-audit-batch-${ts}.json`)
const JSONL_PATH = resolve(OUT_DIR, `openai-batch-input-${ts}.jsonl`)
const STATE_PATH = resolve(OUT_DIR, `openai-batch-state-${ts}.json`)

// --- Doc shapes ---

interface ItineraryDay {
  _key: string
  title?: string
  description?: string
  activities?: Array<{ _key: string; activity?: string }>
}
interface CabinType {
  _key: string
  name?: string
  description?: string
  amenities?: string[]
}
interface CruiseDoc {
  _id: string
  cruiseName: string
  description?: string
  highlights?: string[]
  itinerary?: ItineraryDay[]
  cabinTypes?: CabinType[]
}
interface TourDoc {
  _id: string
  tourName: string
  description?: string
  highlights?: string[]
  includes?: string[]
  excludes?: string[]
  itinerary?: ItineraryDay[]
}

const CRUISE_QUERY = `*[_type=="cruiseTranslation" && language=="en" && !(_id in path("drafts.**"))]{
  _id,
  "cruiseName": cruise->internalName,
  description,
  highlights,
  itinerary[]{ _key, title, description, activities[]{ _key, activity } },
  cabinTypes[]{ _key, name, description, amenities }
}`

const TOUR_QUERY = `*[_type=="tourTranslation" && language=="en" && !(_id in path("drafts.**"))]{
  _id,
  "tourName": tour->internalName,
  description,
  highlights,
  includes,
  excludes,
  itinerary[]{ _key, title, description, activities[]{ _key, activity } }
}`

// --- Prompt + schema (kept in sync with sync script) ---

const SYSTEM_PROMPT = `You are a content editor for GetGo Travel, a Vietnam travel agency website. You review CMS content for issues that would damage credibility with international travelers.

BRAND VOICE
- Friendly, Authentic, Expert. Knowledgeable local friend in Vietnam, NOT a faceless booking engine, NOT a luxury concierge.
- Conversational but professional. Second person, present tense, active voice.
- Genuinely enthusiastic, grounded in specifics, never salesy.
- "Ha Long" (two words, capitalized) — never "Halong" or "Ha long"
- "travelers" or "guests" — never "tourists" or "customers"

ANTI-PATTERNS TO FLAG
- Stranded escape characters: \\*, \\n, \\/, \\", &amp;, &nbsp;, etc.
- Stranded markdown that survived regex cleanup: orphan asterisks mid-sentence, unbalanced brackets, leftover ## or > markers
- Duplicated phrases (e.g. "by Flight\\\\* Flight separate" — same word twice)
- Hallucinated facts (impossible dates, made-up landmarks, internal contradictions)
- AI-slop tells: "delve into", "pivotal", "tapestry", "breathtaking journey", generic awe
- Passive voice and salesy hype
- Misspellings, broken sentences, ungrammatical fragments

DO NOT FLAG (legitimate travel-industry conventions)
- Meal codes like "B/L/D", "B/L", "L/D" (Breakfast/Lunch/Dinner shorthand)
- Time codes like "08:30 AM" or standard 24h time
- Numeric ratings like "5*" or "4*" (star ratings)

SEVERITY
- P0: factually wrong, broken/unintelligible text, or hallucinated detail. MUST FIX.
- P1: stranded artifact, duplicated phrase, off-brand voice, salesy hype. SHOULD FIX.
- P2: minor stylistic improvement (word choice, rhythm). NICE TO FIX.

OUTPUT FORMAT
Strict JSON only. No prose around it. For each issue, give a precise field path (e.g. "itinerary[1].description" or "highlights[2]") and a suggested replacement that you'd actually paste back into the field.

If the field looks fine, omit it. If the entire doc is clean, return an empty findings array.`

const FINDING_SCHEMA = {
  type: "json_schema",
  json_schema: {
    name: "audit_result",
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        findings: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              field: { type: "string" },
              severity: { type: "string", enum: ["P0", "P1", "P2"] },
              issue: { type: "string" },
              current: { type: "string" },
              suggested: { type: "string" },
            },
            required: ["field", "severity", "issue", "current", "suggested"],
          },
        },
      },
      required: ["findings"],
    },
  },
} as const

interface Finding {
  field: string
  severity: "P0" | "P1" | "P2"
  issue: string
  current: string
  suggested: string
}
interface DocResult {
  doc_id: string
  doc_type: "cruise" | "tour"
  doc_name: string
  findings: Finding[]
  error?: string
}

// --- Build a single batch JSONL line ---

function buildRequest(doc_type: "cruise" | "tour", doc: CruiseDoc | TourDoc): string {
  const userPrompt = `Review this ${doc_type} translation for issues. Return strict JSON.\n\n${JSON.stringify(doc, null, 2)}`
  const body = {
    model: MODEL,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    response_format: FINDING_SCHEMA,
  }
  return JSON.stringify({
    custom_id: `${doc_type}::${doc._id}`,
    method: "POST",
    url: "/v1/chat/completions",
    body,
  })
}

// --- Submit a fresh batch ---

async function submitBatch(): Promise<{ batchId: string; docNames: Map<string, { doc_type: "cruise" | "tour"; doc_name: string }> }> {
  const cruises = typeFilter === "tour" ? [] : await sanity.fetch<CruiseDoc[]>(CRUISE_QUERY)
  const tours = typeFilter === "cruise" ? [] : await sanity.fetch<TourDoc[]>(TOUR_QUERY)
  console.log(`[batch] fetched ${cruises.length} cruises + ${tours.length} tours from Sanity`)

  const cruiseSlice = limit ? cruises.slice(0, limit) : cruises
  const tourSlice = limit ? tours.slice(0, limit) : tours
  const items: Array<{ kind: "cruise" | "tour"; doc: CruiseDoc | TourDoc }> = [
    ...cruiseSlice.map((d) => ({ kind: "cruise" as const, doc: d })),
    ...tourSlice.map((d) => ({ kind: "tour" as const, doc: d })),
  ]
  console.log(`[batch] preparing ${items.length} requests`)

  // Track doc_name per custom_id for the final report (output JSONL only echoes custom_id)
  const docNames = new Map<string, { doc_type: "cruise" | "tour"; doc_name: string }>()
  const lines: string[] = []
  for (const { kind, doc } of items) {
    const doc_name = kind === "cruise" ? (doc as CruiseDoc).cruiseName : (doc as TourDoc).tourName
    docNames.set(`${kind}::${doc._id}`, { doc_type: kind, doc_name })
    lines.push(buildRequest(kind, doc))
  }

  writeFileSync(JSONL_PATH, `${lines.join("\n")}\n`)
  console.log(`[batch] wrote ${JSONL_PATH} (${lines.length} lines)`)

  console.log("[batch] uploading input file...")
  const file = await openai.files.create({
    file: createReadStream(JSONL_PATH),
    purpose: "batch",
  })
  console.log(`[batch] uploaded file_id=${file.id}`)

  console.log("[batch] creating batch job...")
  const batch = await openai.batches.create({
    input_file_id: file.id,
    endpoint: "/v1/chat/completions",
    completion_window: "24h",
    metadata: { phase: "29-content-cleanup", model: MODEL, type: typeFilter },
  })
  console.log(`[batch] created batch_id=${batch.id} status=${batch.status}`)

  // Persist state for resume + post-mortem
  writeFileSync(
    STATE_PATH,
    JSON.stringify(
      {
        batch_id: batch.id,
        input_file_id: file.id,
        model: MODEL,
        type: typeFilter,
        limit,
        submitted_at: new Date().toISOString(),
        doc_names: Array.from(docNames.entries()),
      },
      null,
      2,
    ),
  )
  console.log(`[batch] saved state to ${STATE_PATH}`)

  return { batchId: batch.id, docNames }
}

// --- Poll until terminal state ---

async function retrieveWithRetry(batchId: string, maxAttempts = 5): Promise<Awaited<ReturnType<typeof openai.batches.retrieve>>> {
  let lastErr: unknown
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await openai.batches.retrieve(batchId)
    } catch (err) {
      lastErr = err
      const wait = Math.min(30_000, 2_000 * 2 ** (attempt - 1))
      console.warn(`[batch] retrieve failed (attempt ${attempt}/${maxAttempts}): ${err instanceof Error ? err.message : String(err)} — retrying in ${wait / 1000}s`)
      await new Promise((r) => setTimeout(r, wait))
    }
  }
  throw lastErr
}

async function pollUntilDone(batchId: string): Promise<{ outputFileId: string | null; errorFileId: string | null; counts: { total: number; completed: number; failed: number } }> {
  console.log(`[batch] polling ${batchId} every ${pollInterval / 1000}s...`)
  while (true) {
    const b = await retrieveWithRetry(batchId)
    const c = b.request_counts
    console.log(`[batch] status=${b.status}  completed=${c?.completed ?? 0}/${c?.total ?? 0}  failed=${c?.failed ?? 0}`)
    if (b.status === "completed" || b.status === "failed" || b.status === "cancelled" || b.status === "expired") {
      return {
        outputFileId: b.output_file_id ?? null,
        errorFileId: b.error_file_id ?? null,
        counts: {
          total: c?.total ?? 0,
          completed: c?.completed ?? 0,
          failed: c?.failed ?? 0,
        },
      }
    }
    await new Promise((r) => setTimeout(r, pollInterval))
  }
}

// --- Download + parse output JSONL ---

async function downloadJsonl(fileId: string): Promise<string[]> {
  const response = await openai.files.content(fileId)
  const text = await response.text()
  return text.split("\n").filter((line) => line.trim().length > 0)
}

interface BatchOutputLine {
  custom_id: string
  response?: {
    status_code: number
    body?: {
      choices?: Array<{ message?: { content?: string } }>
    }
  }
  error?: { message?: string; code?: string } | null
}

function parseOutput(
  outputLines: string[],
  errorLines: string[],
  docNames: Map<string, { doc_type: "cruise" | "tour"; doc_name: string }>,
): DocResult[] {
  const results: DocResult[] = []

  for (const line of outputLines) {
    let parsed: BatchOutputLine
    try {
      parsed = JSON.parse(line)
    } catch {
      continue
    }
    const meta = docNames.get(parsed.custom_id)
    if (!meta) continue
    const content = parsed.response?.body?.choices?.[0]?.message?.content
    let findings: Finding[] = []
    if (content) {
      try {
        const obj = JSON.parse(content)
        findings = Array.isArray(obj.findings) ? obj.findings : []
      } catch (err) {
        results.push({
          doc_id: parsed.custom_id.split("::")[1] ?? parsed.custom_id,
          doc_type: meta.doc_type,
          doc_name: meta.doc_name,
          findings: [],
          error: `parse_error: ${err instanceof Error ? err.message : String(err)}`,
        })
        continue
      }
    }
    results.push({
      doc_id: parsed.custom_id.split("::")[1] ?? parsed.custom_id,
      doc_type: meta.doc_type,
      doc_name: meta.doc_name,
      findings,
    })
  }

  for (const line of errorLines) {
    let parsed: BatchOutputLine
    try {
      parsed = JSON.parse(line)
    } catch {
      continue
    }
    const meta = docNames.get(parsed.custom_id)
    if (!meta) continue
    results.push({
      doc_id: parsed.custom_id.split("::")[1] ?? parsed.custom_id,
      doc_type: meta.doc_type,
      doc_name: meta.doc_name,
      findings: [],
      error: parsed.error?.message ?? "unknown_error",
    })
  }

  return results
}

// --- Main ---

async function main() {
  console.log(`[batch] dataset=${dataset} model=${MODEL} type=${typeFilter} limit=${limit ?? "all"}`)

  let batchId: string
  let docNames: Map<string, { doc_type: "cruise" | "tour"; doc_name: string }>

  if (resumeBatchId) {
    console.log(`[batch] resuming batch ${resumeBatchId}`)
    batchId = resumeBatchId
    // For resume we don't have the in-memory map of doc names. We'll best-effort:
    // re-fetch from Sanity using the same filter to rebuild the map. Doc IDs are
    // stable so the custom_id mapping still works.
    const cruises = typeFilter === "tour" ? [] : await sanity.fetch<CruiseDoc[]>(CRUISE_QUERY)
    const tours = typeFilter === "cruise" ? [] : await sanity.fetch<TourDoc[]>(TOUR_QUERY)
    docNames = new Map()
    for (const d of cruises) docNames.set(`cruise::${d._id}`, { doc_type: "cruise", doc_name: d.cruiseName })
    for (const d of tours) docNames.set(`tour::${d._id}`, { doc_type: "tour", doc_name: d.tourName })
  } else {
    const submitted = await submitBatch()
    batchId = submitted.batchId
    docNames = submitted.docNames
  }

  const { outputFileId, errorFileId, counts } = await pollUntilDone(batchId)
  console.log(`[batch] terminal: completed=${counts.completed}/${counts.total} failed=${counts.failed}`)

  if (!outputFileId && !errorFileId) {
    console.error("[batch] no output or error file — batch may have failed entirely")
    process.exit(1)
  }

  const outputLines = outputFileId ? await downloadJsonl(outputFileId) : []
  const errorLines = errorFileId ? await downloadJsonl(errorFileId) : []
  console.log(`[batch] downloaded ${outputLines.length} output + ${errorLines.length} error lines`)

  const results = parseOutput(outputLines, errorLines, docNames)
  const totalFindings = results.reduce((sum, r) => sum + r.findings.length, 0)
  const errors = results.filter((r) => r.error).length
  const docsWithFindings = results.filter((r) => r.findings.length > 0).length
  const bySeverity = { P0: 0, P1: 0, P2: 0 } as Record<"P0" | "P1" | "P2", number>
  for (const r of results) for (const f of r.findings) bySeverity[f.severity] += 1

  const report = {
    metadata: {
      timestamp: new Date().toISOString(),
      batch_id: batchId,
      dataset,
      model: MODEL,
      total_docs_audited: results.length,
      docs_with_findings: docsWithFindings,
      total_findings: totalFindings,
      by_severity: bySeverity,
      errors,
    },
    results,
  }

  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2))
  console.log(`\n[batch] wrote ${REPORT_PATH}`)
  console.log(
    `[batch] ${docsWithFindings}/${results.length} docs have findings; ${totalFindings} total (P0=${bySeverity.P0} P1=${bySeverity.P1} P2=${bySeverity.P2}); ${errors} errors`,
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
