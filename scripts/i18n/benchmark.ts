/**
 * benchmark — multi-provider translation evaluation harness.
 *
 * Runs every selected provider (anthropic / google / openai) on the same
 * export items, scores each provider's output via the rules engine
 * (free, deterministic) AND the LLM judge (Opus 4.7, ~$0.10–0.30/run),
 * writes a ranked markdown report to .planning/i18n-benchmarks/<run-id>.md.
 *
 * Composite scoring: rules (0–70) + judge (0–30) = 0–100 per (provider × locale).
 *
 * Usage:
 *   pnpm exec tsx scripts/i18n/benchmark.ts --export <path> --target vi
 *   pnpm exec tsx scripts/i18n/benchmark.ts --export <path> --target zh --providers anthropic,google
 *   pnpm exec tsx scripts/i18n/benchmark.ts --export <path> --target ko --skip-judge
 *   pnpm exec tsx scripts/i18n/benchmark.ts --dry-run     # smoke test factory dispatch
 *   pnpm exec tsx scripts/i18n/benchmark.ts --help
 *
 * Pricing constants live at the top of this file — single source of truth,
 * update when providers change rates.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import dotenv from "dotenv"
import { glossary } from "./glossary"
import { extractStrings } from "./portable-text"
import { AnthropicProvider } from "./providers/anthropic"
import { GoogleProvider } from "./providers/google"
import { OpenAIProvider } from "./providers/openai"
import type {
  ProviderName,
  TranslationItem,
  TranslationProvider,
  TranslationResult,
} from "./providers/types"
import type { TranslatableField } from "./schema-walk"
import { type ItemGrade, type JudgeReport, judgeTranslations } from "./scoring/judge"
import { type RuleReport, scoreRules } from "./scoring/rules"

dotenv.config({ path: ".env.local" })

// --- Pricing (USD per Million tokens, input/output) ---
// Single source of truth. Update when provider rates change. Realistic Apr 2026 rates.
const PROVIDER_PRICING: Record<string, { in: number; out: number }> = {
  // Anthropic — IC tier (haiku 4-5) and judge tier (opus 4-7)
  "claude-haiku-4-5": { in: 1.0, out: 5.0 },
  "claude-opus-4-7": { in: 15.0, out: 75.0 },
  // Google — Gemini 2.5 Flash (default IC)
  "gemini-2.5-flash": { in: 0.3, out: 2.5 },
  // OpenAI — gpt-4o-mini (default IC)
  "gpt-4o-mini": { in: 0.15, out: 0.6 },
}

function priceFor(modelId: string): { in: number; out: number } {
  // Best-effort lookup; warn but don't fail when unknown.
  if (PROVIDER_PRICING[modelId]) return PROVIDER_PRICING[modelId]
  console.warn(`[benchmark] no pricing data for "${modelId}" — cost will report as 0`)
  return { in: 0, out: 0 }
}

function modelFor(name: ProviderName): string {
  switch (name) {
    case "anthropic":
      return process.env.I18N_MODEL || "claude-haiku-4-5"
    case "google":
      return process.env.I18N_GOOGLE_MODEL || "gemini-2.5-flash"
    case "openai":
      return process.env.I18N_OPENAI_MODEL || "gpt-4o-mini"
  }
}

function makeProvider(name: ProviderName): TranslationProvider {
  switch (name) {
    case "anthropic":
      return new AnthropicProvider()
    case "google":
      return new GoogleProvider()
    case "openai":
      return new OpenAIProvider()
  }
}

// --- CLI parsing ---

const args = process.argv.slice(2)
const argv = (name: string, fallback?: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}

if (args.includes("--help")) {
  printUsage()
  process.exit(0)
}

const isDryRun = args.includes("--dry-run")

if (isDryRun) {
  // Smoke test: instantiate every provider class, confirm factory dispatch.
  // Skips key checks. No API calls.
  console.log("[benchmark] dry-run: instantiating all providers...")
  for (const name of ["anthropic", "google", "openai"] as ProviderName[]) {
    const p = makeProvider(name)
    console.log(`  ✓ ${name}: ${p.constructor.name} (model=${modelFor(name)})`)
  }
  console.log("[benchmark] dry-run OK")
  process.exit(0)
}

const exportPath = argv("--export")
const target = argv("--target")
const providersArg = argv("--providers", "anthropic,google,openai") ?? "anthropic,google,openai"
const skipJudge = args.includes("--skip-judge")

if (args.length === 0) {
  printUsage()
  process.exit(0)
}
if (!exportPath) {
  console.error("[benchmark] missing --export <path>. Run with --help for usage.")
  process.exit(1)
}
if (!target) {
  console.error("[benchmark] missing --target <locale>. Run with --help for usage.")
  process.exit(1)
}
if (!["vi", "zh", "ko", "ja"].includes(target)) {
  console.error(`[benchmark] unsupported --target "${target}". Valid: vi, zh, ko, ja`)
  process.exit(1)
}
const selectedProviders = providersArg.split(",").map((s) => s.trim()) as ProviderName[]
for (const p of selectedProviders) {
  if (!["anthropic", "google", "openai"].includes(p)) {
    console.error(`[benchmark] unsupported provider "${p}". Valid: anthropic, google, openai`)
    process.exit(1)
  }
}

// Per-provider key check (only the active providers' keys must be set).
const requiredKeysByProvider: Record<ProviderName, string[]> = {
  anthropic: ["ANTHROPIC_API_KEY"],
  google: ["GOOGLE_GENAI_API_KEY", "GOOGLE_API_KEY"],
  openai: ["OPENAI_API_KEY"],
}
const missingKeys: string[] = []
for (const p of selectedProviders) {
  const keys = requiredKeysByProvider[p]
  if (!keys.some((k) => process.env[k])) {
    missingKeys.push(keys.length === 1 ? keys[0] : `${keys[0]} (or ${keys.slice(1).join(" / ")})`)
  }
}
if (!skipJudge && !process.env.ANTHROPIC_API_KEY && !missingKeys.includes("ANTHROPIC_API_KEY")) {
  missingKeys.push("ANTHROPIC_API_KEY")
}
if (missingKeys.length > 0) {
  console.error(
    `[benchmark] missing env keys: ${missingKeys.join(", ")} (skip-judge bypasses ANTHROPIC_API_KEY only when no anthropic provider is selected)`,
  )
  process.exit(1)
}

// --- Output paths ---

const REPORT_DIR = resolve(process.cwd(), ".planning/i18n-benchmarks")
mkdirSync(REPORT_DIR, { recursive: true })

// --- Export file shape (mirrors i18n-translate.ts) ---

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

function serializeFieldForLlm(field: TranslatableField, value: unknown): unknown {
  if (field.kind === "blockContent") {
    return extractStrings(value)
  }
  if (field.kind === "stringArray") {
    return Array.isArray(value) ? value : []
  }
  if (
    Array.isArray(value) &&
    value.length > 0 &&
    typeof value[0] === "object" &&
    value[0] !== null &&
    "_key" in (value[0] as object)
  ) {
    return value
  }
  return value
}

function buildItems(exportFile: ExportFile): TranslationItem[] {
  const items: TranslationItem[] = []
  for (const doc of exportFile.docs) {
    const fields: Record<string, unknown> = {}
    for (const f of exportFile.fields) {
      const v = doc.fields[f.path]
      if (v == null || v === "") continue
      fields[f.path] = serializeFieldForLlm(f, v)
    }
    if (Object.keys(fields).length > 0) {
      items.push({ id: doc._id, fields })
    }
  }
  return items
}

interface ProviderResultBundle {
  provider: ProviderName
  modelId: string
  results: TranslationResult[]
  /** Provider-level aggregates summed across batches. */
  totalLatencyMs: number
  totalTokensIn: number
  totalTokensOut: number
  cost: number
  errored: boolean
  errorMessage?: string
}

async function runProvider(
  name: ProviderName,
  items: TranslationItem[],
  sourceLocale: string,
  targetLocale: string,
): Promise<ProviderResultBundle> {
  const modelId = modelFor(name)
  const provider = makeProvider(name)
  console.log(`[benchmark] running ${name} (${modelId}) on ${items.length} items...`)
  try {
    const start = Date.now()
    const results = await provider.translateBatch(items, {
      sourceLocale,
      targetLocale,
      glossary,
    })
    const totalLatencyMs = Date.now() - start

    let totalTokensIn = 0
    let totalTokensOut = 0
    // Tokens are batch-attributed; sum them by unique latency window.
    const seenLatencies = new Set<number>()
    for (const r of results) {
      if (r.tokensIn != null && r.tokensOut != null && r.latencyMs != null) {
        // Same batch shares same latency stamp; only count once per batch.
        if (!seenLatencies.has(r.latencyMs)) {
          seenLatencies.add(r.latencyMs)
          totalTokensIn += r.tokensIn
          totalTokensOut += r.tokensOut
        }
      }
    }
    const px = priceFor(modelId)
    const cost = (totalTokensIn / 1_000_000) * px.in + (totalTokensOut / 1_000_000) * px.out

    return {
      provider: name,
      modelId,
      results,
      totalLatencyMs,
      totalTokensIn,
      totalTokensOut,
      cost,
      errored: false,
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`[benchmark] ${name} ERRORED: ${msg}`)
    return {
      provider: name,
      modelId,
      results: [],
      totalLatencyMs: 0,
      totalTokensIn: 0,
      totalTokensOut: 0,
      cost: 0,
      errored: true,
      errorMessage: msg,
    }
  }
}

interface ProviderEvaluation {
  bundle: ProviderResultBundle
  rules: RuleReport
  judge: JudgeReport | null
  composite: number
}

async function main() {
  const exportFile = JSON.parse(readFileSync(exportPath as string, "utf-8")) as ExportFile

  console.log(`[benchmark] reading ${exportPath}`)
  console.log(
    `[benchmark] type=${exportFile.translationType} source=${exportFile.sourceLocale} target=${target}`,
  )
  console.log(`[benchmark] providers: ${selectedProviders.join(", ")}`)
  console.log(`[benchmark] judge: ${skipJudge ? "SKIPPED" : "Opus 4.7"}`)

  const items = buildItems(exportFile)
  if (items.length === 0) {
    console.error("[benchmark] no translatable items in export")
    process.exit(1)
  }
  console.log(`[benchmark] ${items.length} items per provider`)

  // 1. Run each provider sequentially (preserves rate-limit headroom).
  const bundles: ProviderResultBundle[] = []
  for (const p of selectedProviders) {
    const b = await runProvider(p, items, exportFile.sourceLocale, target as string)
    bundles.push(b)
  }

  // 2. Score each bundle (rules + optional judge).
  let judgeCostTotal = 0
  const evaluations: ProviderEvaluation[] = []
  for (const bundle of bundles) {
    const rules = scoreRules(items, bundle.results, target as string)
    let judge: JudgeReport | null = null
    if (!skipJudge && !bundle.errored && bundle.results.length > 0) {
      try {
        judge = await judgeTranslations(items, bundle.results, {
          sourceLocale: exportFile.sourceLocale,
          targetLocale: target as string,
          providerName: bundle.provider,
        })
        const jx = priceFor(process.env.I18N_JUDGE_MODEL || "claude-opus-4-7")
        const jCost = (judge.tokensIn / 1_000_000) * jx.in + (judge.tokensOut / 1_000_000) * jx.out
        judgeCostTotal += jCost
      } catch (err) {
        console.error(
          `[benchmark] judge failed for ${bundle.provider}: ${err instanceof Error ? err.message : String(err)}`,
        )
      }
    }
    const composite = rules.score.total + (judge?.score ?? 0)
    evaluations.push({ bundle, rules, judge, composite })
  }

  // 3. Write report.
  const ts = new Date().toISOString().replace(/[:.]/g, "-")
  const runId = `${ts}-${exportFile.docType}-${target}`
  const reportPath = resolve(REPORT_DIR, `${runId}.md`)
  const md = renderReport({
    runId,
    exportPath: exportPath as string,
    target: target as string,
    sourceLocale: exportFile.sourceLocale,
    docType: exportFile.docType,
    items,
    evaluations,
    judgeCostTotal,
    skipJudge,
  })
  writeFileSync(reportPath, md, "utf-8")

  console.log(`[benchmark] report: ${reportPath}`)
  const totalCost = evaluations.reduce((s, e) => s + e.bundle.cost, 0) + judgeCostTotal
  console.log(
    `[benchmark] totals: cost=$${totalCost.toFixed(4)} (judge=$${judgeCostTotal.toFixed(4)})`,
  )
}

interface ReportInput {
  runId: string
  exportPath: string
  target: string
  sourceLocale: string
  docType: string
  items: TranslationItem[]
  evaluations: ProviderEvaluation[]
  judgeCostTotal: number
  skipJudge: boolean
}

function renderReport(input: ReportInput): string {
  const ranked = [...input.evaluations].sort((a, b) => b.composite - a.composite)
  const winner = ranked[0]
  const runner = ranked[1]
  const delta = winner && runner ? winner.composite - runner.composite : 0

  const lines: string[] = []
  lines.push(`# Translation benchmark — ${input.docType} → ${input.target}`)
  lines.push("")
  lines.push(`- **Run id:** \`${input.runId}\``)
  lines.push(`- **Export:** \`${input.exportPath}\``)
  lines.push(`- **Source → target:** ${input.sourceLocale} → ${input.target}`)
  lines.push(`- **Items:** ${input.items.length}`)
  lines.push(
    `- **Judge:** ${input.skipJudge ? "skipped" : "Opus 4.7 (cost $" + input.judgeCostTotal.toFixed(4) + ")"}`,
  )
  lines.push("")

  // Summary table
  lines.push("## Summary")
  lines.push("")
  lines.push(
    "| Provider | Model | Latency | Tokens (in/out) | Cost | Rules (0–70) | Judge (0–30) | Composite |",
  )
  lines.push("|---|---|---|---|---|---|---|---|")
  for (const e of ranked) {
    const b = e.bundle
    const row = [
      b.provider,
      `\`${b.modelId}\``,
      b.errored ? "—" : `${b.totalLatencyMs} ms`,
      b.errored ? "—" : `${b.totalTokensIn} / ${b.totalTokensOut}`,
      b.errored ? "—" : `$${b.cost.toFixed(4)}`,
      b.errored
        ? "errored"
        : `${e.rules.score.total} _(g${e.rules.score.glossary} s${e.rules.score.schema} l${e.rules.score.length} e${e.rules.score.empty})_`,
      e.judge ? `${e.judge.score}` : input.skipJudge ? "skipped" : "—",
      b.errored ? "0" : `**${e.composite}**`,
    ]
    lines.push(`| ${row.join(" | ")} |`)
  }
  lines.push("")

  // Ranked recommendation
  lines.push("## Recommendation")
  lines.push("")
  if (winner && !winner.bundle.errored) {
    lines.push(
      `**Winner for \`${input.target}\`:** ${winner.bundle.provider} (${winner.bundle.modelId}) — composite ${winner.composite}` +
        (runner ? ` (Δ ${delta} vs ${runner.bundle.provider})` : ""),
    )
  } else {
    lines.push("_All providers errored — no winner could be picked._")
  }
  lines.push("")

  // Failure detail
  lines.push("## Failure detail (rule violations)")
  lines.push("")
  let totalViolations = 0
  for (const e of ranked) {
    if (e.bundle.errored) {
      lines.push(`### ${e.bundle.provider}: ERRORED`)
      lines.push(`> ${e.bundle.errorMessage ?? "unknown error"}`)
      lines.push("")
      continue
    }
    if (e.rules.violations.length === 0) continue
    totalViolations += e.rules.violations.length
    lines.push(`### ${e.bundle.provider} (${e.rules.violations.length} violations)`)
    for (const v of e.rules.violations.slice(0, 20)) {
      lines.push(
        `- \`${v.itemId}\`${v.field ? ` / \`${v.field}\`` : ""} — **${v.type}**: ${v.detail}`,
      )
    }
    if (e.rules.violations.length > 20) {
      lines.push(`- _…and ${e.rules.violations.length - 20} more_`)
    }
    lines.push("")
  }
  if (totalViolations === 0) {
    lines.push("_No rule violations detected for any provider._")
    lines.push("")
  }

  // Judge detail (top 5 lowest-scoring items per provider)
  if (!input.skipJudge) {
    lines.push("## Judge rationale (lowest-scoring items)")
    lines.push("")
    for (const e of ranked) {
      if (!e.judge) continue
      const sorted = [...e.judge.grades].sort((a, b) => avgGrade(a) - avgGrade(b)).slice(0, 5)
      lines.push(`### ${e.bundle.provider}`)
      for (const g of sorted) {
        lines.push(
          `- \`${g.id}\` — flu ${g.fluency} / reg ${g.register} / glos ${g.glossary} / nat ${g.naturalness} — ${g.rationale}`,
        )
      }
      lines.push("")
    }
  }

  // Sample outputs
  lines.push("## Sample outputs (first 2 items)")
  lines.push("")
  const sampleIds = input.items.slice(0, 2).map((i) => i.id)
  for (const id of sampleIds) {
    const src = input.items.find((i) => i.id === id)
    if (!src) continue
    lines.push(`### \`${id}\``)
    lines.push("")
    lines.push("**Source (EN):**")
    lines.push("")
    lines.push("```json")
    lines.push(JSON.stringify(src.fields, null, 2))
    lines.push("```")
    lines.push("")
    for (const e of ranked) {
      if (e.bundle.errored) continue
      const r = e.bundle.results.find((x) => x.id === id)
      if (!r) continue
      lines.push(`**${e.bundle.provider} (${e.bundle.modelId}):**`)
      lines.push("")
      lines.push("```json")
      lines.push(JSON.stringify(r.fields, null, 2))
      lines.push("```")
      lines.push("")
    }
  }

  return lines.join("\n")
}

function avgGrade(g: ItemGrade): number {
  return (g.fluency + g.register + g.glossary + g.naturalness) / 4
}

function printUsage(): void {
  console.log(`Usage: pnpm exec tsx scripts/i18n/benchmark.ts --export <path> --target <locale> [options]

Run all selected providers on the same items, score with rules engine + LLM judge,
write a ranked markdown report to .planning/i18n-benchmarks/<run-id>.md.

Required:
  --export <path>      Path to an export JSON written by i18n-export.ts
  --target <locale>    One of: vi, zh, ko, ja

Optional:
  --providers <csv>    Default 'anthropic,google,openai'. Subset to run.
  --skip-judge         Skip the Opus judge call (rules-only scoring; free).
  --dry-run            Instantiate all provider classes without API calls. Smoke-tests factory dispatch.
  --help               Print this and exit

Env (read from .env.local):
  ANTHROPIC_API_KEY        required for anthropic provider AND judge
  GOOGLE_GENAI_API_KEY     required for google provider
  OPENAI_API_KEY           required for openai provider
  I18N_JUDGE_MODEL         optional Opus override (default claude-opus-4-7)
  I18N_GOOGLE_MODEL        optional Gemini override (default gemini-2.5-flash)
  I18N_OPENAI_MODEL        optional GPT override (default gpt-4o-mini)
  I18N_MODEL               optional Anthropic IC override (default claude-haiku-4-5)
`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
