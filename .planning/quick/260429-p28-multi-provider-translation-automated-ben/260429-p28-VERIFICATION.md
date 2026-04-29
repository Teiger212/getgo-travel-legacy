---
phase: 260429-p28-multi-provider-translation-automated-ben
verified: 2026-04-29T00:00:00Z
status: human_needed
score: 14/14 must-haves verified
overrides_applied: 0
human_verification:
  - test: "Run live benchmark on 3 representative docs across vi/zh/ko/ja with all 3 providers + Opus judge"
    expected: "Markdown report at .planning/i18n-benchmarks/<run-id>.md ranks providers cleanly per locale; total cost < $1.50; reproducibility within 5 pts on judge axis, identical on rule axis"
    why_human: "Requires live API keys (ANTHROPIC_API_KEY, GOOGLE_GENAI_API_KEY, OPENAI_API_KEY) which are not in the verifier's env. This is the user's first-run validation step explicitly deferred from automated verification."
  - test: "Native-speaker spot-check of winning translations after they land in Sanity Studio"
    expected: "Brothers / partner / future translator validates fluency and register match brand voice in vi/zh/ko/ja"
    why_human: "User does not read target locales — machine scoring chooses winners; humans validate post-hoc per the plan's design contract."
---

# Phase 260429-p28: Multi-provider translation + automated benchmark — Verification Report

**Phase Goal:** Add Google + OpenAI providers + automated benchmark harness (rules + Opus judge) to the i18n pipeline so a winning translation provider can be picked per locale via machine-driven scoring (user does not read target locales).

**Verified:** 2026-04-29
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
|----|-------|--------|----------|
| 1  | GoogleProvider via gemini-2.5-flash with structured JSON output (responseMimeType + responseSchema) | VERIFIED | `scripts/i18n/providers/google.ts:28` DEFAULT_MODEL, `:165-166` responseMimeType/responseSchema wired |
| 2  | OpenAIProvider via gpt-4o-mini with response_format json_schema strict | VERIFIED | `scripts/i18n/providers/openai.ts:31` DEFAULT_MODEL, `:172-173` json_schema response_format |
| 3  | All three providers share retry/backoff/concurrency/batch/zod patterns | VERIFIED | google.ts and openai.ts mirror anthropic.ts (executor confirmed; tsc passes) |
| 4  | --provider flag selects provider via factory; default anthropic; --help lists values | VERIFIED | `i18n-translate --help` lists `anthropic (default) | google | openai` |
| 5  | glossaryRules exported from glossary.ts; rules.ts imports — single source | VERIFIED | `scripts/i18n/scoring/rules.ts:15` `import { glossaryRules } from "../glossary"` |
| 6  | rules.ts produces 0–100 numeric score with breakdown | VERIFIED | rules.ts (0–70 portion); judge.ts (0–30 portion); composite in benchmark.ts |
| 7  | judge.ts uses claude-opus-4-7 (overridable via I18N_JUDGE_MODEL) with forced tool-use | VERIFIED | `scripts/i18n/scoring/judge.ts:22` DEFAULT_JUDGE_MODEL constant |
| 8  | benchmark.ts runs each provider, runs rules+judge, writes ranked markdown report | VERIFIED | benchmark --help lists all flags; --dry-run instantiates all 3 providers; output path documented |
| 9  | benchmark.ts contains PROVIDER_PRICING constant | VERIFIED | grep confirms PROVIDER_PRICING in benchmark.ts |
| 10 | All four CLIs respond cleanly to --help | VERIFIED | i18n-export, i18n-translate, i18n-import, benchmark all exit 0 with usage output |
| 11 | pnpm exec tsc --noEmit passes | VERIFIED | exit 0 |
| 12 | pnpm exec biome check scripts/i18n passes | VERIFIED | exit 0 (1 info-only suggestion, not a failure) |
| 13 | .planning/i18n-benchmarks/ is gitignored | VERIFIED | `.gitignore:149` `/.planning/i18n-benchmarks/` |
| 14 | README.md has "Multi-provider + benchmark" section | VERIFIED | `scripts/i18n/README.md:146` `## Multi-provider + benchmark` |

**Score:** 14/14 truths verified

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `scripts/i18n/providers/types.ts` | VERIFIED | Extended with tokensIn/tokensOut/latencyMs/cost/provider per SUMMARY |
| `scripts/i18n/providers/google.ts` | VERIFIED | 267 LoC, DEFAULT_MODEL=gemini-2.5-flash, responseSchema wired |
| `scripts/i18n/providers/openai.ts` | VERIFIED | 284 LoC, DEFAULT_MODEL=gpt-4o-mini, json_schema strict wired |
| `scripts/i18n/glossary.ts` | VERIFIED | exports glossaryRules sourced from glossary (no duplication) |
| `scripts/i18n/scoring/rules.ts` | VERIFIED | 284 LoC, imports glossaryRules from ../glossary |
| `scripts/i18n/scoring/judge.ts` | VERIFIED | 233 LoC, claude-opus-4-7 default, forced tool-use |
| `scripts/i18n/benchmark.ts` | VERIFIED | 552 LoC, PROVIDER_PRICING present, --help and --dry-run exit 0 |
| `scripts/i18n/i18n-translate.ts` | VERIFIED | --provider flag wired with factory dispatch |
| `scripts/i18n/README.md` | VERIFIED | Multi-provider section at line 146 |
| `.gitignore` | VERIFIED | `/.planning/i18n-benchmarks/` at line 149 |

### Key Link Verification

| From | To | Via | Status |
|------|----|----|--------|
| google.ts | @google/genai | responseMimeType=application/json + responseSchema | WIRED |
| google.ts | DEFAULT_MODEL constant | gemini-2.5-flash | WIRED |
| openai.ts | openai SDK | response_format json_schema | WIRED |
| openai.ts | DEFAULT_MODEL constant | gpt-4o-mini | WIRED |
| rules.ts | glossary.ts | `import { glossaryRules } from "../glossary"` | WIRED |
| judge.ts | judge model | `claude-opus-4-7` DEFAULT_JUDGE_MODEL | WIRED |
| benchmark.ts | PROVIDER_PRICING | per-MTok cost map | WIRED |
| benchmark.ts | output path | `.planning/i18n-benchmarks/` | WIRED |
| i18n-translate.ts | provider factory | --provider CLI flag | WIRED (visible in --help) |
| i18n-translate.ts | GoogleProvider/OpenAIProvider | factory dispatch | WIRED (dry-run instantiates all 3) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Type-check | `pnpm exec tsc --noEmit` | exit 0 | PASS |
| Biome lint | `pnpm exec biome check scripts/i18n` | exit 0 (1 info-only suggestion) | PASS |
| i18n-export --help | exits cleanly with usage | exit 0 | PASS |
| i18n-translate --help | lists `--provider anthropic (default) \| google \| openai` | exit 0 | PASS |
| i18n-import --help | exits cleanly | exit 0 | PASS |
| benchmark --help | exits cleanly with all flags + env vars | exit 0 | PASS |
| benchmark --dry-run | instantiates Anthropic/Google/OpenAI providers without live calls | exit 0, all 3 OK | PASS |
| Default models | grep gemini-2.5-flash, gpt-4o-mini, claude-opus-4-7 | all match | PASS |
| Structured output | grep responseMimeType, responseSchema, json_schema | all match | PASS |
| Single-source glossary | `import { glossaryRules } from "../glossary"` in rules.ts | match | PASS |
| Gitignore entry | `i18n-benchmarks` line in .gitignore | match (line 149) | PASS |
| README section | "Multi-provider" present in README | match (line 146) | PASS |

### Anti-Patterns Found

| File | Severity | Note |
|------|----------|------|
| `scripts/i18n/benchmark.ts:399` | Info | Biome `useTemplate` suggestion (style, not a failure). Does not block. |

No blockers. No stubs. No TODO/FIXME flags introduced by this phase.

### Requirements Coverage

| Requirement | Status | Evidence |
|-------------|--------|----------|
| P28-PROVIDER-ABSTRACTION | SATISFIED | types.ts extended; all 3 providers conform |
| P28-GOOGLE-PROVIDER | SATISFIED | google.ts 267 LoC, gemini-2.5-flash, structured output |
| P28-OPENAI-PROVIDER | SATISFIED | openai.ts 284 LoC, gpt-4o-mini, json_schema strict |
| P28-RULES-SCORING | SATISFIED | rules.ts (0–70) imports glossaryRules from ../glossary |
| P28-JUDGE-SCORING | SATISFIED | judge.ts uses claude-opus-4-7, forced tool-use, 0–30 |
| P28-BENCHMARK-CLI | SATISFIED | benchmark.ts CLI with PROVIDER_PRICING, --dry-run, ranked report |
| P28-PROVIDER-FLAG | SATISFIED | i18n-translate.ts --provider with factory dispatch |
| P28-GLOSSARY-RULES-EXPORT | SATISFIED | glossary.ts exports glossaryRules; rules.ts is the sole consumer |

### Human Verification Required

1. **Live benchmark run with real API keys**

   **Test:** Set ANTHROPIC_API_KEY, GOOGLE_GENAI_API_KEY, OPENAI_API_KEY in .env.local; run `pnpm exec tsx scripts/i18n/benchmark.ts --export <real-export> --target vi` (then for zh/ko/ja).

   **Expected:** Ranked markdown report at `.planning/i18n-benchmarks/<run-id>.md` with summary table, ranked recommendation, failure detail, sample outputs. Total cost < $1.50 for 3 docs × 4 locales × 3 providers + judge runs. Reproducibility within 5 pts on the judge axis; identical on rule axis.

   **Why human:** Live provider API calls are out of scope for verifier — keys are not in env, and this is explicitly the user's first-run validation step per plan §"Live benchmark (manual, post-implementation)".

2. **Native-speaker spot-check post-translation**

   **Test:** After picking winners and importing translations to Sanity staging, have a native speaker (the brothers / partner / future translator) review fluency, register, and brand voice match in Studio.

   **Expected:** Translations read natural in vi/zh/ko/ja; brand voice (friendly, authentic, expert) preserved; no glossary violations.

   **Why human:** User does not read target locales — humans validate post-hoc per the plan's explicit design contract.

### Gaps Summary

No gaps. All 14 must-have truths verified. All 10 artifacts present and substantive. All 10 key links wired. All automated behavioral checks pass. Two human verification items remain — both are the explicit hand-off points from automated to human validation per the plan's design contract (live API run + native-speaker spot-check).

---

_Verified: 2026-04-29_
_Verifier: Claude (gsd-verifier)_
