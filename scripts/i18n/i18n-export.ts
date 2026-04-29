/**
 * i18n-export — dump translatable EN fields for a Sanity translation type to a
 * deterministic JSON file under `.planning/i18n-exports/`.
 *
 * Read-only: never touches the Sanity write API. Skips drafts. Uses
 * `.withConfig({ stega: false })` to strip stega chars from EN content
 * (Pitfall #6).
 *
 * Usage:
 *   pnpm exec tsx scripts/i18n/i18n-export.ts --type tour --locale en
 *   pnpm exec tsx scripts/i18n/i18n-export.ts --type cruise --slugs slug-a,slug-b
 *   pnpm exec tsx scripts/i18n/i18n-export.ts --type blogPost --since 2026-04-01 --all
 *   pnpm exec tsx scripts/i18n/i18n-export.ts --help
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import dotenv from "dotenv"
import { createClient } from "next-sanity"
import { sha256 } from "./hash"
import { extractStrings } from "./portable-text"
import {
  getParentRefFieldName,
  getTranslatableFields,
  getTranslationTypeName,
  IN_SCOPE_DOC_TYPES,
  type TranslatableField,
} from "./schema-walk"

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

const docTypeKey = argv("--type")
const locale = argv("--locale", "en") ?? "en"
const slugsCsv = argv("--slugs")
const since = argv("--since")
const limitRaw = argv("--limit")
const all = args.includes("--all")
const dataset = argv("--dataset", "staging") ?? "staging"

if (!docTypeKey) {
  console.error("[export] missing --type. Run with --help for usage.")
  process.exit(1)
}
if (!IN_SCOPE_DOC_TYPES.includes(docTypeKey as (typeof IN_SCOPE_DOC_TYPES)[number])) {
  console.error(`[export] unknown --type "${docTypeKey}". Valid: ${IN_SCOPE_DOC_TYPES.join(", ")}`)
  process.exit(1)
}
if (!slugsCsv && !all && !since) {
  console.error(
    "[export] specify at least one of --slugs <csv>, --since <ISO>, or --all (full sweep)",
  )
  process.exit(1)
}

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const apiToken = process.env.SANITY_API_TOKEN
if (!projectId) {
  console.error("[export] missing NEXT_PUBLIC_SANITY_PROJECT_ID in env")
  process.exit(1)
}

// --- Sanity client (read-only) ---

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token: apiToken,
  useCdn: true,
}).withConfig({ stega: false }) // Pitfall #6 — strip stega chars from EN content

// --- Output paths ---

const ts = new Date().toISOString().replace(/[:.]/g, "-")
const runId = `${ts}-${docTypeKey}-${locale}`
const EXPORT_DIR = resolve(process.cwd(), ".planning/i18n-exports")
mkdirSync(EXPORT_DIR, { recursive: true })
const EXPORT_PATH = resolve(EXPORT_DIR, `${runId}.json`)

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

function fieldsToProjection(fields: TranslatableField[]): string {
  // Project only the leaves we need. Use coalesce-friendly bare paths because
  // our queries are scoped to a single locale's translation docs.
  // We emit the full field tree so we can deep-pick later.
  // Easiest: project the union of root field names.
  const roots = new Set<string>()
  for (const f of fields) {
    roots.add(f.path.split(/[.[]/)[0])
  }
  return [...roots].sort().join(",\n  ")
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity doc shape varies
function getValueAtPath(doc: any, path: string): unknown {
  // Path forms (from schema-walk):
  //   "name", "description", "fullDescription"
  //   "highlights[]"  → returns the array
  //   "itinerary[].title" → returns Array<{ _key, value: string }>  (rich record)
  //   "seo.metaTitle"   → nested object
  // For export we just resolve to the raw projection. For "itinerary[].title"
  // we return the doc.itinerary array as-is and the importer/translator picks per _key.
  if (path.includes("[]")) {
    // Take everything before [] as the array path
    const arrPathRaw = path.slice(0, path.indexOf("[]"))
    const remainder = path.slice(path.indexOf("[]") + 2)
    const arr = getValueAtPath(doc, arrPathRaw)
    if (!Array.isArray(arr)) return undefined
    if (remainder === "") return arr // primitive array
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

function valueToHashInput(value: unknown, kind: TranslatableField["kind"]): string {
  if (value == null) return ""
  if (kind === "blockContent") {
    const spans = extractStrings(value).map((s) => s.text)
    return spans.join("\n")
  }
  if (kind === "stringArray") {
    return Array.isArray(value) ? value.join("\n") : ""
  }
  if (Array.isArray(value)) {
    // Keyed-object projection (e.g. itinerary[].title) — hash {_key, value} list
    return JSON.stringify(value)
  }
  return typeof value === "string" ? value : JSON.stringify(value)
}

// --- Main ---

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

async function main() {
  const translationType = getTranslationTypeName(docTypeKey as string)
  const parentField = getParentRefFieldName(translationType)
  const fields = getTranslatableFields(translationType)
  const projection = fieldsToProjection(fields)

  console.log(`[export] type=${translationType} locale=${locale} dataset=${dataset}`)
  console.log(`[export] ${fields.length} translatable fields detected`)

  const slugsList = slugsCsv
    ? slugsCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : []
  const limit = limitRaw ? Number.parseInt(limitRaw, 10) : undefined

  const params: Record<string, unknown> = {
    tType: translationType,
    lc: locale,
    parentField,
    slugs: slugsList,
    since: since ?? null,
  }

  // GROQ: pull docs matching the translation type + locale, optionally filtering
  // by parent slug (looked up via dereference) and _updatedAt. Project _id,
  // parent ref, and only the root field names we need.
  const slugFilter = slugsList.length > 0 ? `&& ${parentField}->slug.current in $slugs` : ""
  const sinceFilter = since ? "&& _updatedAt > $since" : ""
  const limitClause = limit ? `[0...${limit}]` : ""
  const query = `*[_type == $tType && language == $lc && !(_id in path("drafts.**")) ${slugFilter} ${sinceFilter}] | order(_id asc) ${limitClause} {
    _id,
    "parentId": ${parentField}._ref,
    ${projection}
  }`

  // biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity result
  const docs: any[] = await client.fetch(query, params)
  console.log(`[export] fetched ${docs.length} docs`)

  const exported: ExportedDoc[] = docs.map((doc) => {
    const fieldValues: Record<string, unknown> = {}
    const hashes: Record<string, string> = {}
    for (const f of fields) {
      const v = getValueAtPath(doc, f.path)
      fieldValues[f.path] = v ?? null
      hashes[f.path] = sha256(valueToHashInput(v, f.kind))
    }
    return {
      _id: doc._id,
      parentId: doc.parentId ?? null,
      fields: fieldValues,
      hashes,
    }
  })

  const out: ExportFile = {
    runId,
    docType: docTypeKey as string,
    translationType,
    sourceLocale: locale,
    dataset,
    generatedAt: new Date().toISOString(),
    fields,
    docs: exported.sort((a, b) => a._id.localeCompare(b._id)),
  }

  const sorted = sortKeys(out)
  writeFileSync(EXPORT_PATH, `${JSON.stringify(sorted, null, 2)}\n`, "utf-8")

  let totalFields = 0
  for (const d of exported) totalFields += Object.keys(d.fields).length
  console.log(`[export] ${exported.length} docs, ${totalFields} fields, written to ${EXPORT_PATH}`)
}

function printUsage(): void {
  console.log(`Usage: pnpm exec tsx scripts/i18n/i18n-export.ts --type <key> [options]

Dump translatable EN fields for a Sanity translation type to .planning/i18n-exports/.

Required:
  --type <key>      One of: ${IN_SCOPE_DOC_TYPES.join(", ")}

Filter (specify at least one of --slugs / --since / --all):
  --slugs <csv>     Filter to specific parent slugs
  --since <ISO>     Only docs with _updatedAt > <date>
  --all             Skip slug filter (full sweep)

Optional:
  --locale <id>     Source locale to dump (default: en)
  --limit <n>       Cap doc count
  --dataset <id>    "staging" (default) or "production"
  --help            Print this and exit

Env (read from .env.local):
  NEXT_PUBLIC_SANITY_PROJECT_ID  required
  SANITY_API_TOKEN               required
`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
