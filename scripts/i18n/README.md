# Sanity i18n Pipeline

Three composable Node CLI scripts that auto-detect translatable fields from
Sanity translation schemas, translate them via Claude with brand-aware
prompting, and apply reviewable patches back to Sanity. Built for the
Phase 29 audit re-application use case (re-translate vi/zh/ko/ja against
audit-grade EN content) but generic enough for any future translation sweep.

**Status:** v1.1 — three providers (Anthropic, Google, OpenAI) + automated benchmark harness. Local script only (no CI/Studio integration).

## Pipeline

```
EN content in Sanity
        │
        │  pnpm exec tsx scripts/i18n/i18n-export.ts --type tour --locale en
        ▼
.planning/i18n-exports/<run-id>.json     (one file per type+locale dump)
        │
        │  pnpm exec tsx scripts/i18n/i18n-translate.ts --export <path> --target vi
        ▼
.planning/i18n-patches/<run-id>.json     (per-doc patch with before/after preview)
.planning/i18n-cache/<docType>-<locale>.json   (sha256 manifest, gitignored)
        │
        │  pnpm exec tsx scripts/i18n/i18n-import.ts --patch <path>           # dry-run, renders colored diff
        │  pnpm exec tsx scripts/i18n/i18n-import.ts --patch <path> --apply   # commit transactions
        ▼
Translated content in Sanity
```

## Required env vars

Read from `.env.local` via `dotenv` (matches `scripts/audit-content-quality.ts`):

| Var                              | Used by                              |
| -------------------------------- | ------------------------------------ |
| `NEXT_PUBLIC_SANITY_PROJECT_ID`  | export, translate, import            |
| `SANITY_API_TOKEN`               | export (read), import (write)        |
| `ANTHROPIC_API_KEY`              | translate (anthropic provider) + benchmark judge |
| `GOOGLE_GENAI_API_KEY` (or `GOOGLE_API_KEY`) | translate / benchmark (google provider) — `GOOGLE_API_KEY` is the project-wide name; both are accepted |
| `OPENAI_API_KEY`                 | translate / benchmark (openai provider) |
| `I18N_MODEL`                     | optional Anthropic model override    |
| `I18N_GOOGLE_MODEL`              | optional Gemini override (default `gemini-2.5-flash`) |
| `I18N_OPENAI_MODEL`              | optional GPT override (default `gpt-4o-mini`) |
| `I18N_JUDGE_MODEL`               | optional judge override (default `claude-opus-4-7`) |

### Running with dotenvx (recommended)

`ANTHROPIC_API_KEY` lives only in `.env.production` (encrypted via dotenvx). To run the benchmark or translate against any dataset, invoke through `dotenvx run` so all three provider keys + the Sanity token are available in one shot:

```bash
pnpm exec dotenvx run -f .env.production -- \
  pnpm exec tsx scripts/i18n/benchmark.ts --export <path> --target vi

pnpm exec dotenvx run -f .env.production -- \
  pnpm exec tsx scripts/i18n/i18n-translate.ts --export <path> --target vi --provider google
```

Plain `pnpm exec tsx scripts/i18n/...` only loads `.env.local` and won't see `ANTHROPIC_API_KEY` unless you've copied it into that file. The Anthropic provider AND the benchmark judge both need it — so dotenvx is the path of least friction.

For production-dataset writes (Sanity), the same dotenvx pattern doubles as the production-credentials path:

```bash
pnpm exec dotenvx run -f .env.production -- \
  pnpm exec tsx scripts/i18n/i18n-export.ts --all --dataset production
```

## CLI reference

### `i18n-export.ts`

Dump translatable EN fields for a docType to a deterministic JSON file. Read-only;
never touches the Sanity write API.

| Flag             | Default     | Notes                                                            |
| ---------------- | ----------- | ---------------------------------------------------------------- |
| `--type <key>`   | (required)  | One of: `tour`, `cruise`, `blogPost`, `guide`, `faqEntry`, `teamMember`, `testimonial` |
| `--locale <id>`  | `en`        | Source locale to dump                                            |
| `--slugs <csv>`  | —           | Filter to specific parent slugs                                  |
| `--since <ISO>`  | —           | Only docs with `_updatedAt > <date>`                             |
| `--all`          | false       | Skip slug filter (full sweep)                                    |
| `--limit <n>`    | —           | Cap doc count                                                    |
| `--dataset <id>` | `staging`   | `staging` (default) or `production`                              |
| `--help`         | —           | Print usage and exit                                             |

### `i18n-translate.ts`

Read an export, translate via the configured provider, write a patch JSON. Never
touches Sanity write API. Reads existing target-locale docs to populate before/after preview.

| Flag                  | Default     | Notes                                                                       |
| --------------------- | ----------- | --------------------------------------------------------------------------- |
| `--export <path>`     | (required)  | Path to the JSON written by `i18n-export.ts`                                |
| `--target <locale>`   | (required)  | One of: `vi`, `zh`, `ko`, `ja`                                              |
| `--provider <name>`   | `google`    | `google` (default, gemini-2.5-flash) \| `anthropic` \| `openai`. Picks the LLM that performs IC translation. Default chosen after live benchmark on 2026-04-29 — Google won vi/zh/ja on quality, ko was inconclusive (needs native review). |
| `--dataset <id>`      | `staging`   | Used to read existing translations (preview.before)                         |
| `--max-cost <usd>`    | —           | Pre-flight token count; abort if running total would exceed                 |
| `--skip-alt`          | false       | Skip alt text on inline blockContent images (cost-conscious)                |
| `--model <id>`        | —           | Anthropic-only override; for Google/OpenAI use the env vars above           |
| `--help`              | —           | Print usage and exit                                                        |

### `i18n-import.ts`

Render a colored before/after diff per field. With `--apply`, commit the patch
to Sanity in a per-doc transaction (atomic per doc).

| Flag                   | Default    | Notes                                                          |
| ---------------------- | ---------- | -------------------------------------------------------------- |
| `--patch <path>`       | (required) | Path to patch JSON written by `i18n-translate.ts`              |
| `--dataset <id>`       | `staging`  | Default `staging`; pass `production` explicitly to write there |
| `--apply`              | false      | Commit transactions; default is dry-run with diff render       |
| `--create-missing`     | false      | Allow creating new translation docs (default skips + reports)  |
| `--doc <id>`           | —          | Filter to a single doc id                                      |
| `--help`               | —          | Print usage and exit                                           |

## Full example

```bash
# 1. Export all English tours from staging
pnpm exec tsx scripts/i18n/i18n-export.ts --type tour --locale en --all
#   → .planning/i18n-exports/2026-04-29T12-00-00-tour-en.json

# 2. Translate to Vietnamese (writes patch JSON; no Sanity writes)
pnpm exec tsx scripts/i18n/i18n-translate.ts \
  --export .planning/i18n-exports/2026-04-29T12-00-00-tour-en.json \
  --target vi
#   → .planning/i18n-patches/2026-04-29T12-00-00-tour-vi.json
#   → .planning/i18n-cache/tour-vi.json (manifest updated)

# 3. Review (dry-run renders colored diff in stdout)
pnpm exec tsx scripts/i18n/i18n-import.ts \
  --patch .planning/i18n-patches/2026-04-29T12-00-00-tour-vi.json

# 4. Apply (writes transactions atomically per doc)
pnpm exec tsx scripts/i18n/i18n-import.ts \
  --patch .planning/i18n-patches/2026-04-29T12-00-00-tour-vi.json \
  --apply

# Production sweep example (use dotenvx + explicit --dataset production)
pnpm exec dotenvx run -f .env.production -- \
  pnpm exec tsx scripts/i18n/i18n-export.ts --type cruise --all --dataset production
```

## Safety

- **Default dataset is `staging`.** Production writes require an explicit
  `--dataset production` on every script.
- **Default mode is dry-run.** `i18n-import.ts` only writes to Sanity with `--apply`.
- **Hash manifest** (`.planning/i18n-cache/<docType>-<locale>.json`) skips
  already-translated fields — re-runs are free as long as EN didn't change.
- **Overrides file** (optional): drop a JSON at
  `.planning/i18n-overrides/<docType>-<locale>.json` with shape
  `{ "<docId>": ["fieldPath1", "fieldPath2"] }` to skip specific fields
  on import (protects human-edited target-locale strings).
- **"Would overwrite" warnings:** when the manifest has no prior hash for a
  field but the existing target value is non-empty, the translate script
  flags it (does NOT auto-skip — surfaces it in the report so you can decide).
- **Per-doc transaction:** one bad doc never poisons the rest of the batch.

## Multi-provider + benchmark

Three providers ship in the box. The IC translation uses cheap models per
the architecture rule (Opus for orchestrate / research / plan, Haiku tier
for IC translation):

| Provider    | Default IC model    | Override env         | Notes                                        |
| ----------- | ------------------- | -------------------- | -------------------------------------------- |
| `anthropic` | `claude-haiku-4-5`  | `I18N_MODEL`         | Forced tool-use, retry+halve on malformed batches |
| `google`    | `gemini-2.5-flash`  | `I18N_GOOGLE_MODEL`  | Native structured output via `responseSchema` |
| `openai`    | `gpt-4o-mini`       | `I18N_OPENAI_MODEL`  | Structured Outputs strict mode (`json_schema`) |

All three share the same `buildSystemPrompt()` from `glossary.ts` — adding
a forbidden term once propagates to every provider's prompt AND the
post-translation rules check.

### Running the benchmark

```bash
# All providers, all four target locales
for locale in vi zh ko ja; do
  pnpm exec tsx scripts/i18n/benchmark.ts \
    --export .planning/i18n-exports/<run-id>.json \
    --target $locale
done

# Subset
pnpm exec tsx scripts/i18n/benchmark.ts \
  --export <path> --target vi --providers anthropic,google

# Free rules-only scoring (no Opus judge call)
pnpm exec tsx scripts/i18n/benchmark.ts \
  --export <path> --target zh --skip-judge

# Smoke-test factory dispatch (no API calls, no keys required)
pnpm exec tsx scripts/i18n/benchmark.ts --dry-run
```

Reports land at `.planning/i18n-benchmarks/<run-id>.md` (gitignored).

### Score interpretation

Composite score 0–100 per (provider × locale):

- **Rules engine (0–70, free, deterministic)**
  - Glossary compliance (0–40): forbidden-term zero-tolerance penalty (-5 each), required proper-noun preservation rate.
  - Schema compliance (0–15): every input id present once, every input field present.
  - Length-ratio sanity (0–10): target chars within 0.5×–2.5× of source.
  - Empty-output detection (0–5): non-blank source must yield non-blank target.
- **LLM judge (0–30, Opus 4.7, ~$0.10–0.30 per benchmark run)**
  - Fluency, register, glossary adherence, naturalness — each 1–5.
  - Aggregated to 0–30 (avg of 4 axes ÷ 5 × 30).

Pricing constants live at the top of `benchmark.ts` (`PROVIDER_PRICING`) —
update once when rates shift. Cost reports per provider in the summary table.

The user does **not** read vi/zh/ko/ja; the **summary table + ranked
recommendation** is the action surface. **Sample outputs** (first 2 items
raw) are included so a native speaker can spot-check the winner before
committing to a translation sweep.

## Known limitations (v1)

- **Marks-split spans (Pitfall #5):** Portable Text spans split by inline
  marks are translated independently. For en→ja/ko this can cause minor
  word-order shifts inside a bolded sub-phrase. To remediate later, merge
  adjacent spans with identical/empty marks before translation, then split
  back proportionally.
- **`--skip-alt`** opt-out for inline image alt text on long blogContent posts
  (~10% token saving on cost-conscious sweeps).
- **`siteSettings` is out of scope.** Hero/site UI strings live in
  `messages/{locale}.json` (already managed by next-intl) and overlap with
  `siteSettings` schema fields. Not part of this pipeline.

## File layout

```
scripts/i18n/
├── README.md                # this file
├── glossary.ts              # neverUse / alwaysUse / perLocaleOverrides + buildSystemPrompt + glossaryRules (rules-engine source)
├── schema-walk.ts           # getTranslatableFields(typeName) — auto-detect from defineType
├── portable-text.ts         # extractStrings + applyStrings span walker
├── hash.ts                  # sha256 + manifest read/write
├── diff-render.ts           # word-level ANSI diff (uses `diff` package)
├── providers/
│   ├── types.ts             # TranslationProvider interface + ProviderName + metric fields
│   ├── anthropic.ts         # claude-haiku-4-5 IC default, forced tool-use, retry/backoff
│   ├── google.ts            # gemini-2.5-flash IC default, responseSchema structured JSON
│   └── openai.ts            # gpt-4o-mini IC default, json_schema strict mode
├── scoring/
│   ├── rules.ts             # 0-70 deterministic rules score (glossary + schema + length + empty)
│   └── judge.ts             # 0-30 LLM judge (Opus 4.7), forced tool-use, 4 axes
├── i18n-export.ts           # CLI #1
├── i18n-translate.ts        # CLI #2 (now with --provider flag)
├── i18n-import.ts           # CLI #3
└── benchmark.ts             # CLI #4 — multi-provider eval + ranked markdown report
```
