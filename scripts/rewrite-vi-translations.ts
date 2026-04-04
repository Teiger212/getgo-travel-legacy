/**
 * Rewrite Vietnamese translations using Gemini API with brand voice alignment.
 *
 * Usage:
 *   pnpm exec tsx scripts/rewrite-vi-translations.ts
 *
 * Output: scripts/output/vi-rewrite.json
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { GoogleGenAI } from "@google/genai"

const SYSTEM_PROMPT = `You are a professional Vietnamese translator specializing in travel copy.
Rewrite the Vietnamese translation file for GetGo Travel, a Vietnam travel agency based in Hà Nội.

BRAND VOICE RULES:
- Register: Standard Northern Vietnamese (Hà Nội). No Southern markers or regional slang.
- Address: Always "bạn" for second person (never "quý khách", never passive impersonal forms).
- Tone: Conversational but professional. Genuinely warm and enthusiastic, never salesy or pushy.
- Sentence finals: Use "nhé" or "nha" sparingly on CTAs only — 2-3 instances maximum across the entire file.
- Voice: Active, present tense. Direct and clear.
- CTAs: Low-pressure — "Tìm hiểu thêm", "Khám phá", "Liên hệ" — not aggressive imperatives.

TERMINOLOGY:
- "Ha Long" — always two words, proper noun, use "Vịnh Hạ Long" for "Ha Long Bay"
- "du khách" or "khách" for travelers/guests — NEVER "khách du lịch"
- "GetGo Travel" — brand name, do not translate, keep exactly as-is
- City names in standard Vietnamese: Hà Nội, TP. Hồ Chí Minh, Huế, Hội An, etc.
- Email addresses: keep unchanged (e.g., info.getgotravel@gmail.com)

TECHNICAL RULES (CRITICAL):
- Preserve ALL JSON keys exactly as-is — do not rename, add, or remove any key
- Preserve ALL {placeholder} tokens unchanged: {count}, {filtered}, {total}, {number}, {loaded} etc.
- Return ONLY valid JSON — no markdown fences, no explanation, no commentary before or after
- Do not add or remove any keys at any nesting level
- The "legal.*" namespace contains placeholder strings — translate them naturally to Vietnamese
- The "languageSwitcher.*" locale name values should stay as the language's own name (e.g., "English", "Tiếng Việt", "中文", "한국어", "日本語")

SPECIFIC FIXES REQUIRED:
- common.emptyStateBody: Currently English "Try adjusting your filters..." — must be Vietnamese
- common.youMightAlsoLike: Currently English "You Might Also Like" — must be Vietnamese
- common.inquireNow: Currently English "Inquire Now" — must be Vietnamese
- cruises.noResults: Currently English — must be Vietnamese
- tours.noResults: Currently English — must be Vietnamese
- blog.ctaTitle: Currently ASCII Vietnamese without diacritics — add proper diacritics
- blog.ctaDescription: Currently ASCII Vietnamese without diacritics — add proper diacritics
- blog.ctaCruises: Currently ASCII Vietnamese without diacritics — add proper diacritics
- blog.ctaTours: Currently ASCII Vietnamese without diacritics — add proper diacritics
- legal.privacyTitle: Currently English "Privacy Policy" — must be Vietnamese
- legal.termsTitle: Currently English "Terms of Service" — must be Vietnamese
- legal.privacyBody: Currently English — must be Vietnamese (keep email address unchanged)
- legal.termsBody: Currently English — must be Vietnamese (keep email address unchanged)`

interface ValidationResult {
  missingKeys: string[]
  extraKeys: string[]
}

function deepCompareKeys(
  source: Record<string, unknown>,
  target: Record<string, unknown>,
  path = "",
  result: ValidationResult = { missingKeys: [], extraKeys: [] },
): ValidationResult {
  for (const k of Object.keys(source)) {
    const fullPath = path ? `${path}.${k}` : k
    if (!(k in target)) {
      result.missingKeys.push(fullPath)
    } else if (typeof source[k] === "object" && source[k] !== null) {
      deepCompareKeys(
        source[k] as Record<string, unknown>,
        target[k] as Record<string, unknown>,
        fullPath,
        result,
      )
    }
  }
  for (const k of Object.keys(target)) {
    const fullPath = path ? `${path}.${k}` : k
    if (!(k in source)) {
      result.extraKeys.push(fullPath)
    }
  }
  return result
}

function findAlteredPlaceholders(
  source: Record<string, unknown>,
  target: Record<string, unknown>,
  path = "",
  altered: string[] = [],
): string[] {
  for (const k of Object.keys(source)) {
    const fullPath = path ? `${path}.${k}` : k
    if (typeof source[k] === "string" && k in target) {
      const sourceMatches: string[] = Array.from((source[k] as string).match(/\{[^}]+\}/g) || [])
      const targetVal = target[k]
      const targetMatches: string[] = Array.from(
        (typeof targetVal === "string" ? targetVal : "").match(/\{[^}]+\}/g) || [],
      )
      for (const ph of sourceMatches) {
        if (!targetMatches.includes(ph)) {
          altered.push(`${fullPath}: missing "${ph}" (found: ${targetMatches.join(", ") || "none"})`)
        }
      }
    } else if (typeof source[k] === "object" && source[k] !== null && k in target) {
      findAlteredPlaceholders(
        source[k] as Record<string, unknown>,
        target[k] as Record<string, unknown>,
        fullPath,
        altered,
      )
    }
  }
  return altered
}

async function main() {
  const OUT_DIR = resolve(process.cwd(), "scripts/output")
  mkdirSync(OUT_DIR, { recursive: true })

  const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY
  if (!GOOGLE_API_KEY) {
    console.error("ERROR: GOOGLE_API_KEY not set in .env.local")
    process.exit(1)
  }

  const ai = new GoogleGenAI({ apiKey: GOOGLE_API_KEY })

  const enJson = JSON.parse(readFileSync(resolve(process.cwd(), "messages/en.json"), "utf-8"))
  const viJson = JSON.parse(readFileSync(resolve(process.cwd(), "messages/vi.json"), "utf-8"))

  const userMessage = `Here is en.json (English source of truth):
${JSON.stringify(enJson, null, 2)}

Here is vi.json (current Vietnamese draft — rewrite where stiff, literal, or incorrectly left in English):
${JSON.stringify(viJson, null, 2)}

Return ONLY the complete rewritten vi.json as valid JSON. No markdown, no explanation.`

  console.log("Sending translation request to Gemini 2.5 Flash...")
  console.log(`Input size: ~${Math.round(userMessage.length / 4)} tokens estimated`)

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: userMessage,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      temperature: 0.3,
      maxOutputTokens: 32000,
    },
  })

  const rawText = response.text || ""
  if (!rawText.trim()) {
    console.error("ERROR: Empty response from Gemini API")
    process.exit(1)
  }

  // Strip markdown fences if model wraps response
  const text = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")

  let rewritten: Record<string, unknown>
  try {
    rewritten = JSON.parse(text)
  } catch (e) {
    console.error("ERROR: Failed to parse Gemini response as JSON")
    console.error("text last 200 chars:", JSON.stringify(text.slice(-200)))
    process.exit(1)
  }

  // --- Structural validation ---
  console.log("\nRunning structural validation...")

  const validation = deepCompareKeys(enJson, rewritten)
  const alteredPlaceholders = findAlteredPlaceholders(enJson, rewritten)

  let hasErrors = false

  if (validation.missingKeys.length > 0) {
    console.error(`\nMISSING KEYS (${validation.missingKeys.length}):`)
    for (const k of validation.missingKeys) console.error(`  - ${k}`)
    hasErrors = true
  }

  if (validation.extraKeys.length > 0) {
    console.error(`\nEXTRA KEYS (${validation.extraKeys.length}):`)
    for (const k of validation.extraKeys) console.error(`  - ${k}`)
    hasErrors = true
  }

  if (alteredPlaceholders.length > 0) {
    console.error(`\nALTERED PLACEHOLDERS (${alteredPlaceholders.length}):`)
    for (const p of alteredPlaceholders) console.error(`  - ${p}`)
    hasErrors = true
  }

  if (hasErrors) {
    console.error("\nValidation FAILED — output not written. Fix issues and re-run.")
    process.exit(1)
  }

  // Write output
  const outPath = resolve(OUT_DIR, "vi-rewrite.json")
  writeFileSync(outPath, JSON.stringify(rewritten, null, 2), "utf-8")

  console.log("\nValidation PASSED")
  console.log(`  Keys: ${Object.keys(enJson).length} top-level namespaces`)
  console.log("  Placeholders: all preserved")
  console.log(`\nOutput written to: ${outPath}`)
  console.log("\nNext step: Review the output, then run Task 3 to apply it to messages/vi.json")
}

main().catch((err) => {
  console.error("Fatal error:", err)
  process.exit(1)
})
