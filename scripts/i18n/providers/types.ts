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
}

export interface TranslateBatchOpts {
  sourceLocale: string
  targetLocale: string
  glossary: Glossary
}

export interface TranslationProvider {
  translateBatch(items: TranslationItem[], opts: TranslateBatchOpts): Promise<TranslationResult[]>
}
