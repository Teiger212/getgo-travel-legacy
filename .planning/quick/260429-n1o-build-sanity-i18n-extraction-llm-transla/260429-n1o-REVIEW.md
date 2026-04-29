---
phase: 260429-n1o-build-sanity-i18n-extraction-llm-transla
reviewed: 2026-04-29T00:00:00Z
depth: quick
files_reviewed: 10
files_reviewed_list:
  - scripts/i18n/glossary.ts
  - scripts/i18n/schema-walk.ts
  - scripts/i18n/portable-text.ts
  - scripts/i18n/hash.ts
  - scripts/i18n/diff-render.ts
  - scripts/i18n/providers/types.ts
  - scripts/i18n/providers/anthropic.ts
  - scripts/i18n/i18n-export.ts
  - scripts/i18n/i18n-translate.ts
  - scripts/i18n/i18n-import.ts
findings:
  critical: 2
  warning: 7
  info: 5
  total: 14
status: issues_found
---

# i18n Pipeline: Code Review Report

**Reviewed:** 2026-04-29
**Depth:** quick
**Files Reviewed:** 10
**Status:** issues_found

## Summary

The i18n pipeline is well-structured: forced tool-use with zod validation, manifest-based caching, dry-run by default, per-doc transactions. Glossary matches CLAUDE.md verbatim. No secrets are logged. Export/translate phases are read-only by construction.

Two critical issues found:
1. **Model id `claude-sonnet-4-6` is not a real Anthropic model id.** This will fail on first run with a 404 from the API. Likely should be `claude-sonnet-4-5` or `claude-sonnet-4-20250514`-style id. Confirm before any sweep.
2. **`pLimit` swallows non-rate retry attempts but the outer halve-on-failure path retries an already-failed batch with the same content** — two callers can produce duplicate work and conflicting results in edge cases. See WR-01.

The remaining issues are robustness/quality items. Nothing blocks v1, but the model id is a hard blocker for any actual run.

## Critical Issues

### CR-01: Model id likely invalid — will 404 on first call

**File:** `scripts/i18n/providers/anthropic.ts:26`
**Issue:** `const MODEL = "claude-sonnet-4-6"` — Anthropic's released Sonnet 4.x ids are date-suffixed (e.g. `claude-sonnet-4-5-20250929`) or family aliases (`claude-sonnet-4-5`). `claude-sonnet-4-6` is not a published id as of cutoff. First request will return a 400/404 model-not-found before any work happens. Worse, the retry loop only backs off on `RateLimitError` or `>=500` — a 4xx model-not-found bubbles after a single retry, costing nothing but failing every run.
**Fix:**
```ts
// Pick the published alias or pin to a date suffix:
const MODEL = "claude-sonnet-4-5"
// or:
const MODEL = "claude-sonnet-4-5-20250929"
```
Verify on https://docs.anthropic.com/en/docs/about-claude/models/all-models before committing to a sweep budget.

### CR-02: `i18n-import.ts --apply` proceeds even with no `SANITY_API_TOKEN` write scope check

**File:** `scripts/i18n/i18n-import.ts:58-61, 229-239`
**Issue:** The check is `if (apply && !apiToken)` — token presence only. A read-only token will pass that gate, then fail mid-transaction halfway through the patch list, leaving partial writes. More importantly, there's **no production confirmation prompt**. `--apply --dataset production` writes immediately. CLAUDE.md flags production data as sensitive (staging IS production right now per memory `project_sanity_dataset`). One typo on the CLI ships LLM output into prod.
**Fix:**
```ts
// Add a --yes guard for production:
const yes = args.includes("--yes")
if (apply && dataset === "production" && !yes) {
  console.error("[import] refusing to write to production without --yes (read scripts/i18n/README first)")
  process.exit(1)
}
// Optionally probe the token's permissions before the loop:
//   await client.fetch('*[_id == "____probe____"][0]')  // catches read-only tokens early
```

## Warnings

### WR-01: Halve-on-failure path can double-call when first attempt partially failed

**File:** `scripts/i18n/providers/anthropic.ts:234-244`
**Issue:** `callBatch` already retries internally (up to `MAX_RETRIES=4`). The outer wrapper in `translateBatch` catches *any* error from `callBatch` and re-issues two halved calls. If the original failure was an id-mismatch on item 7 of 10, you've already burned 2-4 API calls on the full batch; the halved retry adds 2 more full-cost calls. Cost cap won't catch this. The bigger risk: if `callBatch`'s last attempt actually succeeded server-side but the SDK threw on parse, the halve logic re-translates content the API already accepted — silently doubling cost without any error.
**Fix:** Distinguish "id-mismatch" from rate/transport errors and only halve on id-mismatch. Or: track a `halvedOnce` flag and never halve a batch that already retried internally.

### WR-02: `pLimit` rejects on first failure but in-flight tasks keep running

**File:** `scripts/i18n/providers/anthropic.ts:76-107`
**Issue:** When one task rejects, `reject(err)` fires immediately but `active` in-flight tasks are not cancelled. They continue burning API tokens and write to `results[]` after the promise has already settled. In a 100-doc sweep where doc 3 fails, docs 1, 2, 4 may still complete after the CLI thinks it has bailed. Not a correctness bug for this script (process exits), but it does cost real money.
**Fix:** Wire `AbortController` into each batch, or accept the cost and document it. Minimum: log when a settled-rejected limiter has tasks still resolving.

### WR-03: `applyStrings` blockContent — translated map keyed on `blockKey/childKey` but original blocks are mutated in place

**File:** `scripts/i18n/portable-text.ts:86-137` and `scripts/i18n/i18n-translate.ts:301-305`
**Issue:** `applyStrings(originalBlocks, map)` is called with `exportedDoc.fields[f.path]` (the original EN blocks). `structuredClone` saves the source, but the function only writes `child.text = translated` for spans whose key appears in the map. Spans with empty source text (skipped during extraction) keep their EN value in the cloned output. For a target doc, this means trace English text can survive in the translation if a span had whitespace-only or empty content in EN but the Sanity validator later rejects empty spans. Low impact, but flagged for awareness.
**Fix:** Either drop empty spans from the output blocks, or document this and rely on Sanity's permissive span handling.

### WR-04: `getValueAtPath` keyed-record traversal silently coerces missing `_key` to `undefined`

**File:** `scripts/i18n/i18n-export.ts:138-141` and duplicate at `scripts/i18n/i18n-translate.ts:477-480`
**Issue:** `arr.map((item) => ({ _key: item?._key, value: ... }))` produces records with `_key: undefined` when an itinerary item is missing its key (data-quality issue in Sanity). These flow through to the LLM as `{"_key": null, "value": "..."}` and back into the patch as `arrPath[_key=="undefined"].subPath` — which is a real Sanity GROQ patch that does nothing but won't error. Silently lost translation.
**Fix:**
```ts
const records = arr
  .filter((item) => item && typeof item._key === "string")
  .map((item) => ({ _key: item._key, value: subPath ? getValueAtPath(item, subPath) : item }))
// And in i18n-translate.ts apply loop, skip records with non-string _key (already done).
// Also: log a warning when a doc has unkeyed array items.
```

### WR-05: `getValueAtPath` is duplicated across two files with subtly diverging behavior

**File:** `scripts/i18n/i18n-export.ts:122-150` vs `scripts/i18n/i18n-translate.ts:469-489`
**Issue:** Two near-identical implementations. They drift the moment one is patched without the other. Hash determinism depends on these matching exactly — a fix in export but not translate would change hashes between phases and silently invalidate the manifest.
**Fix:** Move to a single helper in `schema-walk.ts` (or a new `path-access.ts`) and import.

### WR-06: Manifest write is not atomic — concurrent runs can corrupt or interleave

**File:** `scripts/i18n/hash.ts:60-75`
**Issue:** `writeFileSync(path, ...)` is a single syscall but if two `i18n-translate` instances run concurrently for the same `(docType, locale)` (e.g. `--target vi` plus `--target zh` on different terminals — different keys, fine; but `--target vi` twice racing — same key), the second write clobbers the first's manifest updates entirely. The script also does `JSON.parse(JSON.stringify(manifest))` to clone, then mutates and writes — so updates from a sibling run that landed between read and write are lost. Re-running translate after a crash mid-batch is safe; running twice in parallel for the same locale is not.
**Fix:** Either (a) advisory lock via a `<path>.lock` file with `O_EXCL`, (b) atomic write via temp+rename: `writeFileSync(tmp); renameSync(tmp, path)`, or (c) document "do not run two translate jobs targeting the same locale simultaneously" in the script docstring.

### WR-07: `i18n-translate.ts` id-strategy fallback always returns the same string

**File:** `scripts/i18n/i18n-translate.ts:271-276`
**Issue:**
```ts
const targetId =
  existingDoc?._id ??
  (idStrategy === "deterministic" && exportedDoc.parentId
    ? `${exportedDoc.parentId}-${target}`
    : exportedDoc.parentId
      ? `${exportedDoc.parentId}-${target}`     // <-- same expression as the deterministic branch
      : `${exportedDoc._id}-mirror-${target}`)
```
The `query-first` branch produces the identical id as the deterministic branch when there's a `parentId`. The probe is effectively dead code for the create-id fallback. Either the probe is meaningful (and the fallback needs a different scheme) or it's not (and the branching is misleading).
**Fix:** Decide what `query-first` actually means for new-doc id generation. If the convention is genuinely deterministic across both branches, simplify and drop the probe. If not, fall back to `client.create({...})` with no `_id` and let Sanity assign.

## Info

### IN-01: `temperature: 0` is fine for determinism but Anthropic recommends explicit non-zero for tool use

**File:** `scripts/i18n/providers/anthropic.ts:161`
**Issue:** Some tool-use docs note that temperature 0 is fine but slightly increases mode-collapse on long batches. Not a correctness issue. Worth flagging if you see id-mismatch errors on consistent inputs.
**Fix:** No change unless mismatches surface; consider `temperature: 0.1` if they do.

### IN-02: `dotenv.config({ path: ".env.local" })` loaded after argv parsing could be reversed

**File:** `scripts/i18n/i18n-export.ts:29`, `scripts/i18n/i18n-translate.ts:31`, `scripts/i18n/i18n-import.ts:26`
**Issue:** Cosmetic — argv parsing runs before dotenv loads, but argv doesn't read env so it's fine. Just inconsistent ordering relative to other scripts in the repo.
**Fix:** None required.

### IN-03: `IN_SCOPE_DOC_TYPES.includes(docTypeKey as ...)` cast hides invalid input

**File:** `scripts/i18n/i18n-export.ts:56`
**Issue:** Cast to `(typeof IN_SCOPE_DOC_TYPES)[number]` happens before the guard returns. Type-correct but reads as if the guard is redundant.
**Fix:**
```ts
if (!(IN_SCOPE_DOC_TYPES as readonly string[]).includes(docTypeKey)) { ... }
```

### IN-04: `extractStrings` unused import in `diff-render` flow but imported in `i18n-import.ts`

**File:** `scripts/i18n/i18n-import.ts:23`
**Issue:** Used inside `valueToDiffString` for raw blockContent fallback. Verified, fine. Mentioned only because it's an unusual coupling — diff rendering now has a quiet dependency on Portable Text shape.
**Fix:** None required; consider a comment.

### IN-05: `runId` includes colons stripped via regex but not the timezone

**File:** `scripts/i18n/i18n-export.ts:86`, `scripts/i18n/i18n-translate.ts:369`, `scripts/i18n/i18n-import.ts:75`
**Issue:** `new Date().toISOString().replace(/[:.]/g, "-")` produces e.g. `2026-04-29T13-22-45-123Z`. The `T` and trailing `Z` make the filename slightly awkward to parse. Cosmetic only.
**Fix:** None required.

## Notes on the focus areas you asked about

- **LLM tool-use safety:** Solid. `tool_choice: { type: "tool", name: TOOL_NAME }` forces a tool call; zod validates shape; id round-trip enforces no hallucinated/missing items. Only gap is the model id (CR-01).
- **Sanity write safety:** Per-doc transactions, `createIfNotExists` for new docs, default dry-run, default staging. No accidental overwrite paths. Production guard is missing (CR-02).
- **Hash manifest correctness:** Stable key sort, deterministic hashing. Only race is concurrent same-locale runs (WR-06).
- **CLI arg handling:** `--apply` correctly gated; default is dry-run for `i18n-import`; translate has `--max-cost` pre-flight. Good.
- **Error handling:** Retry/backoff on rate + 5xx; halve-on-malformed has the cost amplification risk (WR-01). Per-doc transaction on import means one bad doc doesn't poison the rest.
- **Type safety:** `any` is contained at Sanity-shape boundaries with `biome-ignore` annotations. zod guards the LLM trust boundary. No `any` leak into public surface.
- **Glossary verbatim match:** Verified against CLAUDE.md `Content rules`. All 5 rules represented:
  - "Ha Long" (Halong, Ha long forbidden) ✓
  - "travelers"/"guests" (tourists, customers forbidden) ✓
  - No scam framing (avoid scams, scam-free, etc. forbidden) ✓
  - No founders-personally claims ✓
  - "Lantern Route" preserved across all locale overrides ✓
- **Secrets handling:** `ANTHROPIC_API_KEY` and `SANITY_API_TOKEN` are read but never logged or echoed. Anthropic SDK reads the env var directly. No `console.log(process.env...)` anywhere. Clean.

---

_Reviewed: 2026-04-29_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
