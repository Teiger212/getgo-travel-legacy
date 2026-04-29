/**
 * LLM-as-judge — Anthropic Opus 4.7 grades each translation on 4 axes.
 *
 * Architecture rule (user directive 2026-04-29): plan/grade stages use Opus.
 * IC translation stays on Haiku/Flash/Mini. The judge runs once per
 * (provider × locale) per benchmark — slow + expensive but rare. ~$0.10–0.30
 * per benchmark run total, well under the $1.50 cap.
 *
 * Forced tool-use (cannot return prose around scores), temperature 0 for
 * reproducibility. Each item is scored 1–5 on:
 *   - fluency:  Does the translation read naturally?
 *   - register: Friendly/Authentic/Expert tone preserved?
 *   - glossary: Brand glossary respected (no scam framing, etc)?
 *   - naturalness: Does it sound like a local-language travel writer wrote it?
 *
 * Aggregated to 0–30 pts (avg of 4 axes ÷ 5 × 30, rounded).
 */
import Anthropic from "@anthropic-ai/sdk"
import { z } from "zod"
import type { TranslationItem, TranslationResult } from "../providers/types"

const DEFAULT_JUDGE_MODEL: Anthropic.Model = "claude-opus-4-7"
const JUDGE_MODEL: Anthropic.Model =
  (process.env.I18N_JUDGE_MODEL as Anthropic.Model) || DEFAULT_JUDGE_MODEL

const TOOL_NAME = "submit_grades"

const JUDGE_TOOL: Anthropic.Tool = {
  name: TOOL_NAME,
  description:
    "Submit per-item grades on 4 axes (each 1-5). Output every item id from the input exactly once.",
  input_schema: {
    type: "object",
    properties: {
      grades: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string", description: "Item id, copied verbatim from the input." },
            fluency: {
              type: "integer",
              description: "1 (broken/unreadable) → 5 (native-speaker fluent).",
            },
            register: {
              type: "integer",
              description:
                "1 (wrong tone, salesy/cold) → 5 (Friendly/Authentic/Expert local-guide voice).",
            },
            glossary: {
              type: "integer",
              description:
                "1 (forbidden terms or anti-patterns appear) → 5 (brand glossary fully respected).",
            },
            naturalness: {
              type: "integer",
              description: "1 (sounds machine-translated) → 5 (reads like a native travel writer).",
            },
            rationale: {
              type: "string",
              description: "One short sentence per item; cite specific phrases that drove scores.",
            },
          },
          required: ["id", "fluency", "register", "glossary", "naturalness", "rationale"],
        },
      },
    },
    required: ["grades"],
  },
}

const GradesSchema = z.object({
  grades: z.array(
    z.object({
      id: z.string(),
      fluency: z.number().int().min(1).max(5),
      register: z.number().int().min(1).max(5),
      glossary: z.number().int().min(1).max(5),
      naturalness: z.number().int().min(1).max(5),
      rationale: z.string(),
    }),
  ),
})

export interface ItemGrade {
  id: string
  fluency: number
  register: number
  glossary: number
  naturalness: number
  rationale: string
}

export interface JudgeReport {
  /** Per-provider aggregated score (0-30). */
  score: number
  /** Per-item grades (for the failure detail section of the report). */
  grades: ItemGrade[]
  /** Wall-clock latency of the judge call. */
  latencyMs: number
  /** Tokens consumed by the judge call. */
  tokensIn: number
  tokensOut: number
}

const JUDGE_MAX_PTS = 30

const SYSTEM_PROMPT = [
  "You are a senior localization reviewer for a small Vietnam travel agency.",
  "",
  'BRAND VOICE: "Friendly, Authentic, Expert" — an approachable local guide. Conversational but professional. Second person, present tense, active voice. Genuinely enthusiastic, grounded in specifics, never salesy.',
  "",
  "ANTI-PATTERNS to penalize on the glossary axis:",
  '  - Scam-anxiety framing ("avoid scams", "scam-free"); the brand wins trust through clean design + concrete proof.',
  '  - Claims founders personally answer ("our team" is the correct framing).',
  '  - Cheap travel-site clichés ("book now and save", "limited time", "unbeatable price").',
  '  - Wrong proper-noun renderings: in non-Latin scripts, the brand keeps Latin source forms for "Ha Long" and "Lantern Route" (no 下龙, 하롱, ハロン etc).',
  "",
  "GRADING: Score every translation on 4 axes (each 1-5):",
  "  fluency      — Does the target read naturally? Grammatical, well-formed sentences.",
  "  register     — Friendly/Authentic/Expert tone preserved?",
  "  glossary     — Brand glossary + anti-pattern compliance.",
  "  naturalness  — Could a native-language travel writer have written this?",
  "",
  "Be honest and discriminating. A 5 means 'as good as a paid native translator'. A 3 means 'usable with small edits'. A 1 means 'do not ship'.",
  "",
  "Return grades via the submit_grades tool. The tool input must include every input id exactly once. Do not include prose, markdown, or commentary outside the tool call.",
].join("\n")

/**
 * Truncate a value to a string for inclusion in the judge prompt. Long
 * blockContent shouldn't blow out the context window.
 */
function stringifyForPrompt(value: unknown, max = 1500): string {
  let s: string
  if (typeof value === "string") s = value
  else s = JSON.stringify(value)
  if (s.length > max) s = `${s.slice(0, max)}…[truncated]`
  return s
}

function flattenItem(fields: Record<string, unknown>): string {
  const lines: string[] = []
  for (const [k, v] of Object.entries(fields)) {
    lines.push(`${k}: ${stringifyForPrompt(v)}`)
  }
  return lines.join("\n")
}

export interface JudgeOpts {
  sourceLocale: string
  targetLocale: string
  /** Provider being judged — used in the prompt so the model knows context. */
  providerName: string
  client?: Anthropic
}

/**
 * Score a provider's output via Opus. Submits all items in a single call
 * (judge cost stays small; one call per provider per benchmark run).
 */
export async function judgeTranslations(
  sourceItems: TranslationItem[],
  results: TranslationResult[],
  opts: JudgeOpts,
): Promise<JudgeReport> {
  if (sourceItems.length === 0 || results.length === 0) {
    return { score: 0, grades: [], latencyMs: 0, tokensIn: 0, tokensOut: 0 }
  }

  const client = opts.client ?? new Anthropic()
  const itemById = new Map(sourceItems.map((i) => [i.id, i]))

  const userPayload = {
    sourceLocale: opts.sourceLocale,
    targetLocale: opts.targetLocale,
    providerName: opts.providerName,
    items: results
      .map((r) => {
        const src = itemById.get(r.id)
        if (!src) return null
        return {
          id: r.id,
          source: flattenItem(src.fields),
          translation: flattenItem(r.fields),
        }
      })
      .filter(Boolean),
  }

  const start = Date.now()
  const res = await client.messages.create({
    model: JUDGE_MODEL,
    max_tokens: 8192,
    temperature: 0,
    system: SYSTEM_PROMPT,
    tools: [JUDGE_TOOL],
    tool_choice: { type: "tool", name: TOOL_NAME },
    messages: [{ role: "user", content: JSON.stringify(userPayload) }],
  })
  const latencyMs = Date.now() - start

  const toolUse = res.content.find(
    (b): b is Anthropic.ToolUseBlock => b.type === "tool_use" && b.name === TOOL_NAME,
  )
  if (!toolUse) {
    throw new Error("judge: no tool_use block in response")
  }
  const parsed = GradesSchema.safeParse(toolUse.input)
  if (!parsed.success) {
    throw new Error(`judge: tool input failed schema validation: ${parsed.error.message}`)
  }

  const grades = parsed.data.grades

  // Aggregate: avg of (fluency+register+glossary+naturalness) / 5 * 30
  let totalAxisPts = 0
  let n = 0
  for (const g of grades) {
    totalAxisPts += g.fluency + g.register + g.glossary + g.naturalness
    n += 4
  }
  const avgPerAxis = n === 0 ? 0 : totalAxisPts / n // 1..5
  const score = Math.round((avgPerAxis / 5) * JUDGE_MAX_PTS)

  return {
    score,
    grades,
    latencyMs,
    tokensIn: res.usage?.input_tokens ?? 0,
    tokensOut: res.usage?.output_tokens ?? 0,
  }
}
