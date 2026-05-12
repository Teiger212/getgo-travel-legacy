/**
 * Clean & restructure cabin name + description on EN cruiseTranslation docs
 * using Gemini 2.5 Pro. Targets the word-concatenation artifact left by JSDOM
 * extraction (`bathroomFull finest bathroom amenitiesDressing tableElectric…`)
 * and other extractor noise.
 *
 * Mirrors translate-cabin-content-vi.ts in shape: one request per cruise (all
 * cabins together for consistency), positional _key matching, JSON-array
 * response, cache to scripts/output/cabin-cleanup-en-cache.json, patches the
 * EN doc in place. Skips cabins whose description already looks clean unless
 * --all is passed.
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/clean-cabin-content-en.ts --dry-run
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/clean-cabin-content-en.ts --dataset staging
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/clean-cabin-content-en.ts --all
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
const processAll = args.includes("--all")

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
  cabinTypes: EnCabin[]
}

type CleanedCabin = { _key: string; name: string | null; description: string | null }
type CacheShape = Record<string, CleanedCabin[]>

const CACHE_PATH = resolve(process.cwd(), "scripts/output/cabin-cleanup-en-cache.json")

// Heuristic: lowercase-followed-by-uppercase, or digits-immediately-followed-by-letters
// (e.g. "75m²Location"), or colon-no-space (e.g. "Bed:King").
const BROKEN_RE = /[a-z][A-Z]|[0-9][A-Z][a-z]|:[A-Z]/

function isBroken(s: string | null): boolean {
  return !!s && BROKEN_RE.test(s)
}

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
  return `You are editing cabin/suite content for a Vietnam travel agency's website. The text was scraped from another site and lost whitespace between text nodes — words and facility-list items are joined together (e.g. "amenitiesDressing tableElectric shaver outlet", "75m²Location: 3rd floor", "Bed:King size").

Your job: produce clean, editorial English prose. Restore whitespace, separate the run-on facility lists into a readable form, drop trivial duplicates, and tighten phrasing — but do not invent facts or add information not present in the source.

Style targets:
- Voice: warm, professional, slightly editorial — never salesy.
- "Ha Long" two words, both capitalized — never "Halong".
- "travelers" or "guests" — never "tourists" or "customers".
- Preserve concrete details: cabin size in m² or sqm, number of cabins, deck location, bed type, view, balcony/terrace, amenities.
- Preferred description shape: 1–2 sentence intro paragraph describing the space and view, then a clean facility list. If the original is already short prose with no facility dump, keep it short — don't pad.
- For facility lists, render as a single comma-separated sentence prefixed with "Amenities include …" or a similar phrase. Example: "Amenities include multi-zone air conditioning, en-suite marble bathroom, premium toiletries, satellite HD TV, minibar, safety deposit box, hairdryer, and 24-hour room service."
- Keep currency, units, numbers exactly as in source ("60 m²", "32 square meters", "75m²" → normalize to "75 m²" with a space).
- If the source contains a repeated cruise name suffix like "Princess Suite 2-Day Ha Long Lan Ha 5-Star Cruise" tacked on the end, drop the suffix — it's extractor noise.
- For "name": fix capitalization quirks if obvious, otherwise keep as-is. Strip redundant cruise-name suffixes from names too (e.g. "Princess Suite – 2-Day Ha Long Lan Ha 5-Star Cruise" → "Princess Suite").
- If description is null/empty, return null.

You will receive a JSON array of cabins. Return a JSON array of the same length with the same _key values.

Cruise: ${cruiseSlug}

Source:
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

async function cleanCruise(slug: string, cabins: EnCabin[]): Promise<CleanedCabin[]> {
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
  const out: CleanedCabin[] = []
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
  const mode = processAll ? "ALL" : "broken-only"
  console.log(
    `=== Clean cabin content EN (${dataset}, mode=${mode}${dryRun ? ", DRY RUN" : ""}) ===\n`,
  )
  const cache = loadCache()

  const cruises: EnCruise[] = await sanity.fetch(`*[
    _type == "cruiseTranslation" && language == "en" &&
    defined(cabinTypes) && count(cabinTypes) > 0 &&
    !(_id in path("drafts.**"))
  ]{
    "slug": cruise->slug.current,
    "enTransId": _id,
    cabinTypes[]{ _key, name, description }
  } | order(slug asc)`)

  console.log(`EN cruises with cabinTypes: ${cruises.length}`)

  let cruisesProcessed = 0
  let cabinsProcessed = 0
  let translated = 0
  let cached = 0
  let patched = 0
  let errors = 0
  let skippedByFilter = 0

  for (const c of cruises) {
    if (onlySlugs && !onlySlugs.has(c.slug)) {
      skippedByFilter++
      continue
    }
    const cabins = c.cabinTypes.filter((cab) => cab.name)
    if (cabins.length === 0) continue

    // Filter to broken-only unless --all
    const candidates = processAll ? cabins : cabins.filter((cab) => isBroken(cab.description))
    if (candidates.length === 0) continue

    cruisesProcessed++
    cabinsProcessed += candidates.length

    let cleaned: CleanedCabin[] | undefined = cache[c.slug]
    const cabinsFingerprint = JSON.stringify(candidates.map((cab) => cab._key))
    const cachedFingerprint = JSON.stringify(cleaned?.map((cab) => cab._key) || null)

    if (!force && cleaned && cabinsFingerprint === cachedFingerprint) {
      cached++
    } else {
      try {
        console.log(`[${c.slug}] cleaning ${candidates.length} cabin(s)...`)
        cleaned = await cleanCruise(c.slug, candidates)
        cache[c.slug] = cleaned
        saveCache(cache)
        translated++
      } catch (err) {
        errors++
        const msg = err instanceof Error ? err.message : String(err)
        console.error(`[${c.slug}] gemini ERROR: ${msg.slice(0, 200)}`)
        continue
      }
    }

    if (dryRun) {
      for (const t of cleaned) {
        console.log(
          `  [${t._key}] ${(t.name || "—").slice(0, 60)} · desc=${t.description?.length || 0}`,
        )
        if (t.description) console.log(`    ${t.description.slice(0, 300)}`)
      }
      continue
    }

    // Patch EN doc: merge cleaned name+description by _key, leave other fields untouched.
    try {
      // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity
      const enDoc: { cabinTypes: any[] | null } = await sanity.fetch(
        `*[_id == $id][0]{ cabinTypes }`,
        { id: c.enTransId },
      )
      if (!enDoc || !Array.isArray(enDoc.cabinTypes)) {
        console.warn(`[${c.slug}] EN doc has no cabinTypes — skipped`)
        continue
      }
      const tMap = new Map<string, CleanedCabin>(cleaned.map((t) => [t._key, t]))
      const updated = enDoc.cabinTypes.map((cab) => {
        // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity
        const c2: any = { ...cab }
        const t = tMap.get(String(c2._key))
        if (!t) return c2
        if (t.name) c2.name = t.name
        if (t.description) c2.description = t.description
        return c2
      })
      await sanity.patch(c.enTransId).set({ cabinTypes: updated }).commit()
      patched++
      console.log(`  PATCHED EN ${c.slug} — ${cleaned.length} cabins updated`)
    } catch (err) {
      errors++
      const msg = err instanceof Error ? err.message : String(err)
      console.error(`[${c.slug}] patch ERROR: ${msg.slice(0, 200)}`)
    }
  }

  console.log(`\n=== Summary ===`)
  console.log(`Cruises scanned:    ${cruises.length}`)
  console.log(`Cruises processed:  ${cruisesProcessed}`)
  console.log(`Cabins processed:   ${cabinsProcessed}`)
  console.log(`Translated:         ${translated}`)
  console.log(`From cache:         ${cached}`)
  console.log(`Patched EN:         ${patched}${dryRun ? " (dry-run skipped)" : ""}`)
  console.log(`Filtered out:       ${skippedByFilter}`)
  console.log(`Errors:             ${errors}`)
  console.log(`Cache:              ${CACHE_PATH}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
