/**
 * Rules-based scorer — fast, deterministic, free.
 *
 * Reuses `glossaryRules` from ../glossary so a forbidden term added to the
 * brand glossary automatically penalizes any provider that emits it. No fork.
 *
 * Score breakdown (0–70):
 *   - Glossary compliance: 0–40 (forbidden 0-tolerance, required preservation rate)
 *   - Schema compliance:   0–15 (every input id present once, every input field present)
 *   - Length-ratio sanity: 0–10 (target chars within 0.5×–2.5× of source)
 *   - Empty-output check:  0–5  (no field blank when source non-blank)
 *
 * Companion to scoring/judge.ts (0–30 LLM-judged). Composite = rules + judge → 0–100.
 */
import { glossaryRules } from "../glossary"
import type { TranslationItem, TranslationResult } from "../providers/types"

export interface RuleScoreBreakdown {
  glossary: number // 0–40
  schema: number // 0–15
  length: number // 0–10
  empty: number // 0–5
  total: number // 0–70
}

export interface RuleViolation {
  itemId: string
  field?: string
  type:
    | "forbidden-term"
    | "missing-required-noun"
    | "missing-id"
    | "extra-id"
    | "missing-field"
    | "length-out-of-range"
    | "empty-target"
  detail: string
}

export interface RuleReport {
  score: RuleScoreBreakdown
  violations: RuleViolation[]
}

const FORBIDDEN_MAX_PTS = 25
const REQUIRED_MAX_PTS = 15
const SCHEMA_MAX_PTS = 15
const LENGTH_MAX_PTS = 10
const EMPTY_MAX_PTS = 5

/**
 * Per-locale length-ratio bands. CJK languages pack more meaning per character,
 * so a faithful translation is naturally much shorter than the source. Without
 * locale-aware thresholds the length check fires false positives for zh/ja,
 * dragging composite scores down on quality output.
 *
 * Rough target/source character ratios for travel-marketing copy en→target:
 *   - vi: ~0.9–1.3× (Vietnamese roughly source-length)
 *   - zh: ~0.3–0.6× (Chinese characters are dense)
 *   - ja: ~0.3–0.8× (Japanese mixes dense kanji with phonetic kana)
 *   - ko: ~0.5–1.2× (Korean is moderately compact)
 *
 * The bands below are wider than the typical range to avoid false alarms on
 * legitimate stylistic variation; they only flag clearly anomalous output
 * (truncation, doubled phrasing, machine-translation glitches).
 */
const LENGTH_RATIO_BAND: Record<string, { min: number; max: number }> = {
  vi: { min: 0.5, max: 2.5 },
  zh: { min: 0.2, max: 1.5 },
  ja: { min: 0.25, max: 1.8 },
  ko: { min: 0.35, max: 2.0 },
}
const LENGTH_RATIO_DEFAULT = { min: 0.5, max: 2.5 }

/** Concatenate all string-ish leaves of a fields map for term scanning. */
function flattenStrings(fields: Record<string, unknown>): string {
  const out: string[] = []
  for (const v of Object.values(fields)) {
    walk(v, out)
  }
  return out.join("\n")
}

function walk(value: unknown, out: string[]): void {
  if (typeof value === "string") {
    out.push(value)
    return
  }
  if (Array.isArray(value)) {
    for (const v of value) walk(v, out)
    return
  }
  if (value !== null && typeof value === "object") {
    const obj = value as Record<string, unknown>
    if (typeof obj.text === "string") out.push(obj.text)
    if (typeof obj.value === "string") out.push(obj.value)
  }
}

function totalChars(blob: string): number {
  return blob.length
}

/**
 * Case-insensitive containment check that respects multi-script content.
 * (We don't word-tokenize because target locales may be script-merged.)
 */
function containsIgnoreCase(haystack: string, needle: string): boolean {
  if (!needle) return false
  return haystack.toLowerCase().includes(needle.toLowerCase())
}

/**
 * Score a single provider's output against the original input.
 *
 * @param items   The source items submitted to the provider (EN).
 * @param results The provider's translated items.
 * @param targetLocale Active locale; consulted for per-locale overrides.
 */
export function scoreRules(
  items: TranslationItem[],
  results: TranslationResult[],
  targetLocale: string,
): RuleReport {
  const violations: RuleViolation[] = []
  const itemById = new Map(items.map((i) => [i.id, i]))
  const resultById = new Map(results.map((r) => [r.id, r]))

  // --- Schema compliance (0–15) ---
  const inIds = new Set(items.map((i) => i.id))
  const outIds = new Set(results.map((r) => r.id))
  let missingIds = 0
  let extraIds = 0
  for (const id of inIds) {
    if (!outIds.has(id)) {
      missingIds++
      violations.push({ itemId: id, type: "missing-id", detail: "result missing for source id" })
    }
  }
  for (const id of outIds) {
    if (!inIds.has(id)) {
      extraIds++
      violations.push({
        itemId: id,
        type: "extra-id",
        detail: "result contains hallucinated id not in source",
      })
    }
  }

  // Per-item field presence check
  let missingFields = 0
  let totalFieldsExpected = 0
  for (const src of items) {
    const dst = resultById.get(src.id)
    if (!dst) continue
    for (const field of Object.keys(src.fields)) {
      totalFieldsExpected++
      if (!(field in dst.fields)) {
        missingFields++
        violations.push({
          itemId: src.id,
          field,
          type: "missing-field",
          detail: "field present in source but absent in translation",
        })
      }
    }
  }

  const schemaPenaltyRatio =
    totalFieldsExpected === 0
      ? 0
      : (missingIds + extraIds + missingFields) / (totalFieldsExpected + items.length * 2)
  const schema = Math.max(0, Math.round(SCHEMA_MAX_PTS * (1 - schemaPenaltyRatio)))

  // --- Glossary compliance (0–40 = forbidden 25 + required preservation 15) ---
  // Forbidden-term scan in *all* result text. Zero tolerance: each occurrence costs 5pts.
  let forbiddenHits = 0
  for (const r of results) {
    const blob = flattenStrings(r.fields)
    for (const term of glossaryRules.forbiddenTerms) {
      if (containsIgnoreCase(blob, term)) {
        forbiddenHits++
        violations.push({
          itemId: r.id,
          type: "forbidden-term",
          detail: `forbidden term "${term}" appears in translated output`,
        })
      }
    }
  }
  const forbiddenPenalty = Math.min(FORBIDDEN_MAX_PTS, forbiddenHits * 5)
  const forbiddenScore = FORBIDDEN_MAX_PTS - forbiddenPenalty

  // Required proper nouns: for each item where the EN source contained the
  // required noun, the translation must also contain it (or its locale override).
  const overrides = glossaryRules.perLocaleOverrides[targetLocale] ?? {}
  let requiredExpected = 0
  let requiredPreserved = 0
  for (const src of items) {
    const dst = resultById.get(src.id)
    if (!dst) continue
    const srcBlob = flattenStrings(src.fields)
    const dstBlob = flattenStrings(dst.fields)
    for (const noun of glossaryRules.requiredProperNouns) {
      if (containsIgnoreCase(srcBlob, noun)) {
        requiredExpected++
        const expectedRendering = overrides[noun] ?? noun
        if (containsIgnoreCase(dstBlob, expectedRendering)) {
          requiredPreserved++
        } else {
          violations.push({
            itemId: src.id,
            type: "missing-required-noun",
            detail: `required noun "${noun}" present in source but missing from translation (expected "${expectedRendering}")`,
          })
        }
      }
    }
  }
  const requiredScore =
    requiredExpected === 0
      ? REQUIRED_MAX_PTS
      : Math.round((requiredPreserved / requiredExpected) * REQUIRED_MAX_PTS)

  const glossary = forbiddenScore + requiredScore

  // --- Length-ratio sanity (0–10) ---
  // Per-locale band — CJK languages need tighter bands because target text is
  // naturally shorter than source. See LENGTH_RATIO_BAND for full reasoning.
  const band = LENGTH_RATIO_BAND[targetLocale] ?? LENGTH_RATIO_DEFAULT
  let lengthChecked = 0
  let lengthOk = 0
  for (const src of items) {
    const dst = resultById.get(src.id)
    if (!dst) continue
    const srcChars = totalChars(flattenStrings(src.fields))
    const dstChars = totalChars(flattenStrings(dst.fields))
    if (srcChars === 0) continue
    lengthChecked++
    const ratio = dstChars / srcChars
    if (ratio >= band.min && ratio <= band.max) {
      lengthOk++
    } else {
      violations.push({
        itemId: src.id,
        type: "length-out-of-range",
        detail: `target length ratio ${ratio.toFixed(2)}× outside [${band.min}, ${band.max}] for locale ${targetLocale}`,
      })
    }
  }
  const length =
    lengthChecked === 0 ? LENGTH_MAX_PTS : Math.round((lengthOk / lengthChecked) * LENGTH_MAX_PTS)

  // --- Empty-output detection (0–5) ---
  let emptyChecked = 0
  let emptyOk = 0
  for (const src of items) {
    const dst = resultById.get(src.id)
    if (!dst) continue
    for (const [fieldName, srcValue] of Object.entries(src.fields)) {
      const dstValue = dst.fields[fieldName]
      const srcBlank = isBlank(srcValue)
      const dstBlank = isBlank(dstValue)
      if (!srcBlank) {
        emptyChecked++
        if (!dstBlank) {
          emptyOk++
        } else {
          violations.push({
            itemId: src.id,
            field: fieldName,
            type: "empty-target",
            detail: "translation is empty/blank but source was not",
          })
        }
      }
    }
  }
  const empty =
    emptyChecked === 0 ? EMPTY_MAX_PTS : Math.round((emptyOk / emptyChecked) * EMPTY_MAX_PTS)

  // Use itemById to avoid unused-var lint (already implicitly used through items)
  void itemById

  return {
    score: {
      glossary,
      schema,
      length,
      empty,
      total: glossary + schema + length + empty,
    },
    violations,
  }
}

function isBlank(value: unknown): boolean {
  if (value == null) return true
  if (typeof value === "string") return value.trim() === ""
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === "object") {
    const blob = flattenStrings(value as Record<string, unknown>)
    return blob.trim() === ""
  }
  return false
}
