/**
 * Reference bank — builds and queries a vocabulary baseline per field type.
 *
 * Build mode: scans all English translations, filters through L1 checks,
 * computes vocabulary maps and valid examples per field.
 *
 * Query mode: scores individual items against the bank via vocabulary overlap.
 */

import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import type { SanityClient } from "next-sanity"
import type { CheckResult, FieldMeta } from "./semantic-checks"
import { passesAllChecks } from "./semantic-checks"
import { fetchCruiseTranslations, fetchTourTranslations, type TranslationDoc } from "./sanity-audit-client"

// --- Types ---

interface FieldBank {
  validExamples: string[]
  vocabulary: Record<string, number>
  avgLength: number
  maxLength: number
  totalItems: number
}

export interface ReferenceBank {
  generatedAt: string
  dataset: string
  version: number
  fields: Record<string, FieldBank>
}

// --- Stop words ---

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "of", "in", "on", "for", "to", "with",
  "is", "are", "at", "by", "from", "as", "it", "its", "be", "was",
  "this", "that", "has", "have", "had", "not", "but", "all", "can",
  "will", "do", "does", "did", "so", "if", "up", "out", "no", "we",
  "our", "you", "your", "per", "via",
])

// --- Tokenizer ---

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s,;()/\-–—]+/)
    .map((t) => t.replace(/[^a-z0-9']/g, ""))
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t))
}

// --- Build ---

function collectFieldItems(
  docs: TranslationDoc[],
  type: "cruise" | "tour",
): Map<string, string[]> {
  const fields = new Map<string, string[]>()
  const fieldKey = (name: string) => `${type}.${name}`

  for (const doc of docs) {
    for (const field of ["includes", "excludes", "highlights", "bookingFeatures"] as const) {
      const items = doc[field as keyof TranslationDoc] as string[] | null
      if (!items) continue
      const key = fieldKey(field)
      if (!fields.has(key)) fields.set(key, [])
      fields.get(key)!.push(...items)
    }

    // Cabin amenities (cruise only)
    if (type === "cruise" && doc.cabinTypes) {
      const key = fieldKey("cabinTypes.amenities")
      if (!fields.has(key)) fields.set(key, [])
      for (const cabin of doc.cabinTypes) {
        if (cabin.amenities) {
          fields.get(key)!.push(...cabin.amenities)
        }
      }
    }
  }

  return fields
}

export async function buildReferenceBank(
  client: SanityClient,
  dataset: string,
): Promise<ReferenceBank> {
  console.log("Fetching translations...")
  const [cruises, tours] = await Promise.all([
    fetchCruiseTranslations(client),
    fetchTourTranslations(client),
  ])
  console.log(`  ${cruises.length} cruise translations, ${tours.length} tour translations`)

  const cruiseFields = collectFieldItems(cruises, "cruise")
  const tourFields = collectFieldItems(tours, "tour")

  const allFields = new Map([...cruiseFields, ...tourFields])
  const bank: ReferenceBank = {
    generatedAt: new Date().toISOString(),
    dataset,
    version: 1,
    fields: {},
  }

  for (const [fieldKey, items] of allFields) {
    // Filter through L1 checks
    const clean = items.filter((item) => item && item.trim().length > 0 && passesAllChecks(item))

    if (clean.length === 0) {
      console.log(`  ${fieldKey}: 0 clean items (skipped)`)
      continue
    }

    // Compute frequency for valid examples
    const freq = new Map<string, number>()
    for (const item of clean) {
      const normalized = item.trim()
      freq.set(normalized, (freq.get(normalized) || 0) + 1)
    }

    const validExamples = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 25)
      .map(([item]) => item)

    // Build vocabulary
    const vocabulary: Record<string, number> = {}
    for (const item of clean) {
      for (const token of tokenize(item)) {
        vocabulary[token] = (vocabulary[token] || 0) + 1
      }
    }

    // Length stats
    const lengths = clean.map((s) => s.length).sort((a, b) => a - b)
    const avgLength = lengths.reduce((a, b) => a + b, 0) / lengths.length
    const p95Index = Math.min(Math.floor(lengths.length * 0.95), lengths.length - 1)
    const maxLength = lengths[p95Index]

    bank.fields[fieldKey] = {
      validExamples,
      vocabulary,
      avgLength: Math.round(avgLength * 10) / 10,
      maxLength,
      totalItems: clean.length,
    }

    console.log(`  ${fieldKey}: ${clean.length}/${items.length} clean, vocab ${Object.keys(vocabulary).length} tokens`)
  }

  return bank
}

// --- Load ---

const BANK_PATH = resolve(__dirname, "../data/reference-bank.json")

export function loadReferenceBank(): ReferenceBank {
  const raw = readFileSync(BANK_PATH, "utf-8")
  return JSON.parse(raw) as ReferenceBank
}

export function saveReferenceBank(bank: ReferenceBank): void {
  writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2))
  console.log(`\nReference bank saved to ${BANK_PATH}`)
}

// --- Score ---

export function getFieldMeta(bank: ReferenceBank, fieldKey: string): FieldMeta | undefined {
  const field = bank.fields[fieldKey]
  if (!field) return undefined
  return {
    avgLength: field.avgLength,
    maxLength: field.maxLength,
  }
}

export function scoreItem(item: string, fieldKey: string, bank: ReferenceBank): number {
  const field = bank.fields[fieldKey]
  if (!field) return 1.0 // No bank for this field, assume valid

  const tokens = tokenize(item)
  if (tokens.length === 0) return 1.0 // Empty/trivial item, skip scoring

  let matches = 0
  for (const token of tokens) {
    if (field.vocabulary[token]) matches++
  }

  return matches / tokens.length
}

export function scoreItemAnomaly(
  item: string,
  fieldKey: string,
  bank: ReferenceBank,
): CheckResult | null {
  const tokens = tokenize(item)
  const score = scoreItem(item, fieldKey, bank)

  if (score < 0.05 && tokens.length >= 4) {
    return {
      check: "statisticalAnomaly",
      issue: `Vocabulary overlap ${(score * 100).toFixed(0)}% with ${tokens.length} tokens — content does not match field vocabulary`,
      severity: "P0",
    }
  }

  if (score < 0.15 && tokens.length >= 3) {
    return {
      check: "statisticalAnomaly",
      issue: `Low vocabulary overlap ${(score * 100).toFixed(0)}% with ${tokens.length} tokens — may not belong in this field`,
      severity: "P1",
    }
  }

  return null
}
