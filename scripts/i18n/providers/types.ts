/**
 * Translation provider interface — pluggable so OpenAI / Google / etc. can be
 * added later without refactoring the CLI scripts. v1 ships AnthropicProvider only.
 */
import type { Glossary } from "../glossary"

export type { Glossary }

export interface TranslationItem {
  /** Unique id, e.g. "cruise-bai-tho-vi/highlights[0]" or "tour-x-vi/itinerary[abc].title". */
  id: string
  /** Map of fieldName → source value (string, string[], or PT span list). */
  fields: Record<string, unknown>
}

export interface TranslationResult {
  /** Same id from the matching TranslationItem. */
  id: string
  /** Map of fieldName → translated value. Same shape/length as input. */
  fields: Record<string, unknown>
  /** Provider that produced this result. Optional, populated by benchmark runs. */
  provider?: ProviderName
  /** Input tokens consumed for this item's batch. Provider-attributed; benchmarks only. */
  tokensIn?: number
  /** Output tokens consumed for this item's batch. Provider-attributed; benchmarks only. */
  tokensOut?: number
  /** Wall-clock latency in ms for the batch that produced this item. Benchmarks only. */
  latencyMs?: number
  /** USD cost attributed to this item's batch (per-MTok pricing × tokens). Benchmarks only. */
  cost?: number
}

/** Discriminator used by benchmark runs to attribute results to a provider. */
export type ProviderName = "anthropic" | "google" | "openai"

export interface TranslateBatchOpts {
  sourceLocale: string
  targetLocale: string
  glossary: Glossary
}

export interface TranslationProvider {
  translateBatch(items: TranslationItem[], opts: TranslateBatchOpts): Promise<TranslationResult[]>
}
