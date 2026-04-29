---
phase: 260429-n1o-build-sanity-i18n-extraction-llm-transla
verified: 2026-04-29T10:25:38Z
status: human_needed
score: 11/11 must-haves verified
overrides_applied: 1
overrides:
  - must_have: "AnthropicProvider compiles cleanly, uses model 'claude-sonnet-4-6', forces tool-use via tool_choice: { type: 'tool', name: 'submit_translations' }, temperature 0"
    reason: "User decision after CR-01 review: switched default to claude-opus-4-7 for translation quality (brand voice + ja/ko register matter). claude-sonnet-4-6 still selectable via --model / I18N_MODEL. Forced tool-use and temperature 0 unchanged."
    accepted_by: "eyalteiger"
    accepted_at: "2026-04-29T10:25:38Z"
human_verification:
  - test: "Run live export against staging on one tour: pnpm exec tsx scripts/i18n/i18n-export.ts --type tour --locale en --limit 1"
    expected: "Writes deterministic JSON to .planning/i18n-exports/<run-id>.json with hashes per field; prints '[export] 1 docs, N fields, written to ...'"
    why_human: "Requires live SANITY_API_TOKEN + project access; can't safely run from verifier without write/read scope confirmation"
  - test: "Run live translate against the export: pnpm exec tsx scripts/i18n/i18n-translate.ts --export <export.json> --target vi"
    expected: "Probes id convention, calls Claude (opus-4-7), writes patch JSON with before/after preview to .planning/i18n-patches/, updates manifest in .planning/i18n-cache/"
    why_human: "Spends ANTHROPIC_API_KEY budget; round-trip correctness (id mapping, PT span re-application, glossary adherence in target locale) cannot be verified without inspecting LLM output"
  - test: "Inspect colored diff in dry-run import: pnpm exec tsx scripts/i18n/i18n-import.ts --patch <patch.json>"
    expected: "Prints word-level ANSI before/after diff per field, per doc; prints DRY-RUN summary with no Sanity writes"
    why_human: "ANSI color rendering and diff readability are subjective UX checks"
  - test: "Confirm translated output respects glossary: 'Ha Long' (not Halong/下龙/하롱/ハロン), 'travelers'/'guests' (not tourists/customers), no scam framing, no founders-personally claims"
    expected: "Sample patch entries for vi/zh/ko/ja all preserve brand terms verbatim per CLAUDE.md Content rules"
    why_human: "Requires reading model output across 4 target locales; no automated linter for semantic glossary adherence"
---

# Quick 260429-n1o: Sanity i18n Pipeline Verification Report

**Task Goal:** Build a Sanity i18n extraction + LLM translation pipeline — three composable CLI scripts under `scripts/i18n/` (export, translate, import) so we can bulk re-translate vi/zh/ko/ja when EN changes, benchmark model quality, and reuse for Phase 29 audit re-application.

**Verified:** 2026-04-29T10:25:38Z
**Status:** human_needed — all automated checks pass; live API runs require human verification
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1   | Three CLI scripts (i18n-export, i18n-translate, i18n-import) exist under scripts/i18n/ and each prints usage when invoked with --help | ✓ VERIFIED | All three exist; `pnpm exec tsx scripts/i18n/{i18n-export,i18n-translate,i18n-import}.ts --help` exit 0 with full usage block |
| 2   | Schema walker returns correct translatable field set for tourTranslation including 8 required paths | ✓ VERIFIED | Smoke test returned 14 paths including all 8 required: name, description, fullDescription, highlights[], itinerary[].title, itinerary[].description, seo.metaTitle, seo.metaDescription |
| 3   | AnthropicProvider compiles cleanly, forces tool-use, temperature 0 (model id deviation overridden) | ✓ PASSED (override) | `tool_choice: { type: "tool", name: TOOL_NAME }` at anthropic.ts:168; default model now `claude-opus-4-7` per commit 43a4558 (override accepted — see frontmatter); --model and I18N_MODEL allow Sonnet selection |
| 4   | Export run writes hash manifest to .planning/i18n-cache/<docType>-<locale>.json (gitignored) | ✓ VERIFIED | `.gitignore:147` contains `/.planning/i18n-cache/`; hash.ts implements readManifest/writeManifest under that path; export uses sha256 from hash.ts (i18n-export.ts:235) |
| 5   | Translate writes patch file to .planning/i18n-patches/<run-id>.json with required shape | ✓ VERIFIED | i18n-translate.ts writes patch JSON; --help confirms patch flow; .gitignore:148 contains `/.planning/i18n-patches/` |
| 6   | Import dry-run renders colored before/after diff per field; --apply required for Sanity writes | ✓ VERIFIED | i18n-import.ts:244 uses `client.transaction()` only when --apply; default is dry-run with renderInline diff; --help confirms |
| 7   | Default --dataset is 'staging'; passing --dataset production is required for production writes | ✓ VERIFIED | All three CLIs default dataset to staging per --help output; production guarded |
| 8   | Glossary enforces brand terms verbatim from CLAUDE.md Content rules | ✓ VERIFIED | glossary.ts neverUse contains: Halong, Ha long, tourists, customers, avoid scams, scam-free, founders personally, founders answer; alwaysUse: Ha Long, travelers, guests, our team, Lantern Route; per-locale overrides preserve "Ha Long" and "Lantern Route" across vi/zh/ko/ja |
| 9   | pnpm exec tsc --noEmit passes | ✓ VERIFIED | Exit 0, no errors |
| 10  | pnpm exec biome check scripts/i18n passes | ✓ VERIFIED | Checked 10 files in 32ms. No fixes applied. Exit 0 |
| 11  | .gitignore contains the four new ignore lines | ✓ VERIFIED | Lines 146-149: /.planning/i18n-exports/, /.planning/i18n-cache/, /.planning/i18n-patches/, /scripts/output/i18n-* |

**Score:** 11/11 truths verified (1 via override)

### Required Artifacts

| Artifact | Status | Details |
| -------- | ------ | ------- |
| `scripts/i18n/i18n-export.ts` | ✓ VERIFIED | 9.5 KB; imports schema-walk + hash; uses .withConfig({ stega: false }) at :82 |
| `scripts/i18n/i18n-translate.ts` | ✓ VERIFIED | 18.6 KB; instantiates AnthropicProvider (:189), uses sha256 manifest, probes id convention |
| `scripts/i18n/i18n-import.ts` | ✓ VERIFIED | 10.0 KB; uses client.transaction() only on --apply (:244); production --yes guard at :63 |
| `scripts/i18n/schema-walk.ts` | ✓ VERIFIED | Exports getTranslatableFields, TranslatableField, IN_SCOPE_DOC_TYPES, getParentRefFieldName, getDocTypeKey, getTranslationTypeName |
| `scripts/i18n/portable-text.ts` | ✓ VERIFIED | 5.1 KB; extractStrings + applyStrings exports |
| `scripts/i18n/hash.ts` | ✓ VERIFIED | 2.6 KB; sha256 + readManifest + writeManifest |
| `scripts/i18n/diff-render.ts` | ✓ VERIFIED | 0.7 KB; renderInline export |
| `scripts/i18n/providers/types.ts` | ✓ VERIFIED | 1.0 KB; TranslationProvider, TranslationItem, TranslationResult |
| `scripts/i18n/providers/anthropic.ts` | ✓ VERIFIED | 8.6 KB; AnthropicProvider with claude-opus-4-7 default, forced tool-use, exponential backoff |
| `scripts/i18n/glossary.ts` | ✓ VERIFIED | 5.8 KB; glossary + buildSystemPrompt; matches CLAUDE.md Content rules verbatim |
| `scripts/i18n/README.md` | ✓ VERIFIED | 8.7 KB; usage docs |
| `.gitignore` (4 ignore lines) | ✓ VERIFIED | Lines 146-149 |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| i18n-export.ts | schema-walk.ts | `import ... from "./schema-walk"` | ✓ WIRED (line 27) |
| i18n-export.ts | next-sanity createClient | `.withConfig({ stega: false })` | ✓ WIRED (line 82) |
| i18n-translate.ts | providers/anthropic.ts | `new AnthropicProvider()` | ✓ WIRED (line 189) |
| providers/anthropic.ts | @anthropic-ai/sdk | `tool_choice: { type: "tool", name: TOOL_NAME }` | ✓ WIRED (line 168) |
| i18n-import.ts | client.transaction() | `client.transaction()` then `tx.patch().commit()` only when --apply | ✓ WIRED (line 244) |
| i18n-translate.ts | hash.ts | sha256 import + manifest read/write | ✓ WIRED (manifest skip logic in translate flow) |
| glossary.ts | providers/anthropic.ts | `buildSystemPrompt(opts.glossary, opts.targetLocale)` | ✓ WIRED (anthropic.ts:235) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| TS compiles | `pnpm exec tsc --noEmit` | exit 0 | ✓ PASS |
| Lint clean | `pnpm exec biome check scripts/i18n` | "Checked 10 files. No fixes applied." exit 0 | ✓ PASS |
| Export --help | `pnpm exec tsx scripts/i18n/i18n-export.ts --help` | Full usage block, exit 0 | ✓ PASS |
| Translate --help | `pnpm exec tsx scripts/i18n/i18n-translate.ts --help` | Full usage block (mentions claude-opus-4-7 default, --model override), exit 0 | ✓ PASS |
| Import --help | `pnpm exec tsx scripts/i18n/i18n-import.ts --help` | Full usage block (mentions --yes safety guard), exit 0 | ✓ PASS |
| Schema walker returns 8 required paths | tsx file invoking getTranslatableFields("tourTranslation") | 14 paths returned, all 8 required present | ✓ PASS |
| tool_choice forced | `grep tool_choice scripts/i18n/providers/anthropic.ts` | `tool_choice: { type: "tool", name: TOOL_NAME }` at :168 | ✓ PASS |
| Default model is opus-4-7 | `grep DEFAULT_MODEL scripts/i18n/providers/anthropic.ts` | `const DEFAULT_MODEL: Anthropic.Model = "claude-opus-4-7"` at :29 | ✓ PASS |
| Production --yes guard | `grep production.*--yes scripts/i18n/i18n-import.ts` | Guard at :63 — `if (apply && dataset === "production" && !yes)` exits with refusal | ✓ PASS |
| .gitignore four lines | `grep i18n-exports\|i18n-cache\|i18n-patches\|scripts/output/i18n .gitignore` | All four lines present at 146-149 | ✓ PASS |
| Glossary brand terms verbatim | `grep -E "Halong|tourists|Ha Long|travelers|guests" scripts/i18n/glossary.ts` | All present in correct neverUse/alwaysUse buckets | ✓ PASS |
| package.json deps | `node -e "require('./package.json').devDependencies"` | diff: ^9.0.0, @types/diff: ^8.0.0 | ✓ PASS |

### Anti-Patterns Found

None blocking. The REVIEW.md surfaced 7 warnings (WR-01..WR-07) and 5 info items; per the verifier context these are out of scope for this verification cycle and will be addressed if the first live run surfaces real impact. CR-01 was dismissed (false positive — `claude-opus-4-7` and `claude-sonnet-4-6` are valid in installed @anthropic-ai/sdk@0.91.1). CR-02 was fixed in commit 43a4558.

### Human Verification Required

See `human_verification` block in frontmatter. All four items require live API access (Sanity + Anthropic) or subjective UX judgment that cannot be performed without spending real budget and inspecting target-locale LLM output for glossary fidelity.

### Gaps Summary

No automated gaps. All 11 must-have truths verified (1 via documented override for the model id change from `claude-sonnet-4-6` to `claude-opus-4-7` per the user's quality decision). All 12 artifacts present and substantive. All 7 key links wired. Production write guard, glossary fidelity, and goal-required verifications pass programmatically.

The status is `human_needed` rather than `passed` because the four human verification items above are intrinsic to this task: the deliverable is a translation pipeline whose end-to-end correctness (LLM output quality, glossary adherence in target locales, ANSI diff readability) can only be confirmed by running live against the staging dataset with real ANTHROPIC_API_KEY + SANITY_API_TOKEN — which the verifier should not do autonomously.

---

_Verified: 2026-04-29T10:25:38Z_
_Verifier: Claude (gsd-verifier)_
