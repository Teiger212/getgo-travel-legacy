/**
 * Phase 29 — Apply audit findings back to Sanity
 *
 * Reads audit JSON (openai-audit or semantic-fixes) and applies the suggested
 * substring replacements or removals to live cruiseTranslation / tourTranslation docs.
 *
 * Supports `__REMOVE__` sentinel in `suggested` field — removes array elements
 * by rebuilding the array without flagged indices (avoids index-shifting).
 *
 * Safety:
 *   - Dry-run by default; --confirm to write
 *   - Per-doc transaction (atomic per doc; one doc failing won't poison others)
 *   - Verifies Codex's `current` substring is actually present in the live
 *     field before patching (data-drift guard — skips silently if not)
 *   - Skips findings on `tourName`/`cruiseName` (those are projected from the
 *     parent doc; patching would require a separate write path)
 *   - Writes a per-run log to scripts/output/apply-{ts}.json
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/apply-content-fixes.ts --report scripts/output/openai-audit-2026-04-15T06-47-26-352Z.json --severity P0
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/apply-content-fixes.ts --report ... --severity P0 --confirm
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- CLI ---

const args = process.argv.slice(2)
const arg = (name: string, fallback?: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}
const reportPath = arg("--report")
if (!reportPath) {
  console.error("Missing --report <audit JSON path>")
  process.exit(1)
}
const severityCsv = arg("--severity", "P0") ?? "P0"
const severities = new Set(severityCsv.split(",").map((s) => s.trim()))
const typeFilter = (arg("--type", "both") ?? "both") as "cruise" | "tour" | "both"
const docIdFilter = arg("--doc")
const docLimit = Number.parseInt(arg("--limit", "0") ?? "0", 10) || undefined
const dryRun = !args.includes("--confirm")

// --- Env / client ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const sanityToken = process.env.SANITY_API_TOKEN

if (!projectId) exitErr("Missing NEXT_PUBLIC_SANITY_PROJECT_ID")
if (!sanityToken) exitErr("Missing SANITY_API_TOKEN (write access required)")

function exitErr(msg: string): never {
  console.error(msg)
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token: sanityToken,
  useCdn: false,
})

// --- Output ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
mkdirSync(OUT_DIR, { recursive: true })
const ts = new Date().toISOString().replace(/[:.]/g, "-")
const LOG_PATH = resolve(OUT_DIR, `apply-${ts}.json`)

// --- Audit shapes ---

interface Finding {
  field: string
  severity: "P0" | "P1" | "P2"
  issue: string
  current: string
  suggested: string
}
interface DocResult {
  doc_id: string
  doc_type: "cruise" | "tour"
  doc_name: string
  findings: Finding[]
  error?: string
}
interface AuditFile {
  metadata: { model: string; dataset: string; total_docs_audited: number }
  results: DocResult[]
}

// --- Field path parser ---

interface PathSegment {
  key: string
  index?: number
}

function parsePath(path: string): PathSegment[] {
  const segs: PathSegment[] = []
  for (const m of path.matchAll(/([A-Za-z_][A-Za-z0-9_]*)(?:\[(\d+)\])?/g)) {
    segs.push({ key: m[1], index: m[2] !== undefined ? Number(m[2]) : undefined })
  }
  return segs
}

// biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity doc shape
type SanityDoc = Record<string, any>

interface ResolvedField {
  value: unknown
  setter:
    | { kind: "topLevelString"; field: string }
    | { kind: "stringArrayElement"; field: string; index: number }
    | { kind: "keyedObjectField"; selector: string; field: string }
    | { kind: "stringInKeyedObjectStringArray"; selector: string; field: string; index: number }
    | { kind: "skip"; reason: string }
}

const KEYED_ARRAY_FIELDS = new Set(["itinerary", "cabinTypes"])

function resolveField(doc: SanityDoc, path: string): ResolvedField {
  const segs = parsePath(path)
  if (segs.length === 0) return { value: undefined, setter: { kind: "skip", reason: "empty_path" } }
  const top = segs[0]

  // Top-level scalar: "description"
  if (segs.length === 1 && top.index === undefined) {
    if (top.key === "tourName" || top.key === "cruiseName") {
      return { value: undefined, setter: { kind: "skip", reason: "name_on_parent_doc" } }
    }
    return { value: doc[top.key], setter: { kind: "topLevelString", field: top.key } }
  }

  // Top-level string-array element: "highlights[3]", "includes[2]", "excludes[0]"
  if (segs.length === 1 && top.index !== undefined) {
    const arr = doc[top.key]
    if (!Array.isArray(arr)) return { value: undefined, setter: { kind: "skip", reason: "not_array" } }
    return {
      value: arr[top.index],
      setter: { kind: "stringArrayElement", field: top.key, index: top.index },
    }
  }

  // Two-segment, keyed-array object: "itinerary[1].description", "cabinTypes[0].name", "cabinTypes[0].amenities[2]"
  if (segs.length === 2 && top.index !== undefined && KEYED_ARRAY_FIELDS.has(top.key)) {
    const arr = doc[top.key]
    if (!Array.isArray(arr)) return { value: undefined, setter: { kind: "skip", reason: "not_array" } }
    const elem = arr[top.index]
    if (!elem) return { value: undefined, setter: { kind: "skip", reason: "out_of_bounds" } }
    const key = elem._key
    if (!key) return { value: undefined, setter: { kind: "skip", reason: "missing_key" } }
    const sub = segs[1]
    if (sub.index === undefined) {
      return {
        value: elem[sub.key],
        setter: {
          kind: "keyedObjectField",
          selector: `${top.key}[_key=="${key}"]`,
          field: sub.key,
        },
      }
    }
    const subArr = elem[sub.key]
    if (!Array.isArray(subArr)) return { value: undefined, setter: { kind: "skip", reason: "not_subarray" } }
    return {
      value: subArr[sub.index],
      setter: {
        kind: "stringInKeyedObjectStringArray",
        selector: `${top.key}[_key=="${key}"]`,
        field: sub.key,
        index: sub.index,
      },
    }
  }

  // Three-segment keyed: "itinerary[1].activities[2].activity"
  if (
    segs.length === 3 &&
    top.index !== undefined &&
    KEYED_ARRAY_FIELDS.has(top.key) &&
    segs[1].index !== undefined &&
    segs[1].key === "activities"
  ) {
    const arr = doc[top.key]
    if (!Array.isArray(arr)) return { value: undefined, setter: { kind: "skip", reason: "not_array" } }
    const elem = arr[top.index]
    if (!elem) return { value: undefined, setter: { kind: "skip", reason: "out_of_bounds" } }
    const elemKey = elem._key
    if (!elemKey) return { value: undefined, setter: { kind: "skip", reason: "missing_key" } }
    const acts = elem.activities
    if (!Array.isArray(acts)) return { value: undefined, setter: { kind: "skip", reason: "not_subarray" } }
    const act = acts[segs[1].index]
    if (!act) return { value: undefined, setter: { kind: "skip", reason: "out_of_bounds_activity" } }
    const actKey = act._key
    if (!actKey) return { value: undefined, setter: { kind: "skip", reason: "missing_activity_key" } }
    const leafField = segs[2].key
    return {
      value: act[leafField],
      setter: {
        kind: "keyedObjectField",
        selector: `${top.key}[_key=="${elemKey}"].activities[_key=="${actKey}"]`,
        field: leafField,
      },
    }
  }

  return { value: undefined, setter: { kind: "skip", reason: `unsupported_path:${path}` } }
}

// Walk a Sanity selector like `itinerary[_key=="abc"].activities[_key=="def"]`
function walkSelector(shadow: SanityDoc, selector: string): unknown {
  let cur: unknown = shadow
  for (const m of selector.matchAll(/([A-Za-z_][A-Za-z0-9_]*)(?:\[_key=="([^"]+)"\])?/g)) {
    if (cur === null || typeof cur !== "object") return undefined
    const arr = (cur as SanityDoc)[m[1]]
    if (m[2] !== undefined) {
      if (!Array.isArray(arr)) return undefined
      cur = arr.find((e) => (e as SanityDoc)?._key === m[2])
    } else {
      cur = arr
    }
  }
  return cur
}

function applyToShadow(shadow: SanityDoc, selector: string, field: string, value: string): void {
  const obj = walkSelector(shadow, selector)
  if (obj && typeof obj === "object") (obj as SanityDoc)[field] = value
}

function applyToShadowArrayIndex(
  shadow: SanityDoc,
  selector: string,
  field: string,
  index: number,
  value: string,
): void {
  const obj = walkSelector(shadow, selector)
  if (obj && typeof obj === "object") {
    const arr = (obj as SanityDoc)[field]
    if (Array.isArray(arr)) arr[index] = value
  }
}

// --- Main ---

interface ApplyOutcome {
  doc_id: string
  doc_name: string
  applied: number
  skipped_substring_not_found: number
  skipped_unsupported: number
  errors: number
  details: Array<{
    field: string
    status: "applied" | "skipped" | "error"
    reason?: string
    before?: string
    after?: string
  }>
}

async function main() {
  console.log(
    `[apply] dataset=${dataset} dry_run=${dryRun} severities=${[...severities].join(",")} type=${typeFilter}`,
  )
  console.log(`[apply] reading ${reportPath}`)
  const audit = JSON.parse(readFileSync(reportPath as string, "utf-8")) as AuditFile

  let candidateDocs = audit.results.filter(
    (r) =>
      !r.error &&
      r.findings.some((f) => severities.has(f.severity)) &&
      (typeFilter === "both" || r.doc_type === typeFilter) &&
      (!docIdFilter || r.doc_id === docIdFilter),
  )
  if (docLimit) candidateDocs = candidateDocs.slice(0, docLimit)
  console.log(`[apply] ${candidateDocs.length} docs to process`)

  const outcomes: ApplyOutcome[] = []
  let totalApplied = 0
  let totalSkipped = 0
  let totalErrors = 0
  const startedAt = Date.now()

  for (let i = 0; i < candidateDocs.length; i++) {
    const result = candidateDocs[i]
    const docType = result.doc_type === "cruise" ? "cruiseTranslation" : "tourTranslation"

    let doc: SanityDoc | null = null
    try {
      doc = (await client.getDocument(result.doc_id)) as SanityDoc | null
    } catch (e) {
      const out: ApplyOutcome = {
        doc_id: result.doc_id,
        doc_name: result.doc_name,
        applied: 0,
        skipped_substring_not_found: 0,
        skipped_unsupported: 0,
        errors: 1,
        details: [
          {
            field: "(doc fetch)",
            status: "error",
            reason: e instanceof Error ? e.message : String(e),
          },
        ],
      }
      outcomes.push(out)
      totalErrors += 1
      continue
    }
    if (!doc) {
      outcomes.push({
        doc_id: result.doc_id,
        doc_name: result.doc_name,
        applied: 0,
        skipped_substring_not_found: 0,
        skipped_unsupported: 0,
        errors: 1,
        details: [{ field: "(doc fetch)", status: "error", reason: "doc_not_found" }],
      })
      totalErrors += 1
      continue
    }
    if (doc._type !== docType) {
      outcomes.push({
        doc_id: result.doc_id,
        doc_name: result.doc_name,
        applied: 0,
        skipped_substring_not_found: 0,
        skipped_unsupported: 0,
        errors: 1,
        details: [{ field: "(doc fetch)", status: "error", reason: `wrong_type:${doc._type}` }],
      })
      totalErrors += 1
      continue
    }

    const outcome: ApplyOutcome = {
      doc_id: result.doc_id,
      doc_name: result.doc_name,
      applied: 0,
      skipped_substring_not_found: 0,
      skipped_unsupported: 0,
      errors: 0,
      details: [],
    }

    const tx = client.transaction()
    const filtered = result.findings.filter((f) => severities.has(f.severity))
    // Shadow doc lets multiple findings on the same field stack
    const shadow: SanityDoc = JSON.parse(JSON.stringify(doc))

    // --- Handle __REMOVE__ findings first (array element removals) ---
    const removals = filtered.filter((f) => f.suggested === "__REMOVE__")
    const replacements = filtered.filter((f) => f.suggested !== "__REMOVE__")

    if (removals.length > 0) {
      // Group removals by top-level array field
      const removalsByField = new Map<string, { indices: Set<number>; findings: Finding[] }>()
      for (const finding of removals) {
        const r = resolveField(shadow, finding.field)
        if (r.setter.kind === "stringArrayElement") {
          const key = r.setter.field
          if (!removalsByField.has(key)) removalsByField.set(key, { indices: new Set(), findings: [] })
          const group = removalsByField.get(key)!
          // Verify the item still matches before marking for removal
          const arr = shadow[key]
          if (Array.isArray(arr) && arr[r.setter.index] === finding.current) {
            group.indices.add(r.setter.index)
            group.findings.push(finding)
          } else {
            outcome.skipped_substring_not_found += 1
            outcome.details.push({
              field: finding.field,
              status: "skipped",
              reason: "current_value_not_matching",
            })
          }
        } else if (r.setter.kind === "stringInKeyedObjectStringArray") {
          // For nested arrays (e.g., cabinTypes[0].amenities[2]), use keyed unset
          const nestedSetter = r.setter
          const obj = walkSelector(shadow, nestedSetter.selector)
          if (obj && typeof obj === "object") {
            const arr = (obj as SanityDoc)[nestedSetter.field]
            if (Array.isArray(arr) && arr[nestedSetter.index] === finding.current) {
              const filteredArr = arr.filter((_: unknown, idx: number) => idx !== nestedSetter.index)
              ;(obj as SanityDoc)[nestedSetter.field] = filteredArr
              tx.patch(result.doc_id, (p) =>
                p.set({ [`${nestedSetter.selector}.${nestedSetter.field}`]: filteredArr }),
              )
              outcome.applied += 1
              outcome.details.push({
                field: finding.field,
                status: "applied",
                before: finding.current.slice(0, 200),
                after: "(removed)",
              })
            } else {
              outcome.skipped_substring_not_found += 1
              outcome.details.push({
                field: finding.field,
                status: "skipped",
                reason: "current_value_not_matching",
              })
            }
          }
        } else if (r.setter.kind === "skip") {
          outcome.skipped_unsupported += 1
          outcome.details.push({ field: finding.field, status: "skipped", reason: r.setter.reason })
        } else {
          outcome.skipped_unsupported += 1
          outcome.details.push({
            field: finding.field,
            status: "skipped",
            reason: `remove_not_supported_for_${r.setter.kind}`,
          })
        }
      }

      // Apply batched removals per top-level array field
      for (const [fieldName, { indices, findings: fieldFindings }] of removalsByField) {
        const arr = shadow[fieldName]
        if (!Array.isArray(arr)) continue
        const filteredArr = arr.filter((_: unknown, idx: number) => !indices.has(idx))
        shadow[fieldName] = filteredArr
        tx.patch(result.doc_id, (p) => p.set({ [fieldName]: filteredArr }))
        outcome.applied += indices.size
        for (const f of fieldFindings) {
          outcome.details.push({
            field: f.field,
            status: "applied",
            before: f.current.slice(0, 200),
            after: "(removed)",
          })
        }
      }
    }

    // --- Handle substring replacements ---
    for (const finding of replacements) {
      const r = resolveField(shadow, finding.field)
      if (r.setter.kind === "skip") {
        outcome.skipped_unsupported += 1
        outcome.details.push({ field: finding.field, status: "skipped", reason: r.setter.reason })
        continue
      }
      const before = r.value
      if (typeof before !== "string") {
        outcome.skipped_unsupported += 1
        outcome.details.push({
          field: finding.field,
          status: "skipped",
          reason: `not_string:${typeof before}`,
        })
        continue
      }
      if (!before.includes(finding.current)) {
        outcome.skipped_substring_not_found += 1
        outcome.details.push({
          field: finding.field,
          status: "skipped",
          reason: "current_substring_not_in_field",
        })
        continue
      }
      const after = before.replace(finding.current, finding.suggested)
      if (after === before) {
        outcome.skipped_substring_not_found += 1
        outcome.details.push({
          field: finding.field,
          status: "skipped",
          reason: "no_change_after_replace",
        })
        continue
      }

      const setter = r.setter
      if (setter.kind === "topLevelString") {
        shadow[setter.field] = after
        tx.patch(result.doc_id, (p) => p.set({ [setter.field]: after }))
      } else if (setter.kind === "stringArrayElement") {
        const arr = shadow[setter.field] as string[]
        arr[setter.index] = after
        tx.patch(result.doc_id, (p) => p.set({ [`${setter.field}[${setter.index}]`]: after }))
      } else if (setter.kind === "keyedObjectField") {
        applyToShadow(shadow, setter.selector, setter.field, after)
        tx.patch(result.doc_id, (p) => p.set({ [`${setter.selector}.${setter.field}`]: after }))
      } else if (setter.kind === "stringInKeyedObjectStringArray") {
        applyToShadowArrayIndex(shadow, setter.selector, setter.field, setter.index, after)
        tx.patch(result.doc_id, (p) =>
          p.set({ [`${setter.selector}.${setter.field}[${setter.index}]`]: after }),
        )
      }

      outcome.applied += 1
      outcome.details.push({
        field: finding.field,
        status: "applied",
        before: before.slice(0, 200),
        after: after.slice(0, 200),
      })
    }

    if (outcome.applied > 0 && !dryRun) {
      try {
        await tx.commit()
      } catch (e) {
        outcome.errors += 1
        outcome.details.push({
          field: "(commit)",
          status: "error",
          reason: e instanceof Error ? e.message : String(e),
        })
        totalErrors += 1
      }
    }

    totalApplied += outcome.applied
    totalSkipped += outcome.skipped_substring_not_found + outcome.skipped_unsupported
    outcomes.push(outcome)

    if ((i + 1) % 10 === 0 || i === candidateDocs.length - 1) {
      const elapsed = Math.round((Date.now() - startedAt) / 1000)
      console.log(
        `[apply] ${i + 1}/${candidateDocs.length} (${elapsed}s) — applied=${totalApplied} skipped=${totalSkipped} errors=${totalErrors}`,
      )
    }
  }

  const summary = {
    timestamp: new Date().toISOString(),
    dry_run: dryRun,
    report_path: reportPath,
    severities: [...severities],
    type_filter: typeFilter,
    doc_filter: docIdFilter ?? null,
    docs_processed: outcomes.length,
    total_applied: totalApplied,
    total_skipped: totalSkipped,
    total_errors: totalErrors,
  }
  writeFileSync(LOG_PATH, JSON.stringify({ summary, outcomes }, null, 2))
  console.log(
    `\n[apply] ${dryRun ? "DRY-RUN" : "APPLIED"}: ${totalApplied} fixes across ${outcomes.length} docs (skipped ${totalSkipped}, errors ${totalErrors})`,
  )
  console.log(`[apply] log: ${LOG_PATH}`)
  if (dryRun) console.log(`[apply] re-run with --confirm to write`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
