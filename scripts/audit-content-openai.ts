/**
 * Phase 29 — Content Quality Audit via OpenAI
 *
 * Reviews each English cruise + tour translation for:
 *   - Stranded markdown / escape artifacts (e.g. `\\*`, `\\n`, `&amp;`)
 *   - Off-brand voice (per docs/DESIGN.md)
 *   - Hallucinated or duplicated content
 *   - Stylistic noise that survived the regex pass
 *
 * Returns structured findings per doc. Does NOT mutate Sanity — the apply
 * step is `scripts/apply-content-fixes.ts` (separate, atomic, dry-run default).
 *
 * Usage (env loaded via dotenvx):
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/audit-content-openai.ts --limit 5
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/audit-content-openai.ts --type cruise
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/audit-content-openai.ts --type tour --model gpt-5-mini
 *
 * Flags:
 *   --type cruise|tour|both   (default: both)
 *   --limit N                 (default: all)
 *   --model NAME              (default: gpt-5-mini)
 *   --concurrency N           (default: 5)
 */
import { mkdirSync, writeFileSync } from "node:fs"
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
const model = arg("--model", "gpt-5-mini") ?? "gpt-5-mini"
const concurrency = Number.parseInt(arg("--concurrency", "5") ?? "5", 10) || 5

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
const REPORT_PATH = resolve(OUT_DIR, `openai-audit-${ts}.json`)

// --- Doc shapes (subset of cleanable fields) ---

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

// --- Queries ---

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

// --- Prompt ---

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

SEVERITY
- P0: factually wrong, broken/unintelligible text, or hallucinated detail. MUST FIX.
- P1: stranded artifact, duplicated phrase, off-brand voice, salesy hype. SHOULD FIX.
- P2: minor stylistic improvement (word choice, rhythm). NICE TO FIX.

OUTPUT FORMAT
Strict JSON only. No prose around it. For each issue, give a precise field path (e.g. "itinerary[1].description" or "highlights[2]") and a suggested replacement that you'd actually paste back into the field.

If the field looks fine, omit it. If the entire doc is clean, return an empty findings array.`

// JSON schema for structured outputs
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
              field: { type: "string", description: "Field path, e.g. itinerary[1].description" },
              severity: { type: "string", enum: ["P0", "P1", "P2"] },
              issue: { type: "string", description: "One-sentence problem description" },
              current: { type: "string", description: "The exact problematic substring" },
              suggested: { type: "string", description: "Replacement text" },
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

// --- Audit a single doc ---

async function auditDoc(
  doc_type: "cruise" | "tour",
  doc: CruiseDoc | TourDoc,
): Promise<DocResult> {
  const doc_name = doc_type === "cruise" ? (doc as CruiseDoc).cruiseName : (doc as TourDoc).tourName
  const userPrompt = `Review this ${doc_type} translation for issues. Return strict JSON.\n\n${JSON.stringify(doc, null, 2)}`

  try {
    const completion = await openai.chat.completions.create({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      // biome-ignore lint/suspicious/noExplicitAny: SDK type for response_format is loose
      response_format: FINDING_SCHEMA as any,
    })

    const raw = completion.choices[0]?.message?.content ?? "{}"
    const parsed = JSON.parse(raw)
    return {
      doc_id: doc._id,
      doc_type,
      doc_name,
      findings: Array.isArray(parsed.findings) ? parsed.findings : [],
    }
  } catch (err) {
    return {
      doc_id: doc._id,
      doc_type,
      doc_name,
      findings: [],
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

// --- Concurrency limiter ---

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
  onProgress?: (done: number, total: number) => void,
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let cursor = 0
  let done = 0
  const workers = Array.from({ length: limit }, async () => {
    while (true) {
      const i = cursor++
      if (i >= items.length) return
      results[i] = await fn(items[i], i)
      done += 1
      onProgress?.(done, items.length)
    }
  })
  await Promise.all(workers)
  return results
}

// --- Main ---

async function main() {
  console.log(`[audit] dataset=${dataset} model=${model} concurrency=${concurrency} limit=${limit ?? "all"} type=${typeFilter}`)

  const cruises = typeFilter === "tour" ? [] : await sanity.fetch<CruiseDoc[]>(CRUISE_QUERY)
  const tours = typeFilter === "cruise" ? [] : await sanity.fetch<TourDoc[]>(TOUR_QUERY)
  console.log(`[audit] fetched ${cruises.length} cruises + ${tours.length} tours`)

  const cruiseSlice = limit ? cruises.slice(0, limit) : cruises
  const tourSlice = limit ? tours.slice(0, limit) : tours

  const allItems: Array<{ kind: "cruise" | "tour"; doc: CruiseDoc | TourDoc }> = [
    ...cruiseSlice.map((d) => ({ kind: "cruise" as const, doc: d })),
    ...tourSlice.map((d) => ({ kind: "tour" as const, doc: d })),
  ]
  console.log(`[audit] auditing ${allItems.length} docs`)

  const startedAt = Date.now()
  const results = await runWithConcurrency(allItems, concurrency, ({ kind, doc }) => auditDoc(kind, doc), (done, total) => {
    if (done % 5 === 0 || done === total) {
      const elapsed = Math.round((Date.now() - startedAt) / 1000)
      const rate = done / Math.max(elapsed, 1)
      const eta = Math.round((total - done) / Math.max(rate, 0.001))
      console.log(`[audit] ${done}/${total} (${elapsed}s elapsed, ~${eta}s remaining)`)
    }
  })

  const totalFindings = results.reduce((sum, r) => sum + r.findings.length, 0)
  const errors = results.filter((r) => r.error).length
  const docsWithFindings = results.filter((r) => r.findings.length > 0).length
  const bySeverity = { P0: 0, P1: 0, P2: 0 } as Record<"P0" | "P1" | "P2", number>
  for (const r of results) for (const f of r.findings) bySeverity[f.severity] += 1

  const report = {
    metadata: {
      timestamp: new Date().toISOString(),
      dataset,
      model,
      total_docs_audited: results.length,
      docs_with_findings: docsWithFindings,
      total_findings: totalFindings,
      by_severity: bySeverity,
      errors,
      duration_seconds: Math.round((Date.now() - startedAt) / 1000),
    },
    results,
  }

  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2))
  console.log(`\n[audit] wrote ${REPORT_PATH}`)
  console.log(`[audit] ${docsWithFindings}/${results.length} docs have findings; ${totalFindings} total (P0=${bySeverity.P0} P1=${bySeverity.P1} P2=${bySeverity.P2}); ${errors} errors`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
