---
name: 260429-n1o-CONTEXT
type: gsd-quick-context
quick_id: 260429-n1o
date: 2026-04-29
status: ready-for-research
---

# Quick Task 260429-n1o: Sanity i18n extraction + LLM translation pipeline — Context

**Gathered:** 2026-04-29
**Status:** Ready for research

<domain>
## Task Boundary

Build three composable Node/TypeScript scripts under `scripts/i18n/` that:

1. **`i18n-export.ts`** — GROQ dump translatable fields from Sanity into a structured JSON file (the "tar" the user described). Source-of-truth locale = `en`.
2. **`i18n-translate.ts`** — Run the JSON through an LLM provider with the GetGo brand glossary baked into the system prompt (e.g. "Ha Long" not "Halong", "travelers" not "tourists", no scam-anxiety framing, no founders-personally-answer claims).
3. **`i18n-import.ts`** — Generate a JSON patch against the corresponding `*Translation` documents in Sanity. Two-step: write the patch, review it, apply with explicit `--apply`.

**Locales:** source `en`; targets `vi`, `zh`, `ko`, `ja`.
**Schemas in scope:** `tour-translation`, `cruise-translation`, `blog-post-translation`, `guide-translation`, `faq-entry-translation`, `team-member-translation`, `testimonial-translation`.

**Out of scope (this quick task):**
- Sanity AI Assist plugin (separate decision after we have benchmark data)
- Wiring scripts into a Studio action / GitHub workflow
- Multi-provider model support (Claude only for v1, pluggable interface only)
- Translating site UI strings in `messages/{locale}.json` (separate concern, already managed)

</domain>

<decisions>
## Implementation Decisions

### Field discovery — Auto-detect from schema
- The export script parses `src/sanity/schemas/*-translation.ts` (or, if AST parsing proves brittle, imports the schema modules directly via `tsx`) and walks `defineField` calls to collect translatable fields.
- Translatable types: `string`, `text`, `blockContent`, and `array of string`. Reference fields, the `tour`/`cruise`/etc parent reference, and `language` field are excluded.
- Why: zero maintenance burden when schemas evolve. Aligns with how the existing `scripts/audit-content-*` family already understands schema shape.

### Stale detection — Content hash per field
- For each translated field, store `{ enHash: sha256(en_value), translatedAt }` in a sidecar JSON manifest under `.planning/i18n-cache/<docType>-<locale>.json` (gitignored).
- Re-translate only if current EN hash differs from the manifest hash.
- Why: survives unrelated `_updatedAt` churn (e.g., region tag edits) and avoids burning API credits on no-op runs. Matches the `project_api_credits` memory rule.

### Import safety — Patch file → review → apply
- `i18n-translate.ts` writes a JSON patch file under `.planning/i18n-patches/<run-id>.json` with this shape per entry:
  ```json
  { "_id": "<translationDocId>", "patch": { "set": { "name": "...", "description": "..." } }, "preview": { "before": "...", "after": "..." } }
  ```
- `i18n-import.ts --patch <file>` shows a colored diff (per-doc, per-field) and waits for `--apply` before calling Sanity's mutate API.
- Why: `vi/zh/ko/ja` may already have human-edited strings we should not silently overwrite. Two-step review is the cheapest insurance against a bad batch.

### Model scope — Claude only, pluggable interface
- Implement `TranslationProvider` interface with one method: `translateBatch(items: TranslationItem[], opts: { sourceLocale, targetLocale, glossary }): Promise<TranslationResult[]>`.
- Ship `AnthropicProvider` using `claude-sonnet-4-6` (cheapest model that does travel copy well; Opus only if benchmarks later show Sonnet falls short).
- Adding `OpenAIProvider` / `GoogleProvider` later is a new file + a flag, no refactor.
- Why: ship value first, defer benchmarking infra until we have real translated output to compare. Matches the "cheapest model that works" preference.

### Claude's Discretion
- **Glossary format:** structured TS module at `scripts/i18n/glossary.ts` exporting `{ neverUse, alwaysUse, perLocaleOverrides }` so it's importable by both translate + future review scripts. Glossary content sourced verbatim from CLAUDE.md "Content rules" section.
- **Block content (Portable Text) handling:** translate text spans only, preserve marks and `_key`/`_type`. Use `@portabletext/toolkit` or hand-rolled walker — researcher to recommend.
- **Concurrency:** batch ≤10 items per LLM call, ≤4 concurrent calls (Anthropic rate-limit-friendly), retry with exponential backoff.
- **Output schema:** strict JSON via Anthropic tool-use `input_schema` so the model can't return prose around the JSON.
- **CLI ergonomics:** `--type tour --locale vi --slugs slug-a,slug-b --since 2026-04-01` filters; `--all` for full sweep; `--dry-run` is default for export+translate (writes file but no API write); `--apply` required for import.

</decisions>

<specifics>
## Specific Ideas

- The user explicitly wants this reusable for **Phase 29 audit re-application** to non-EN locales. The glossary + brand-rule prompt should be strong enough that a sweep run produces output already conforming to the audit's terminology fixes.
- The user named one secondary goal: **benchmark model quality on travel copy.** The pluggable interface keeps that path open without paying for it now.
- This is a **local-script** initiative — runs on developer machine, uses `SANITY_API_WRITE_TOKEN` from `.env.local`. No CI integration in v1.
- Output the export JSON in a stable, deterministic order (sort keys, sort docs by `_id`) so diffs across runs are meaningful.

</specifics>

<canonical_refs>
## Canonical References

- `CLAUDE.md` — "Content rules" section (Ha Long, travelers, no scam framing, no founders-answer claims) is the canonical glossary source.
- `docs/DESIGN.md` — Brand voice ("Friendly, Authentic, Expert") informs translation tone.
- `src/sanity/schemas/*-translation.ts` — Schema source of truth for field discovery.
- `src/sanity/lib/fetch.ts` — Existing Sanity client conventions; export script should reuse `client` setup, not roll its own.
- Memory: `project_api_credits.md`, `project_sanity_dataset.md` (staging dataset = production right now), `project_content_audit_complete.md` (Phase 29 baseline).

</canonical_refs>
