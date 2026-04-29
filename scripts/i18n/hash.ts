/**
 * Deterministic content hashing + manifest read/write.
 *
 * Why: skip re-translation when the source EN value hasn't changed since the
 * last run. Manifest survives unrelated _updatedAt churn (e.g. region-tag
 * edits) and avoids burning API credits on no-op runs.
 *
 * Manifest layout: .planning/i18n-cache/<docType>-<locale>.json
 *   { [docId]: { [fieldPath]: { enHash: string, translatedAt: string } } }
 */
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"

export interface ManifestEntry {
  enHash: string
  translatedAt: string
}

export type DocManifest = Record<string, Record<string, ManifestEntry>>

/** Stable JSON key sort, then sha256 hex digest. Strings hash directly. */
export function sha256(value: string | unknown): string {
  const input = typeof value === "string" ? value : JSON.stringify(sortKeysRecursive(value))
  return createHash("sha256").update(input, "utf8").digest("hex")
}

function sortKeysRecursive(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysRecursive)
  }
  if (value !== null && typeof value === "object") {
    const obj = value as Record<string, unknown>
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(obj).sort()) {
      out[k] = sortKeysRecursive(obj[k])
    }
    return out
  }
  return value
}

function manifestPath(docType: string, locale: string): string {
  return resolve(process.cwd(), ".planning/i18n-cache", `${docType}-${locale}.json`)
}

export function readManifest(docType: string, locale: string): DocManifest {
  const path = manifestPath(docType, locale)
  if (!existsSync(path)) return {}
  try {
    const raw = readFileSync(path, "utf-8")
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object") return {}
    return parsed as DocManifest
  } catch {
    return {}
  }
}

export function writeManifest(docType: string, locale: string, manifest: DocManifest): string {
  const path = manifestPath(docType, locale)
  mkdirSync(dirname(path), { recursive: true })
  // Stable output: sort doc ids and field paths
  const sorted: DocManifest = {}
  for (const docId of Object.keys(manifest).sort()) {
    const fields = manifest[docId]
    const sortedFields: Record<string, ManifestEntry> = {}
    for (const fieldPath of Object.keys(fields).sort()) {
      sortedFields[fieldPath] = fields[fieldPath]
    }
    sorted[docId] = sortedFields
  }
  writeFileSync(path, `${JSON.stringify(sorted, null, 2)}\n`, "utf-8")
  return path
}
