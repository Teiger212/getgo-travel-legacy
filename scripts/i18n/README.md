# Sanity i18n Pipeline

Three composable Node CLI scripts that auto-detect translatable fields from
Sanity translation schemas, translate them via Claude with brand-aware
prompting, and apply reviewable patches back to Sanity. Built for the
Phase 29 audit re-application use case (re-translate vi/zh/ko/ja against
audit-grade EN content) but generic enough for any future translation sweep.

**Status:** v1 — Claude-only provider, local script (no CI/Studio integration).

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
| `ANTHROPIC_API_KEY`              | translate (auto-read by SDK)         |

For production-dataset writes use dotenvx instead of dotenv:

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

| Flag                  | Default    | Notes                                                         |
| --------------------- | ---------- | ------------------------------------------------------------- |
| `--export <path>`     | (required) | Path to the JSON written by `i18n-export.ts`                  |
| `--target <locale>`   | (required) | One of: `vi`, `zh`, `ko`, `ja`                                |
| `--dataset <id>`      | `staging`  | Used to read existing translations (preview.before)           |
| `--max-cost <usd>`    | —          | Pre-flight token count; abort if running total would exceed   |
| `--skip-alt`          | false      | Skip alt text on inline blockContent images (cost-conscious)  |
| `--help`              | —          | Print usage and exit                                          |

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
├── glossary.ts              # neverUse / alwaysUse / perLocaleOverrides + buildSystemPrompt
├── schema-walk.ts           # getTranslatableFields(typeName) — auto-detect from defineType
├── portable-text.ts         # extractStrings + applyStrings span walker
├── hash.ts                  # sha256 + manifest read/write
├── diff-render.ts           # word-level ANSI diff (uses `diff` package)
├── providers/
│   ├── types.ts             # TranslationProvider interface
│   └── anthropic.ts         # claude-haiku-4-5 default for IC translation (override via I18N_MODEL or --model), forced tool-use, retry/backoff
├── i18n-export.ts           # CLI #1
├── i18n-translate.ts        # CLI #2
└── i18n-import.ts           # CLI #3
```
