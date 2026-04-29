/**
 * OpenAIProvider — GPT-based translation via Structured Outputs (json_schema).
 *
 * Mirrors AnthropicProvider's shape (RESEARCH §3, ../anthropic.ts):
 *   - Default model: gpt-4o-mini — IC translation tier (cheap, fast,
 *     hash manifest gates re-translation). Override via I18N_OPENAI_MODEL or
 *     `--model <id>` (e.g. gpt-4o for high-stakes content).
 *   - Forced structured output via `response_format: { type: "json_schema",
 *     json_schema: { strict: false, ... } }`. We do NOT use strict mode —
 *     OpenAI's strict mode requires additionalProperties=false at every
 *     level, but the per-item `fields` map is dynamic per doc-type. The
 *     schema is passed as a hint (non-strict, additionalProperties: true on
 *     the dynamic node) and validated post-hoc with zod.
 *   - Determinism: temperature 0 so the hash-based skip is meaningful.
 *   - Concurrency: ≤4 parallel calls, ≤10 items per batch.
 *   - Retry: exponential backoff 1s → 2s → 4s → 8s, max 4 attempts. On a
 *     malformed batch (missing/extra/hallucinated id) retry once with halved size.
 *   - System prompt comes from glossary.buildSystemPrompt — verbatim, shared
 *     with AnthropicProvider and GoogleProvider. Do NOT fork.
 */
import OpenAI from "openai"
import { z } from "zod"
import { buildSystemPrompt } from "../glossary"
import type {
  TranslateBatchOpts,
  TranslationItem,
  TranslationProvider,
  TranslationResult,
} from "./types"

const DEFAULT_MODEL = "gpt-4o-mini"
const MODEL = process.env.I18N_OPENAI_MODEL || DEFAULT_MODEL
const MAX_BATCH = 10
const MAX_CONCURRENCY = 4
const MAX_RETRIES = 4
const LARGE_TEXT_THRESHOLD = 5000 // chars in source, switches max_completion_tokens to 16384

/**
 * OpenAI Structured Outputs schema. Strict mode is enforced at the outer
 * shape (every key in required, additionalProperties: false), but the
 * per-item `fields` map is dynamic so that node opts out of strict. zod
 * validates the actual payload after decode.
 */
const RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "fields"],
        properties: {
          id: { type: "string" },
          fields: {
            type: "object",
            additionalProperties: true,
          },
        },
      },
    },
  },
} as const

const ResultsSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      fields: z.record(z.string(), z.unknown()),
    }),
  ),
})

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function pLimit<T>(limit: number, tasks: Array<() => Promise<T>>): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const results: T[] = new Array(tasks.length)
    let nextIdx = 0
    let active = 0
    let settled = 0
    let rejected = false

    const launch = () => {
      while (!rejected && active < limit && nextIdx < tasks.length) {
        const i = nextIdx++
        active++
        tasks[i]().then(
          (v) => {
            results[i] = v
            active--
            settled++
            if (settled === tasks.length) resolve(results)
            else launch()
          },
          (err) => {
            if (rejected) return
            rejected = true
            reject(err)
          },
        )
      }
    }
    if (tasks.length === 0) resolve(results)
    else launch()
  })
}

function totalSourceChars(items: TranslationItem[]): number {
  let total = 0
  for (const item of items) {
    for (const value of Object.values(item.fields)) {
      if (typeof value === "string") {
        total += value.length
      } else if (Array.isArray(value)) {
        for (const v of value) {
          if (typeof v === "string") total += v.length
          else if (
            v &&
            typeof v === "object" &&
            typeof (v as { text?: unknown }).text === "string"
          ) {
            total += (v as { text: string }).text.length
          }
        }
      }
    }
  }
  return total
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size))
  }
  return out
}

async function callBatch(
  client: OpenAI,
  batch: TranslationItem[],
  opts: TranslateBatchOpts,
  systemPrompt: string,
  attempt: number,
): Promise<TranslationResult[]> {
  const maxCompletionTokens = totalSourceChars(batch) > LARGE_TEXT_THRESHOLD ? 16384 : 8192

  // Explicit shape instructions to keep stringArray + blockContent fields from
  // being dropped under non-strict json_schema. Mirrors the Google provider's
  // approach since neither provider has a strict-enforced dynamic-map schema.
  const userPayload = [
    'Output JSON exactly in this shape: {"items":[{"id":"<input id verbatim>","fields":{"<fieldName>":<translatedValue>}}, ...]}.',
    "Each input item id must appear in items exactly once. Translate every field present in the input — do not drop fields.",
    "For string fields output a string. For blockContent fields output an array of {id, text}. For stringArray fields output an array of strings (same length, same order). For keyed-record fields output an array of {_key, value} preserving _key verbatim.",
    "",
    JSON.stringify({
      sourceLocale: opts.sourceLocale,
      targetLocale: opts.targetLocale,
      items: batch,
    }),
  ].join("\n")

  let lastErr: unknown = null
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const start = Date.now()
      const res = await client.chat.completions.create({
        model: MODEL,
        max_completion_tokens: maxCompletionTokens,
        temperature: 0,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPayload },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "translation_batch",
            // strict: true would forbid additionalProperties anywhere, but the
            // per-item `fields` map is dynamic per doc-type. We pass the
            // schema as a hint (non-strict) and rely on zod for validation.
            strict: false,
            schema: RESPONSE_SCHEMA as unknown as Record<string, unknown>,
          },
        },
      })
      const latencyMs = Date.now() - start

      const content = res.choices[0]?.message?.content
      if (!content) {
        throw new Error("openai: empty response content")
      }
      let parsedJson: unknown
      try {
        parsedJson = JSON.parse(content)
      } catch (err) {
        throw new Error(
          `openai: failed to JSON.parse response: ${err instanceof Error ? err.message : String(err)}`,
        )
      }
      const parsed = ResultsSchema.safeParse(parsedJson)
      if (!parsed.success) {
        throw new Error(`openai: response failed schema validation: ${parsed.error.message}`)
      }

      const inIds = new Set(batch.map((b) => b.id))
      const outIds = new Set(parsed.data.items.map((b) => b.id))
      const missing = [...inIds].filter((id) => !outIds.has(id))
      const hallucinated = [...outIds].filter((id) => !inIds.has(id))
      if (missing.length || hallucinated.length) {
        throw new Error(
          `openai: id mismatch (missing=${missing.length}, hallucinated=${hallucinated.length})`,
        )
      }

      const usage = res.usage
      const tokensIn = usage?.prompt_tokens
      const tokensOut = usage?.completion_tokens
      return parsed.data.items.map((item) => ({
        ...item,
        provider: "openai" as const,
        tokensIn,
        tokensOut,
        latencyMs,
      }))
    } catch (err) {
      lastErr = err
      const isRate =
        err instanceof OpenAI.RateLimitError ||
        (err instanceof OpenAI.APIError && err.status !== undefined && err.status >= 500)
      const wait = 1000 * 2 ** i
      if (i < MAX_RETRIES - 1) {
        if (isRate) {
          await delay(wait)
          continue
        }
        if (i < 1) {
          await delay(wait)
          continue
        }
      }
      break
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`openai: batch failed (attempt ${attempt})`)
}

export class OpenAIProvider implements TranslationProvider {
  private clientOverride?: OpenAI
  private cachedClient?: OpenAI

  constructor(client?: OpenAI) {
    // Lazy: don't validate OPENAI_API_KEY at construction so the benchmark
    // dry-run can instantiate the provider without keys present.
    this.clientOverride = client
  }

  private get client(): OpenAI {
    if (this.clientOverride) return this.clientOverride
    if (this.cachedClient) return this.cachedClient
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OpenAIProvider: missing OPENAI_API_KEY in env")
    }
    this.cachedClient = new OpenAI()
    return this.cachedClient
  }

  async translateBatch(
    items: TranslationItem[],
    opts: TranslateBatchOpts,
  ): Promise<TranslationResult[]> {
    if (items.length === 0) return []
    const systemPrompt = buildSystemPrompt(opts.glossary, opts.targetLocale)
    const batches = chunk(items, MAX_BATCH)

    const tasks = batches.map((batch) => async () => {
      try {
        return await callBatch(this.client, batch, opts, systemPrompt, 1)
      } catch (err) {
        if (batch.length <= 1) throw err
        const half = Math.max(1, Math.floor(batch.length / 2))
        const left = await callBatch(this.client, batch.slice(0, half), opts, systemPrompt, 2)
        const right = await callBatch(this.client, batch.slice(half), opts, systemPrompt, 2)
        return [...left, ...right]
      }
    })

    const results = await pLimit(MAX_CONCURRENCY, tasks)
    return results.flat()
  }
}
