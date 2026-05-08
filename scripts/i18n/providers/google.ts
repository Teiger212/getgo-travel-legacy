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
import { GoogleGenAI } from "@google/genai"
import { z } from "zod"
import { buildSystemPrompt } from "../glossary"
import type {
  TranslateBatchOpts,
  TranslationItem,
  TranslationProvider,
  TranslationResult,
} from "./types"

const DEFAULT_MODEL = "gemini-3-flash-preview"
const MODEL = process.env.I18N_GOOGLE_MODEL || DEFAULT_MODEL
const MAX_BATCH = 10
const MAX_CONCURRENCY = 4
const MAX_RETRIES = 4
const LARGE_TEXT_THRESHOLD = 5000 // chars in source, switches max_output_tokens to 16384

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

function extractFirstJsonObject(s: string): string {
  const start = s.indexOf("{")
  if (start < 0) return s
  let depth = 0
  let inString = false
  let isEscape = false
  for (let i = start; i < s.length; i++) {
    const c = s[i]
    if (isEscape) {
      isEscape = false
      continue
    }
    if (c === "\\" && inString) {
      isEscape = true
      continue
    }
    if (c === '"') {
      inString = !inString
      continue
    }
    if (inString) continue
    if (c === "{") depth++
    else if (c === "}") {
      depth--
      if (depth === 0) return s.slice(start, i + 1)
    }
  }
  return s.slice(start)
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

  // Localized instructions for Gemini since we don't have tool-use forcing.
  // The shared system prompt references the Anthropic `submit_translations` tool;
  // here we override that with an explicit JSON-shape instruction.
  const userPayload = [
    'Output JSON exactly in this shape: {"items":[{"id":"<input id verbatim>","fields":{"<fieldName>":<translatedValue>}}, ...]}.',
    "Each input item id must appear in items exactly once. Do not include prose, markdown, or commentary outside the JSON.",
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
      // Note: we intentionally do NOT pass `responseSchema` here.
      // Gemini's structured-output schema enforces `properties: {}` literally
      // (the SDK strips `additionalProperties`, see node_modules/@google/genai
      // index.cjs comment "additionalProperties is not included in JSONSchema,
      // skipping it"). The translation `fields` map is dynamic per doc-type,
      // so a strict schema collapses output to empty objects. We rely on
      // `responseMimeType: application/json` + the prompt instructions in
      // glossary.buildSystemPrompt + post-hoc zod validation, mirroring the
      // OpenAI provider's open-shape approach for the inner map.
      const res = await client.models.generateContent({
        model: MODEL,
        contents: userPayload,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0,
          maxOutputTokens,
          responseMimeType: "application/json",
          // Disable Gemini 2.5's thinking budget. Thinking tokens count toward
          // maxOutputTokens, so on multi-doc batches they eat the budget and
          // the JSON gets truncated mid-string. Same fix we applied in
          // scripts/extract-and-compare.ts after seeing identical failures.
          thinkingConfig: { thinkingBudget: 0 },
        },
      })
      const latencyMs = Date.now() - start

      const text = res.text
      if (!text) {
        throw new Error("google: empty response text")
      }
      // Gemini occasionally appends a second object or stray prose after the
      // primary JSON despite responseMimeType=application/json. Slice to the
      // first balanced top-level {...} before parsing.
      let parsedJson: unknown
      try {
        parsedJson = JSON.parse(extractFirstJsonObject(text))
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
