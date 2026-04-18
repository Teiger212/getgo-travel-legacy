/**
 * Semantic content quality checks — pure functions, no side effects.
 *
 * Each check takes a string item and optional field metadata, returns a finding
 * or null. Used by both the audit script and the reference bank builder (to
 * filter dirty items before they enter the bank).
 */

import { readFileSync } from "node:fs"
import { resolve } from "node:path"

// --- Types ---

export type Severity = "P0" | "P1" | "P2"

export interface CheckResult {
  check: string
  issue: string
  severity: Severity
}

export interface FieldMeta {
  avgLength: number
  maxLength: number
  knownShortValids?: Set<string>
}

// --- Load competitor brands (once) ---

interface BrandData {
  brands: string[]
  genericMarketingPhrases: string[]
}

let _brandData: BrandData | null = null

function loadBrandData(): BrandData {
  if (_brandData) return _brandData
  const raw = readFileSync(resolve(__dirname, "../data/competitor-brands.json"), "utf-8")
  _brandData = JSON.parse(raw) as BrandData
  return _brandData
}

// --- Individual checks ---

export function checkPipeDelimitedList(item: string): CheckResult | null {
  if (!item.includes("|")) return null
  const segments = item.split("|").map((s) => s.trim()).filter((s) => s.length > 0)
  if (segments.length >= 3) {
    return {
      check: "pipeDelimitedList",
      issue: `Pipe-delimited list with ${segments.length} segments — likely scraped navigation`,
      severity: "P0",
    }
  }
  return null
}

const EMOJI_RE = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/u

export function checkEmojiInStructuredField(item: string): CheckResult | null {
  if (EMOJI_RE.test(item)) {
    return {
      check: "emojiInStructuredField",
      issue: "Contains emoji — inappropriate for structured data fields",
      severity: "P1",
    }
  }
  return null
}

export function checkCompetitorBrand(item: string): CheckResult | null {
  const { brands } = loadBrandData()
  const lower = item.toLowerCase()
  for (const brand of brands) {
    if (lower.includes(brand.toLowerCase())) {
      return {
        check: "competitorBrand",
        issue: `Contains competitor brand name: "${brand}"`,
        severity: "P0",
      }
    }
  }
  return null
}

export function checkGenericMarketing(item: string): CheckResult | null {
  const { genericMarketingPhrases } = loadBrandData()
  const lower = item.toLowerCase()
  for (const phrase of genericMarketingPhrases) {
    if (lower.includes(phrase)) {
      return {
        check: "genericMarketing",
        issue: `Contains generic marketing phrase: "${phrase}"`,
        severity: "P1",
      }
    }
  }
  return null
}

export function checkHeadingPattern(item: string): CheckResult | null {
  const trimmed = item.trim()
  // Ends with colon and is short (category header)
  if (trimmed.endsWith(":") && trimmed.length < 60) {
    return {
      check: "headingPattern",
      issue: "Looks like a section heading (ends with \":\")",
      severity: "P1",
    }
  }
  // Starts with emoji
  if (EMOJI_RE.test(trimmed.charAt(0)) || EMOJI_RE.test(trimmed.slice(0, 2))) {
    return {
      check: "headingPattern",
      issue: "Starts with emoji — likely a heading or marketing text",
      severity: "P1",
    }
  }
  return null
}

export function checkParagraphInListField(item: string, meta?: FieldMeta): CheckResult | null {
  if (item.length > 100 && meta && item.length > 2.5 * meta.avgLength) {
    return {
      check: "paragraphInListField",
      issue: `Item is ${item.length} chars (avg ${Math.round(meta.avgLength)}) — paragraph in a list field`,
      severity: "P1",
    }
  }
  // Even without meta, flag very long items
  if (item.length > 200) {
    return {
      check: "paragraphInListField",
      issue: `Item is ${item.length} chars — too long for a list item`,
      severity: "P1",
    }
  }
  return null
}

export function checkUrlContent(item: string): CheckResult | null {
  if (/https?:\/\/|www\.|\.com\/|\.vn\//i.test(item)) {
    return {
      check: "urlContent",
      issue: "Contains URL or partial URL",
      severity: "P0",
    }
  }
  return null
}

export function checkAllCaps(item: string): CheckResult | null {
  if (item.length <= 10) return null
  const alpha = item.replace(/[^a-zA-Z]/g, "")
  if (alpha.length === 0) return null
  const upperRatio = alpha.replace(/[^A-Z]/g, "").length / alpha.length
  if (upperRatio > 0.5) {
    return {
      check: "allCaps",
      issue: `${Math.round(upperRatio * 100)}% uppercase — likely scraped heading or keyword spam`,
      severity: "P1",
    }
  }
  return null
}

export function checkCheckmarkPrefix(item: string): CheckResult | null {
  if (/^[✓✔☑️✅]\s*/u.test(item.trim())) {
    return {
      check: "checkmarkPrefix",
      issue: "Starts with checkmark character — scraped formatting artifact",
      severity: "P1",
    }
  }
  return null
}

// --- Composite runner ---

const ALL_CHECKS = [
  (item: string, _meta?: FieldMeta) => checkPipeDelimitedList(item),
  (item: string, _meta?: FieldMeta) => checkEmojiInStructuredField(item),
  (item: string, _meta?: FieldMeta) => checkCompetitorBrand(item),
  (item: string, _meta?: FieldMeta) => checkGenericMarketing(item),
  (item: string, _meta?: FieldMeta) => checkHeadingPattern(item),
  (item: string, meta?: FieldMeta) => checkParagraphInListField(item, meta),
  (item: string, _meta?: FieldMeta) => checkUrlContent(item),
  (item: string, _meta?: FieldMeta) => checkAllCaps(item),
  (item: string, _meta?: FieldMeta) => checkCheckmarkPrefix(item),
]

export function runSemanticChecks(item: string, meta?: FieldMeta): CheckResult[] {
  const results: CheckResult[] = []
  for (const check of ALL_CHECKS) {
    const result = check(item, meta)
    if (result) results.push(result)
  }
  return results
}

export function passesAllChecks(item: string, meta?: FieldMeta): boolean {
  return runSemanticChecks(item, meta).length === 0
}
