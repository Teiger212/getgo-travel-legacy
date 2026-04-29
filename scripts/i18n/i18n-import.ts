/**
 * i18n-import — read a patch JSON, render colored before/after diff in dry-run,
 * commit transactions on --apply.
 *
 * Locked behaviors:
 *   - Default dry-run: no Sanity writes without --apply.
 *   - Default dataset: staging. Production writes require --dataset production.
 *   - Per-doc transaction: one bad doc never poisons the rest.
 *   - "create" actions skipped unless --create-missing is passed.
 *   - Run log to scripts/output/i18n-import-<ts>.json (mirrors apply-content-fixes pattern).
 *
 * Usage:
 *   pnpm exec tsx scripts/i18n/i18n-import.ts --patch <path>           # dry-run with diff
 *   pnpm exec tsx scripts/i18n/i18n-import.ts --patch <path> --apply   # commit
 *   pnpm exec tsx scripts/i18n/i18n-import.ts --patch <path> --apply --create-missing
 *   pnpm exec tsx scripts/i18n/i18n-import.ts --help
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import dotenv from "dotenv"
import { createClient } from "next-sanity"
import { renderInline } from "./diff-render"
import { extractStrings } from "./portable-text"
import { getParentRefFieldName } from "./schema-walk"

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

const patchPath = argv("--patch")
const dataset = argv("--dataset", "staging") ?? "staging"
const apply = args.includes("--apply")
const createMissing = args.includes("--create-missing")
const docFilter = argv("--doc")
const yes = args.includes("--yes")

if (!patchPath) {
  console.error("[import] missing --patch <path>. Run with --help for usage.")
  process.exit(1)
}

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const apiToken = process.env.SANITY_API_TOKEN
if (!projectId) {
  console.error("[import] missing NEXT_PUBLIC_SANITY_PROJECT_ID in env")
  process.exit(1)
}
if (apply && !apiToken) {
  console.error("[import] --apply requires SANITY_API_TOKEN with write access")
  process.exit(1)
}
if (apply && dataset === "production" && !yes) {
  console.error(
    "[import] refusing to write to production without --yes. Re-run with --apply --dataset production --yes once you've reviewed the patch.",
  )
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token: apiToken,
  useCdn: false,
})

// --- Output ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
mkdirSync(OUT_DIR, { recursive: true })
const ts = new Date().toISOString().replace(/[:.]/g, "-")
const LOG_PATH = resolve(OUT_DIR, `i18n-import-${ts}.json`)

// --- Patch types ---

interface PatchEntry {
  _id: string
  action: "update" | "create"
  parentId: string | null
  locale: string
  patch: { set: Record<string, unknown> }
  preview: Record<string, { before: unknown; after: unknown }>
  hashesAtTranslation: Record<string, string>
}
interface PatchFile {
  runId: string
  docType: string
  translationType: string
  sourceLocale: string
  targetLocale: string
  dataset: string
  generatedAt: string
  idStrategy: "deterministic" | "query-first"
  entries: PatchEntry[]
}

// --- Diff rendering ---

function valueToDiffString(value: unknown): string {
  if (value == null) return ""
  if (typeof value === "string") return value
  if (Array.isArray(value)) {
    // Block content (extracted span list) → join texts; primitive arrays → join newlines
    if (
      value.length > 0 &&
      typeof value[0] === "object" &&
      value[0] !== null &&
      "text" in (value[0] as object)
    ) {
      return (value as Array<{ text: string }>).map((v) => v.text).join("\n")
    }
    if (
      value.length > 0 &&
      typeof value[0] === "object" &&
      value[0] !== null &&
      "_key" in (value[0] as object)
    ) {
      // Keyed records {_key, value}
      return (value as Array<{ value: unknown }>)
        .map((v) => (typeof v.value === "string" ? v.value : JSON.stringify(v.value)))
        .join("\n")
    }
    if (value.every((v) => typeof v === "string")) return (value as string[]).join("\n")
    // Block content (raw blocks) — extract spans
    const spans = extractStrings(value)
    if (spans.length > 0) return spans.map((s) => s.text).join("\n")
    return JSON.stringify(value, null, 2)
  }
  return JSON.stringify(value, null, 2)
}

// --- Main ---

interface DocOutcome {
  doc_id: string
  parent_id: string | null
  action: "update" | "create" | "skipped" | "no-change"
  fields: number
  status: "applied" | "dry-run" | "skipped" | "error"
  reason?: string
  error?: string
}

async function main() {
  console.log(
    `[import] dataset=${dataset} mode=${apply ? "APPLY" : "DRY-RUN"} create_missing=${createMissing}`,
  )
  console.log(`[import] reading ${patchPath}`)
  const patch = JSON.parse(readFileSync(patchPath as string, "utf-8")) as PatchFile

  const filtered = docFilter ? patch.entries.filter((e) => e._id === docFilter) : patch.entries
  console.log(
    `[import] ${filtered.length} entries (target locale: ${patch.targetLocale}, type: ${patch.translationType})`,
  )

  const counts = { update: 0, create: 0, skipped: 0, noChange: 0 }
  for (const e of filtered) {
    if (e.action === "update") counts.update++
    else if (e.action === "create") counts.create++
  }
  console.log(
    `[import] summary: ${counts.update} update, ${counts.create} create${createMissing ? "" : " (will skip without --create-missing)"}`,
  )

  const outcomes: DocOutcome[] = []
  let totalApplied = 0
  let totalErrors = 0

  for (const entry of filtered) {
    if (entry.action === "create" && !createMissing) {
      console.log(`[import] SKIP create: ${entry._id} (use --create-missing to allow)`)
      outcomes.push({
        doc_id: entry._id,
        parent_id: entry.parentId,
        action: "skipped",
        fields: Object.keys(entry.preview).length,
        status: "skipped",
        reason: "create_without_flag",
      })
      continue
    }

    // Render diff (always, dry-run or apply)
    const fieldKeys = Object.keys(entry.preview).sort()
    if (fieldKeys.length === 0) {
      outcomes.push({
        doc_id: entry._id,
        parent_id: entry.parentId,
        action: "no-change",
        fields: 0,
        status: "skipped",
        reason: "no_fields",
      })
      continue
    }

    console.log(
      `\n=== ${entry.action.toUpperCase()} ${entry._id} (parent: ${entry.parentId ?? "—"}) ===`,
    )
    for (const fp of fieldKeys) {
      const before = valueToDiffString(entry.preview[fp].before)
      const after = valueToDiffString(entry.preview[fp].after)
      console.log(`\n  [${fp}]`)
      console.log(`  ${renderInline(before, after).split("\n").join("\n  ")}`)
    }

    if (!apply) {
      outcomes.push({
        doc_id: entry._id,
        parent_id: entry.parentId,
        action: entry.action,
        fields: fieldKeys.length,
        status: "dry-run",
      })
      continue
    }

    // --- Apply ---
    try {
      if (entry.action === "create") {
        if (!entry.parentId) {
          throw new Error("create_without_parentId")
        }
        const parentField = getParentRefFieldName(patch.translationType)
        await client.createIfNotExists({
          _id: entry._id,
          _type: patch.translationType,
          [parentField]: { _type: "reference", _ref: entry.parentId },
          language: patch.targetLocale,
        })
      }

      const tx = client.transaction()
      tx.patch(entry._id, (p) => p.set(entry.patch.set))
      await tx.commit()

      totalApplied++
      outcomes.push({
        doc_id: entry._id,
        parent_id: entry.parentId,
        action: entry.action,
        fields: fieldKeys.length,
        status: "applied",
      })
    } catch (err) {
      totalErrors++
      outcomes.push({
        doc_id: entry._id,
        parent_id: entry.parentId,
        action: entry.action,
        fields: fieldKeys.length,
        status: "error",
        error: err instanceof Error ? err.message : String(err),
      })
      console.error(
        `[import] ERROR on ${entry._id}: ${err instanceof Error ? err.message : String(err)}`,
      )
    }
  }

  const summary = {
    timestamp: new Date().toISOString(),
    patch_path: patchPath,
    dataset,
    apply,
    create_missing: createMissing,
    total_entries: filtered.length,
    total_applied: totalApplied,
    total_errors: totalErrors,
  }
  writeFileSync(LOG_PATH, JSON.stringify({ summary, outcomes }, null, 2))

  console.log(`\n[import] log: ${LOG_PATH}`)
  if (apply) {
    console.log(
      `[import] APPLIED: ${totalApplied} docs (${totalErrors} errors). Re-run with same patch is safe (idempotent).`,
    )
  } else {
    console.log(
      `[import] DRY-RUN: would update ${counts.update} docs${
        createMissing ? `, create ${counts.create} new` : ""
      }. Re-run with --apply to commit.`,
    )
  }
}

function printUsage(): void {
  console.log(`Usage: pnpm exec tsx scripts/i18n/i18n-import.ts --patch <path> [options]

Render diff (dry-run) or commit transactions (--apply) for a translation patch JSON.

Required:
  --patch <path>        Path to patch JSON written by i18n-translate.ts

Optional:
  --dataset <id>        "staging" (default) or "production" — explicit for prod writes
  --apply               Commit transactions to Sanity (default: dry-run with diff render)
  --yes                 Required to commit when --dataset production (safety guard)
  --create-missing      Allow creating new translation docs when patch action="create"
  --doc <id>            Filter to one doc id
  --help                Print this and exit

Env (read from .env.local):
  NEXT_PUBLIC_SANITY_PROJECT_ID  required
  SANITY_API_TOKEN               required (for --apply)
`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
