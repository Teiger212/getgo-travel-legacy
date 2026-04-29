/**
 * AnthropicProvider — Claude-based translation via forced tool-use.
 *
 * Locked decisions (CONTEXT.md + RESEARCH §3):
 *   - Default model: claude-haiku-4-5 — translation is IC work (mechanical
 *     once the system prompt + glossary are set). Cheap, fast, and the hash
 *     manifest gates re-translation so quality issues surface in review before
 *     they ever ship. Override per-run via I18N_MODEL env var or `--model <id>`
 *     on i18n-translate.ts (e.g. claude-sonnet-4-6 / claude-opus-4-7 for
 *     high-stakes content where a human will spot-check).
 *   - **Architectural rule (user directive 2026-04-29):** any future stage that
 *     does *orchestration*, *research*, or *planning* (e.g. a stage that loads
 *     context before translation, decides batch composition, or grades output)
 *     should use Opus. Only the IC translation call uses Haiku.
 *   - Output: forced tool-use (`tool_choice: { type: "tool", ... }`) — model
 *     cannot return prose around the JSON. Validated with zod before returning.
 *   - Determinism: temperature 0 so the hash-based skip is meaningful.
 *   - Concurrency: ≤4 parallel calls, ≤10 items per batch (rate-limit friendly
 *     and fits comfortably inside default tier quotas).
 *   - Retry: exponential backoff 1s → 2s → 4s → 8s, max 4 attempts. On a
 *     malformed batch (missing/extra/hallucinated id) retry once with halved size.
 *   - max_tokens: 8192 default; 16384 when blockContent dominates the batch.
 *   - System prompt comes from glossary.buildSystemPrompt — see that file for voice.
 */
import Anthropic from "@anthropic-ai/sdk"
import { z } from "zod"
import { buildSystemPrompt } from "../glossary"
import type {
  TranslateBatchOpts,
  TranslationItem,
  TranslationProvider,
  TranslationResult,
} from "./types"

const DEFAULT_MODEL: Anthropic.Model = "claude-haiku-4-5"
const MODEL: Anthropic.Model = (process.env.I18N_MODEL as Anthropic.Model) || DEFAULT_MODEL
const TOOL_NAME = "submit_translations"
const MAX_BATCH = 10
const MAX_CONCURRENCY = 4
const MAX_RETRIES = 4
const LARGE_TEXT_THRESHOLD = 5000 // chars in source, switches max_tokens to 16384

const TRANSLATE_TOOL: Anthropic.Tool = {
  name: TOOL_NAME,
  description:
    "Submit translations for a batch of items. Output every item id from the input exactly once.",
  input_schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string", description: "Item id, copied verbatim from the input." },
            fields: {
              type: "object",
              description:
                "Map of fieldName → translated value. String fields → string. blockContent fields → array of {id, text} (translate `text`, preserve `id`). stringArray fields → array of strings (same length, same order). Keyed-record fields (e.g. `itinerary[].title`) → array of {_key, value} where each `_key` is preserved verbatim and only `value` is translated to the target locale.",
              additionalProperties: true,
            },
          },
          required: ["id", "fields"],
        },
      },
    },
    required: ["items"],
  },
}

// Defensive zod schema for the parsed tool input — Pitfall #4.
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

/** Tiny inline concurrency limiter — no p-limit dep. */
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
  client: Anthropic,
  batch: TranslationItem[],
  opts: TranslateBatchOpts,
  systemPrompt: string,
  attempt: number,
): Promise<TranslationResult[]> {
  const maxTokens = totalSourceChars(batch) > LARGE_TEXT_THRESHOLD ? 16384 : 8192

  const userPayload = JSON.stringify({
    sourceLocale: opts.sourceLocale,
    targetLocale: opts.targetLocale,
    items: batch,
  })

  let lastErr: unknown = null
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      const res = await client.messages.create({
        model: MODEL,
        max_tokens: maxTokens,
        temperature: 0,
        system: systemPrompt,
        tools: [TRANSLATE_TOOL],
        tool_choice: { type: "tool", name: TOOL_NAME },
        messages: [{ role: "user", content: userPayload }],
      })

      const toolUse = res.content.find(
        (b): b is Anthropic.ToolUseBlock => b.type === "tool_use" && b.name === TOOL_NAME,
      )
      if (!toolUse) {
        throw new Error("anthropic: no tool_use block in response")
      }
      const parsed = ResultsSchema.safeParse(toolUse.input)
      if (!parsed.success) {
        throw new Error(`anthropic: tool input failed schema validation: ${parsed.error.message}`)
      }

      const inIds = new Set(batch.map((b) => b.id))
      const outIds = new Set(parsed.data.items.map((b) => b.id))
      const missing = [...inIds].filter((id) => !outIds.has(id))
      const hallucinated = [...outIds].filter((id) => !inIds.has(id))
      if (missing.length || hallucinated.length) {
        throw new Error(
          `anthropic: id mismatch (missing=${missing.length}, hallucinated=${hallucinated.length})`,
        )
      }

      return parsed.data.items as TranslationResult[]
    } catch (err) {
      lastErr = err
      const isRate =
        err instanceof Anthropic.RateLimitError ||
        (err instanceof Anthropic.APIError && err.status !== undefined && err.status >= 500)
      const wait = 1000 * 2 ** i
      if (i < MAX_RETRIES - 1) {
        // Always backoff on retryable; for malformed batch errors also backoff
        // to give the model a chance to settle. On the last malformed retry,
        // the caller (translateBatch) will halve the batch size.
        if (isRate) {
          await delay(wait)
          continue
        }
        // Non-rate error — try once more with backoff before bubbling up
        if (i < 1) {
          await delay(wait)
          continue
        }
      }
      break
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error(`anthropic: batch failed (attempt ${attempt})`)
}

export class AnthropicProvider implements TranslationProvider {
  private client: Anthropic

  constructor(client?: Anthropic) {
    // Reads ANTHROPIC_API_KEY from env automatically.
    this.client = client ?? new Anthropic()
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
        // On malformed batch, retry once with halved size before giving up.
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
