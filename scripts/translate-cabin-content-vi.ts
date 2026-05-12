/**
 * Translate cabin name + description from EN to VI using Gemini 2.5 Pro.
 *
 * Reads all cruiseTranslation EN docs with non-empty cabinTypes, asks Gemini
 * for natural VI translations of `name` and `description` per cabin (one
 * request per cruise, all cabins together for context), then patches the VI
 * sibling translation doc by updating those two fields per cabin (matched by
 * positional index; both docs use cabin-N _keys after Phase 1+2).
 *
 * Caches translations to scripts/output/cabin-translations-vi-cache.json so
 * interrupted runs resume cheaply.
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/translate-cabin-content-vi.ts --dry-run
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/translate-cabin-content-vi.ts --dataset staging
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { GoogleGenAI } from "@google/genai"
import { createClient } from "next-sanity"

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset =
  datasetIdx >= 0 ? args[datasetIdx + 1] : process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
const onlyIdx = args.indexOf("--only")
const onlySlugs = onlyIdx >= 0 ? new Set(args[onlyIdx + 1].split(",").map((s) => s.trim())) : null
const force = args.includes("--force")

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const token = process.env.SANITY_API_TOKEN
const geminiKey = process.env.GOOGLE_API_KEY || process.env.GOOGLE_GENAI_API_KEY
if (!projectId || !token) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_TOKEN")
  process.exit(1)
}
if (!geminiKey) {
  console.error("Missing GOOGLE_API_KEY")
  process.exit(1)
}

const sanity = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token,
  useCdn: false,
})

const ai = new GoogleGenAI({ apiKey: geminiKey })
const MODEL = "gemini-2.5-pro"

type EnCabin = {
  _key: string
  name: string | null
  description: string | null
}
type EnCruise = {
  slug: string
  enTransId: string
  viTransId: string | null
  cabinTypes: EnCabin[]
}

type TranslatedCabin = { _key: string; name: string | null; description: string | null }
type CacheShape = Record<string, TranslatedCabin[]>

const CACHE_PATH = resolve(process.cwd(), "scripts/output/cabin-translations-vi-cache.json")

function loadCache(): CacheShape {
  if (!existsSync(CACHE_PATH)) return {}
  try {
    return JSON.parse(readFileSync(CACHE_PATH, "utf-8")) as CacheShape
  } catch {
    return {}
  }
}

function saveCache(cache: CacheShape): void {
  mkdirSync(resolve(process.cwd(), "scripts/output"), { recursive: true })
  writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2))
}

function buildPrompt(cruiseSlug: string, cabins: EnCabin[]): string {
  return `You are translating cabin/suite content for a Vietnam travel agency's website from English to Vietnamese.

Target audience: Vietnamese-speaking travelers reading a Ha Long Bay / Vietnam cruise booking site. Tone: friendly, warm, professional, slightly editorial. Concrete and grounded, not salesy.

Rules:
- Use "Hạ Long" (two words, both capitalized) for Halong/Ha Long. Never "Halong" or "Vịnh Hạ Long" unless the source has "Halong Bay" — then prefer "Vịnh Hạ Long".
- Use "du khách" or "khách" for "travelers" / "guests". Never "khách hàng" or "khách du lịch" (consumeristic).
- Keep proper nouns (ship names, cabin proper names like "Ocean Suite", "Junior Premium Suite") in English UNLESS the original is descriptive (e.g., "Royal Suite VIP with Private Balcony" → keep "Royal Suite VIP" in English, translate descriptor "with Private Balcony" → "có ban công riêng"). When in doubt, keep English cabin classifier words (Suite, Cabin, Deluxe, Junior, Senior, Royal, Presidential, Premium, Executive, Ambassador) untranslated.
- Translate descriptions naturally — don't word-for-word. Match Vietnamese idiom.
- Preserve any measurements verbatim (e.g., "30 m²" stays "30 m²").
- Do NOT add information not present in the source.
- If description is null/empty, return null for description.

You will receive a JSON array of cabins. Return a JSON array of the same length with the same _key values, with translated name and description.

Cruise: ${cruiseSlug}

Source (English):
${JSON.stringify(
  cabins.map((c) => ({ _key: c._key, name: c.name, description: c.description })),
  null,
  2,
)}

Respond with ONLY a JSON array (no markdown fences, no commentary). Schema:
[{"_key": "cabin-0", "name": "...", "description": "..." | null}, ...]`
}

function stripJsonFences(text: string): string {
  let t = text.trim()
  if (t.startsWith("```")) {
    t = t.replace(/^```(?:json)?\s*/, "").replace(/```\s*$/, "")
  }
  return t.trim()
}

async function translateCruise(slug: string, cabins: EnCabin[]): Promise<TranslatedCabin[]> {
  const prompt = buildPrompt(slug, cabins)
  const res = await ai.models.generateContent({
    model: MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: { temperature: 0.2, maxOutputTokens: 8000 },
  })
  const raw = res.text ?? ""
  if (!raw) throw new Error("empty response")
  const cleaned = stripJsonFences(raw)
  let parsed: unknown
  try {
    parsed = JSON.parse(cleaned)
  } catch (err) {
    throw new Error(`JSON parse failed: ${(err as Error).message}. Raw: ${cleaned.slice(0, 200)}`)
  }
  if (!Array.isArray(parsed)) throw new Error(`expected array, got ${typeof parsed}`)
  const out: TranslatedCabin[] = []
  for (const item of parsed) {
    if (!item || typeof item !== "object") continue
    const obj = item as Record<string, unknown>
    out.push({
      _key: String(obj._key || ""),
      name: typeof obj.name === "string" ? obj.name : null,
      description:
        typeof obj.description === "string" && obj.description.trim() ? obj.description : null,
    })
  }
  return out
}

async function main() {
  console.log(`=== Translate cabin content EN→VI (${dataset}${dryRun ? ", DRY RUN" : ""}) ===\n`)
  const cache = loadCache()

  const cruises: EnCruise[] = await sanity.fetch(`*[
    _type == "cruiseTranslation" && language == "en" &&
    defined(cabinTypes) && count(cabinTypes) > 0 &&
    !(_id in path("drafts.**"))
  ]{
    "slug": cruise->slug.current,
    "enTransId": _id,
    "viTransId": *[_type == "cruiseTranslation" && cruise._ref == ^.cruise._ref && language == "vi"][0]._id,
    cabinTypes[]{ _key, name, description }
  } | order(slug asc)`)

  console.log(`EN cruises with cabinTypes: ${cruises.length}\n`)

  let translated = 0
  let cached = 0
  let patched = 0
  let noVi = 0
  let errors = 0
  let skippedByFilter = 0

  for (const c of cruises) {
    if (onlySlugs && !onlySlugs.has(c.slug)) {
      skippedByFilter++
      continue
    }
    if (!c.viTransId) {
      noVi++
      console.warn(`[${c.slug}] no VI translation doc — skipped`)
      continue
    }
    const cabins = c.cabinTypes.filter((cab) => cab.name)
    if (cabins.length === 0) continue

    let viCabins: TranslatedCabin[] | undefined = cache[c.slug]
    const sourceFingerprint = JSON.stringify(
      cabins.map((cab) => [cab._key, cab.name, cab.description]),
    )
    const cachedFingerprint = JSON.stringify(viCabins?.map((cab) => cab._key) || null)
    const cabinsFingerprint = JSON.stringify(cabins.map((cab) => cab._key))

    if (!force && viCabins && cabinsFingerprint === cachedFingerprint) {
      cached++
    } else {
      try {
        console.log(`[${c.slug}] translating ${cabins.length} cabin(s)...`)
        viCabins = await translateCruise(c.slug, cabins)
        cache[c.slug] = viCabins
        saveCache(cache)
        translated++
      } catch (err) {
        errors++
        const msg = err instanceof Error ? err.message : String(err)
        console.error(`[${c.slug}] translate ERROR: ${msg.slice(0, 200)}`)
        continue
      }
    }

    if (dryRun) {
      for (const t of viCabins) {
        console.log(
          `  [${t._key}] ${(t.name || "—").slice(0, 60)} · desc=${t.description?.length || 0}`,
        )
      }
      continue
    }

    // Patch VI doc: fetch current cabinTypes, merge translated name+description by _key.
    try {
      // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity
      const viDoc: { cabinTypes: any[] | null } = await sanity.fetch(
        `*[_id == $id][0]{ cabinTypes }`,
        { id: c.viTransId },
      )
      if (!viDoc || !Array.isArray(viDoc.cabinTypes)) {
        console.warn(`[${c.slug}] VI doc has no cabinTypes — skipped`)
        continue
      }
      // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity
      const tMap = new Map<string, TranslatedCabin>(viCabins.map((t) => [t._key, t]))
      const updated = viDoc.cabinTypes.map((cab) => {
        // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity
        const c2: any = { ...cab }
        const t = tMap.get(String(c2._key))
        if (!t) return c2
        if (t.name) c2.name = t.name
        if (t.description) c2.description = t.description
        return c2
      })
      await sanity.patch(c.viTransId).set({ cabinTypes: updated }).commit()
      patched++
      console.log(`  PATCHED VI ${c.slug} — ${updated.length} cabins`)
    } catch (err) {
      errors++
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`[${c.slug}] patch ERROR: ${msg.slice(0, 200)}`)
    }
  }

  console.log(`\n=== Summary ===`)
  console.log(`Cruises:        ${cruises.length}`)
  console.log(`Translated:     ${translated}`)
  console.log(`From cache:     ${cached}`)
  console.log(`Patched VI:     ${patched}${dryRun ? " (dry-run skipped)" : ""}`)
  console.log(`No VI doc:      ${noVi}`)
  console.log(`Filtered out:   ${skippedByFilter}`)
  console.log(`Errors:         ${errors}`)
  console.log(`Cache:          ${CACHE_PATH}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
