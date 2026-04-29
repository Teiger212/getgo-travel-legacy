/**
 * GoogleProvider — Gemini-based translation via structured JSON output.
 *
 * Mirrors AnthropicProvider's shape (RESEARCH §3, ../anthropic.ts):
 *   - Default model: gemini-2.5-flash — IC translation tier (cheap, fast,
 *     hash manifest gates re-translation). Override via I18N_GOOGLE_MODEL or
 *     `--model <id>` (e.g. gemini-2.5-pro for high-stakes content).
 *   - Forced structured output via responseMimeType=application/json +
 *     responseSchema. Model cannot return prose around the JSON. Validated
 *     with zod before returning.
 *   - Determinism: temperature 0 so the hash-based skip is meaningful.
 *   - Concurrency: ≤4 parallel calls, ≤10 items per batch.
 *   - Retry: exponential backoff 1s → 2s → 4s → 8s, max 4 attempts. On a
 *     malformed batch (missing/extra/hallucinated id) retry once with halved size.
 *   - System prompt comes from glossary.buildSystemPrompt — verbatim, shared
 *     with AnthropicProvider and OpenAIProvider. Do NOT fork.
 */
import { GoogleGenAI, Type } from "@google/genai"
import { z } from "zod"
import { buildSystemPrompt } from "../glossary"
import type {
  TranslateBatchOpts,
  TranslationItem,
  TranslationProvider,
  TranslationResult,
} from "./types"

const DEFAULT_MODEL = "gemini-2.5-flash"
const MODEL = process.env.I18N_GOOGLE_MODEL || DEFAULT_MODEL
const MAX_BATCH = 10
const MAX_CONCURRENCY = 4
const MAX_RETRIES = 4
const LARGE_TEXT_THRESHOLD = 5000 // chars in source, switches max_output_tokens to 16384

/**
 * Gemini structured-output schema. Note `fields` uses an empty `properties`
 * map: Gemini's JSON Schema flavor (OpenAPI 3.0.3) requires properties to
 * exist on OBJECT, but the per-item field map is dynamic per doc. We declare
 * an open object and validate the actual shape with zod after the call.
 */
const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          fields: {
            type: Type.OBJECT,
            properties: {},
          },
        },
        required: ["id", "fields"],
      },
    },
  },
  required: ["items"],
}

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
  client: GoogleGenAI,
  batch: TranslationItem[],
  opts: TranslateBatchOpts,
  systemPrompt: string,
  attempt: number,
): Promise<TranslationResult[]> {
  const maxOutputTokens = totalSourceChars(batch) > LARGE_TEXT_THRESHOLD ? 16384 : 8192

  const userPayload = JSON.stringify({
    sourceLocale: opts.sourceLocale,
    targetLocale: opts.targetLocale,
    items: batch,
  })

  let lastErr: unknown = null
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const start = Date.now()
      const res = await client.models.generateContent({
        model: MODEL,
        contents: userPayload,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0,
          maxOutputTokens,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      })
      const latencyMs = Date.now() - start

      const text = res.text
      if (!text) {
        throw new Error("google: empty response text")
      }
      let parsedJson: unknown
      try {
        parsedJson = JSON.parse(text)
      } catch (err) {
        throw new Error(
          `google: failed to JSON.parse response: ${err instanceof Error ? err.message : String(err)}`,
        )
      }
      const parsed = ResultsSchema.safeParse(parsedJson)
      if (!parsed.success) {
        throw new Error(`google: response failed schema validation: ${parsed.error.message}`)
      }

      const inIds = new Set(batch.map((b) => b.id))
      const outIds = new Set(parsed.data.items.map((b) => b.id))
      const missing = [...inIds].filter((id) => !outIds.has(id))
      const hallucinated = [...outIds].filter((id) => !inIds.has(id))
      if (missing.length || hallucinated.length) {
        throw new Error(
          `google: id mismatch (missing=${missing.length}, hallucinated=${hallucinated.length})`,
        )
      }

      const usage = res.usageMetadata
      const tokensIn = usage?.promptTokenCount
      const tokensOut = usage?.candidatesTokenCount
      return parsed.data.items.map((item) => ({
        ...item,
        provider: "google" as const,
        tokensIn,
        tokensOut,
        latencyMs,
      }))
    } catch (err) {
      lastErr = err
      // Gemini SDK throws plain Errors; treat any non-final attempt as retryable
      // with backoff. The caller halves the batch on persistent malformed output.
      const wait = 1000 * 2 ** i
      if (i < MAX_RETRIES - 1) {
        await delay(wait)
        continue
      }
      break
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`google: batch failed (attempt ${attempt})`)
}

export class GoogleProvider implements TranslationProvider {
  private clientOverride?: GoogleGenAI
  private cachedClient?: GoogleGenAI

  constructor(client?: GoogleGenAI) {
    // Lazy: don't validate the API key at construction time so the
    // benchmark dry-run can instantiate the provider without keys present.
    this.clientOverride = client
  }

  private get client(): GoogleGenAI {
    if (this.clientOverride) return this.clientOverride
    if (this.cachedClient) return this.cachedClient
    const apiKey = process.env.GOOGLE_GENAI_API_KEY ?? process.env.GOOGLE_API_KEY
    if (!apiKey) {
      throw new Error("GoogleProvider: missing GOOGLE_GENAI_API_KEY (or GOOGLE_API_KEY) in env")
    }
    this.cachedClient = new GoogleGenAI({ apiKey })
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
