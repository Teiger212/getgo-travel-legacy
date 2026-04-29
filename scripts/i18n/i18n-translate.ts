/**
 * i18n-translate — read an export, translate via the configured provider,
 * write a reviewable patch JSON. Never touches the Sanity write API. Reads
 * existing target-locale docs (if any) to populate before/after preview.
 *
 * Locked behaviors (CONTEXT.md + RESEARCH):
 *   - Default dry-run: writes patch JSON only, no Sanity writes.
 *   - sha256 manifest skips fields that have not changed since last run.
 *   - One-shot id-convention probe (Assumption A1): GROQ-check 5 sample docs to
 *     decide between "deterministic" `${parentId}-${locale}` ids and "query-first"
 *     fallback per parent.
 *   - "Would overwrite" warnings when manifest has no prior hash but target value
 *     is non-empty (don't auto-skip — surface for human decision).
 *
 * Usage:
 *   pnpm exec tsx scripts/i18n/i18n-translate.ts --export <path> --target vi
 *   pnpm exec tsx scripts/i18n/i18n-translate.ts --export <path> --target zh --skip-alt
 *   pnpm exec tsx scripts/i18n/i18n-translate.ts --help
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import dotenv from "dotenv"
import { createClient } from "next-sanity"
import { glossary } from "./glossary"
import { type DocManifest, readManifest, writeManifest } from "./hash"
import { applyStrings, extractStrings } from "./portable-text"
import { AnthropicProvider } from "./providers/anthropic"
import { GoogleProvider } from "./providers/google"
import { OpenAIProvider } from "./providers/openai"
import type {
  ProviderName,
  TranslationItem,
  TranslationProvider,
  TranslationResult,
} from "./providers/types"
import { getParentRefFieldName, type TranslatableField } from "./schema-walk"

dotenv.config({ path: ".env.local" })

// --- CLI ---

const args = process.argv.slice(2)
const argv = (name: string, fallback?: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}

if (args.includes("--help") || args.length === 0) {
  printUsage()
  process.exit(0)
}

const exportPath = argv("--export")
const target = argv("--target")
const dataset = argv("--dataset", "staging") ?? "staging"
const maxCostRaw = argv("--max-cost")
const skipAlt = args.includes("--skip-alt")
const modelOverride = argv("--model")
const providerArg = argv("--provider", "google") ?? "google"
if (modelOverride) process.env.I18N_MODEL = modelOverride

if (!["anthropic", "google", "openai"].includes(providerArg)) {
  console.error(
    `[translate] unsupported --provider "${providerArg}". Valid: anthropic, google, openai`,
  )
  process.exit(1)
}
const providerName: ProviderName = providerArg as ProviderName

if (!exportPath) {
  console.error("[translate] missing --export <path>. Run with --help for usage.")
  process.exit(1)
}
if (!target) {
  console.error("[translate] missing --target <locale>. Run with --help for usage.")
  process.exit(1)
}
if (!["vi", "zh", "ko", "ja"].includes(target)) {
  console.error(`[translate] unsupported --target "${target}". Valid: vi, zh, ko, ja`)
  process.exit(1)
}

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const apiToken = process.env.SANITY_API_TOKEN
if (!projectId) {
  console.error("[translate] missing NEXT_PUBLIC_SANITY_PROJECT_ID in env")
  process.exit(1)
}
const requiredKeysByProvider: Record<ProviderName, string[]> = {
  anthropic: ["ANTHROPIC_API_KEY"],
  google: ["GOOGLE_GENAI_API_KEY", "GOOGLE_API_KEY"],
  openai: ["OPENAI_API_KEY"],
}
const requiredKeys = requiredKeysByProvider[providerName]
if (!requiredKeys.some((key) => process.env[key])) {
  const label =
    requiredKeys.length === 1
      ? requiredKeys[0]
      : `${requiredKeys[0]} (or ${requiredKeys.slice(1).join(" / ")})`
  console.error(`[translate] missing ${label} in env (required for --provider ${providerName})`)
  process.exit(1)
}

// --- Sanity client (read-only for translate) ---

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token: apiToken,
  useCdn: false,
}).withConfig({ stega: false })

// --- Output paths ---

const PATCH_DIR = resolve(process.cwd(), ".planning/i18n-patches")
const OVERRIDES_DIR = resolve(process.cwd(), ".planning/i18n-overrides")
mkdirSync(PATCH_DIR, { recursive: true })

// --- Helpers ---

function sortKeys<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(sortKeys) as unknown as T
  }
  if (value !== null && typeof value === "object") {
    const obj = value as Record<string, unknown>
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(obj).sort()) {
      out[k] = sortKeys(obj[k])
    }
    return out as unknown as T
  }
  return value
}

function readOverrides(docTypeKey: string, locale: string): Record<string, string[]> {
  const path = resolve(OVERRIDES_DIR, `${docTypeKey}-${locale}.json`)
  if (!existsSync(path)) return {}
  try {
    const parsed = JSON.parse(readFileSync(path, "utf-8"))
    if (!parsed || typeof parsed !== "object") return {}
    return parsed as Record<string, string[]>
  } catch {
    return {}
  }
}

interface ExportedDoc {
  _id: string
  parentId: string | null
  fields: Record<string, unknown>
  hashes: Record<string, string>
}
interface ExportFile {
  runId: string
  docType: string
  translationType: string
  sourceLocale: string
  dataset: string
  generatedAt: string
  fields: TranslatableField[]
  docs: ExportedDoc[]
}

interface PatchEntry {
  _id: string
  action: "update" | "create"
  parentId: string | null
  locale: string
  patch: { set: Record<string, unknown> }
  preview: Record<string, { before: unknown; after: unknown }>
  hashesAtTranslation: Record<string, string>
}

// --- Main ---

async function main() {
  const exportFile = JSON.parse(readFileSync(exportPath as string, "utf-8")) as ExportFile

  console.log(`[translate] reading ${exportPath}`)
  console.log(
    `[translate] type=${exportFile.translationType} source=${exportFile.sourceLocale} target=${target} dataset=${dataset}`,
  )

  const parentField = getParentRefFieldName(exportFile.translationType)
  const fields = exportFile.fields
  // schema-walk should give the same list, but trust the export's field list
  // for consistency with whatever shape the file was generated from.

  // 1. id-convention probe — Assumption A1
  const idStrategy = await probeIdConvention(
    exportFile.translationType,
    target as string,
    parentField,
  )
  console.log(`[translate] id convention: ${idStrategy}`)

  // 2. Load manifest
  const manifestKey = exportFile.docType
  const manifest = readManifest(manifestKey, target as string)

  // 3. Read existing target-locale docs to populate `preview.before`
  const existingByParent = await fetchExistingTargets(
    exportFile.translationType,
    target as string,
    parentField,
    fields,
    exportFile.docs.map((d) => d.parentId).filter((p): p is string => !!p),
  )

  // 4. Build per-doc translation items
  const overrides = readOverrides(exportFile.docType, target as string)

  const provider: TranslationProvider = createProvider(providerName)
  console.log(`[translate] provider: ${providerName}`)
  const items: TranslationItem[] = []
  const docMeta = new Map<
    string,
    { exportedDoc: ExportedDoc; existingDoc: ExistingDoc | undefined }
  >()

  let skippedCached = 0
  let wouldOverwrite = 0

  for (const doc of exportFile.docs) {
    const skipFields = new Set(overrides[doc._id] ?? [])
    const existing = doc.parentId ? existingByParent.get(doc.parentId) : undefined
    docMeta.set(doc._id, { exportedDoc: doc, existingDoc: existing })

    const fieldsForLlm: Record<string, unknown> = {}
    for (const f of fields) {
      if (skipFields.has(f.path)) continue
      const enValue = doc.fields[f.path]
      if (enValue == null || enValue === "") continue
      const enHash = doc.hashes[f.path]
      const cached = manifest[doc._id]?.[f.path]
      if (cached?.enHash === enHash) {
        skippedCached++
        continue
      }
      // "Would overwrite" defensive flag — not auto-skipping.
      const existingValue = existing?.fields?.[f.path]
      if (cached == null && existingValue != null && existingValue !== "") {
        wouldOverwrite++
        console.warn(
          `[translate] would overwrite (no manifest hash, existing target non-empty): ${doc._id}/${f.path}`,
        )
      }
      fieldsForLlm[f.path] = serializeFieldForLlm(f, enValue, skipAlt)
    }
    if (Object.keys(fieldsForLlm).length > 0) {
      items.push({ id: doc._id, fields: fieldsForLlm })
    }
  }

  console.log(`[translate] ${items.length} docs to translate (skipped cached: ${skippedCached})`)
  if (wouldOverwrite > 0) {
    console.warn(`[translate] ${wouldOverwrite} fields flagged as "would overwrite" — review`)
  }

  // 5. Pre-flight cost cap (rough estimate from chars; Anthropic pricing changes,
  // see RESEARCH §7 Pitfall #3). If --max-cost provided, bail if we'd exceed.
  if (maxCostRaw && items.length > 0) {
    const maxCost = Number.parseFloat(maxCostRaw)
    const inputChars = JSON.stringify(items).length
    // Rough rule: 1 token ≈ 4 chars input; output ≈ 1.2× input. Sonnet 4.x
    // ~ $3/MTok input, $15/MTok output (verify before any large sweep).
    const estCost = ((inputChars / 4) * 3 + ((inputChars * 1.2) / 4) * 15) / 1_000_000
    console.log(
      `[translate] estimated cost: $${estCost.toFixed(2)} (max-cost: $${maxCost.toFixed(2)})`,
    )
    if (estCost > maxCost) {
      console.error("[translate] estimated cost exceeds --max-cost; aborting before LLM call")
      process.exit(2)
    }
  }

  // 6. Translate
  let results: TranslationResult[] = []
  if (items.length > 0) {
    results = await provider.translateBatch(items, {
      sourceLocale: exportFile.sourceLocale,
      targetLocale: target as string,
      glossary,
    })
  }

  // 7. Build patch entries
  const patchEntries: PatchEntry[] = []
  const newManifest: DocManifest = JSON.parse(JSON.stringify(manifest))

  for (const result of results) {
    const meta = docMeta.get(result.id)
    if (!meta) continue
    const { exportedDoc, existingDoc } = meta

    const action: "update" | "create" = existingDoc ? "update" : "create"
    const targetId =
      existingDoc?._id ??
      (idStrategy === "deterministic" && exportedDoc.parentId
        ? `${exportedDoc.parentId}-${target}`
        : exportedDoc.parentId
          ? `${exportedDoc.parentId}-${target}`
          : `${exportedDoc._id}-mirror-${target}`)

    const setOps: Record<string, unknown> = {}
    const preview: Record<string, { before: unknown; after: unknown }> = {}
    const hashesAtTranslation: Record<string, string> = {}

    for (const f of fields) {
      if (!(f.path in result.fields)) continue
      const translated = result.fields[f.path]
      const before = existingDoc?.fields?.[f.path] ?? null

      let setKey: string | null = null
      let setValue: unknown = translated
      let after: unknown = translated

      if (f.kind === "blockContent") {
        // Re-apply translated spans to the original block structure
        const map = new Map<string, string>()
        if (Array.isArray(translated)) {
          for (const span of translated as Array<{ id: string; text: string }>) {
            if (span && typeof span.id === "string" && typeof span.text === "string") {
              map.set(span.id, span.text)
            }
          }
        }
        const originalBlocks = exportedDoc.fields[f.path]
        const newBlocks = applyStrings(originalBlocks, map)
        setKey = f.path
        setValue = newBlocks
        after = newBlocks
      } else if (f.path.includes("[]")) {
        // Keyed-object field paths like "itinerary[].title" → translate per _key
        const arrPath = f.path.slice(0, f.path.indexOf("[]"))
        const subPath = f.path.slice(f.path.indexOf("[]") + 2).replace(/^\./, "")
        const enRecords = exportedDoc.fields[f.path] as
          | Array<{ _key: string; value: unknown }>
          | undefined
        if (!Array.isArray(enRecords) || !subPath) {
          // Top-level string array, e.g. "highlights[]"
          if (subPath === "" && Array.isArray(translated)) {
            setKey = arrPath
            setValue = translated
            after = translated
          }
        } else {
          // Set per-key: itinerary[_key=="abc"].title
          const translatedRecords = translated as Array<{ _key: string; value: string }>
          if (Array.isArray(translatedRecords)) {
            for (const rec of translatedRecords) {
              if (!rec || typeof rec._key !== "string") continue
              const key = `${arrPath}[_key=="${rec._key}"].${subPath}`
              setOps[key] = rec.value
            }
            // Use logical path for preview/hash
            after = translatedRecords
          }
        }
      } else {
        // Scalar string/text or nested object leaf
        setKey = f.path
        setValue = translated
        after = translated
      }

      if (setKey != null) {
        setOps[setKey] = setValue
      }
      preview[f.path] = { before, after }
      hashesAtTranslation[f.path] = exportedDoc.hashes[f.path]
    }

    patchEntries.push({
      _id: targetId,
      action,
      parentId: exportedDoc.parentId,
      locale: target as string,
      patch: { set: setOps },
      preview,
      hashesAtTranslation,
    })

    // Update manifest only after we've recorded the patch
    if (!newManifest[exportedDoc._id]) newManifest[exportedDoc._id] = {}
    const translatedAt = new Date().toISOString()
    for (const path of Object.keys(hashesAtTranslation)) {
      newManifest[exportedDoc._id][path] = {
        enHash: hashesAtTranslation[path],
        translatedAt,
      }
    }
  }

  // 8. Write patch + manifest
  const ts = new Date().toISOString().replace(/[:.]/g, "-")
  const runId = `${ts}-${exportFile.docType}-${target}`
  const patchPath = resolve(PATCH_DIR, `${runId}.json`)
  const sortedPatch = sortKeys({
    runId,
    docType: exportFile.docType,
    translationType: exportFile.translationType,
    sourceLocale: exportFile.sourceLocale,
    targetLocale: target,
    dataset,
    generatedAt: new Date().toISOString(),
    idStrategy,
    entries: patchEntries.sort((a, b) => a._id.localeCompare(b._id)),
  })
  writeFileSync(patchPath, `${JSON.stringify(sortedPatch, null, 2)}\n`, "utf-8")

  const manifestPath = writeManifest(exportFile.docType, target as string, newManifest)

  let totalFields = 0
  for (const e of patchEntries) totalFields += Object.keys(e.preview).length
  console.log(
    `[translate] ${patchEntries.length} docs, ${totalFields} fields translated, ${skippedCached} skipped (cached)`,
  )
  console.log(`[translate] patch: ${patchPath}`)
  console.log(`[translate] manifest: ${manifestPath}`)
}

// --- Field serialization for the LLM ---

function serializeFieldForLlm(
  field: TranslatableField,
  value: unknown,
  skipAltFlag: boolean,
): unknown {
  if (field.kind === "blockContent") {
    let extracted = extractStrings(value)
    if (skipAltFlag) {
      // Drop image alt entries (id ends with "/alt")
      extracted = extracted.filter((e) => !e.id.endsWith("/alt"))
    }
    return extracted
  }
  if (field.kind === "stringArray") {
    return Array.isArray(value) ? value : []
  }
  // Keyed-object record arrays from getValueAtPath have shape [{ _key, value }]
  if (
    Array.isArray(value) &&
    value.length > 0 &&
    typeof value[0] === "object" &&
    value[0] !== null &&
    "_key" in (value[0] as object)
  ) {
    return value
  }
  return value
}

// --- Existing target docs ---

interface ExistingDoc {
  _id: string
  parentId: string | null
  fields: Record<string, unknown>
}

async function fetchExistingTargets(
  translationType: string,
  locale: string,
  parentField: string,
  fields: TranslatableField[],
  parentIds: string[],
): Promise<Map<string, ExistingDoc>> {
  if (parentIds.length === 0) return new Map()
  const roots = new Set<string>()
  for (const f of fields) roots.add(f.path.split(/[.[]/)[0])
  const projection = [...roots].sort().join(",\n  ")
  const query = `*[_type == $tType && language == $lc && ${parentField}._ref in $parents && !(_id in path("drafts.**"))] {
    _id,
    "parentId": ${parentField}._ref,
    ${projection}
  }`
  // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity result
  const docs: any[] = await client.fetch(query, {
    tType: translationType,
    lc: locale,
    parents: parentIds,
  })
  const out = new Map<string, ExistingDoc>()
  for (const doc of docs) {
    const fieldValues: Record<string, unknown> = {}
    for (const f of fields) {
      fieldValues[f.path] = getValueAtPath(doc, f.path) ?? null
    }
    out.set(doc.parentId, { _id: doc._id, parentId: doc.parentId ?? null, fields: fieldValues })
  }
  return out
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity doc shape varies
function getValueAtPath(doc: any, path: string): unknown {
  if (path.includes("[]")) {
    const arrPathRaw = path.slice(0, path.indexOf("[]"))
    const remainder = path.slice(path.indexOf("[]") + 2)
    const arr = getValueAtPath(doc, arrPathRaw)
    if (!Array.isArray(arr)) return undefined
    if (remainder === "") return arr
    const subPath = remainder.startsWith(".") ? remainder.slice(1) : remainder
    return arr.map((item) => ({
      _key: item?._key,
      value: subPath ? getValueAtPath(item, subPath) : item,
    }))
  }
  if (path.includes(".")) {
    const [head, ...rest] = path.split(".")
    const next = doc?.[head]
    if (next == null) return undefined
    return getValueAtPath(next, rest.join("."))
  }
  return doc?.[path]
}

// --- id convention probe (Assumption A1) ---

async function probeIdConvention(
  translationType: string,
  locale: string,
  parentField: string,
): Promise<"deterministic" | "query-first"> {
  const query = `*[_type == $tType && language == $lc][0...5]{ _id, "parentId": ${parentField}._ref }`
  // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity result
  const probe: any[] = await client.fetch(query, { tType: translationType, lc: locale })
  if (probe.length === 0) {
    // Empty target locale — assume deterministic (we'll generate ids on create).
    return "deterministic"
  }
  const allMatch = probe.every(
    (d) => typeof d.parentId === "string" && d._id === `${d.parentId}-${locale}`,
  )
  return allMatch ? "deterministic" : "query-first"
}

function createProvider(name: ProviderName): TranslationProvider {
  switch (name) {
    case "anthropic":
      return new AnthropicProvider()
    case "google":
      return new GoogleProvider()
    case "openai":
      return new OpenAIProvider()
  }
}

function printUsage(): void {
  console.log(`Usage: pnpm exec tsx scripts/i18n/i18n-translate.ts --export <path> --target <locale> [options]

Translate an export through an LLM provider and write a reviewable patch JSON. Never writes to Sanity.

Required:
  --export <path>     Path to an export JSON written by i18n-export.ts
  --target <locale>   One of: vi, zh, ko, ja

Optional:
  --provider <name>   google (default, gemini-2.5-flash) | anthropic | openai. Picks the LLM that performs IC translation.
  --dataset <id>      "staging" (default) or "production" — used to read existing translations for preview.before
  --max-cost <usd>    Pre-flight cost cap; abort if estimated total would exceed
  --skip-alt          Skip alt text on inline blockContent images (cost-conscious sweeps)
  --model <id>        Anthropic-only override (default: claude-haiku-4-5). For Google/OpenAI use the env var below.
  --help              Print this and exit

Env (read from .env.local):
  NEXT_PUBLIC_SANITY_PROJECT_ID  required
  SANITY_API_TOKEN               required
  ANTHROPIC_API_KEY              required when --provider anthropic
  GOOGLE_GENAI_API_KEY           required when --provider google (also accepts GOOGLE_API_KEY)
  OPENAI_API_KEY                 required when --provider openai
  I18N_MODEL                     optional Anthropic model override
  I18N_GOOGLE_MODEL              optional Google model override (default gemini-2.5-flash)
  I18N_OPENAI_MODEL              optional OpenAI model override (default gpt-4o-mini)
`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
