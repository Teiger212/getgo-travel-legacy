/**
 * Rescrape Broken Cache — Targeted Firecrawl re-fetch for cache files that
 * captured HTTP 525 / error pages instead of real product content.
 *
 * Identifies cache files under `scripts/output/source-cache/` that fall
 * below a line threshold (default 100), looks up each slug's source URL in
 * `scripts/output/source-url-map.json`, and re-fetches via Firecrawl. Writes
 * fresh markdown back into the cache directory.
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/rescrape-broken-cache.ts
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/rescrape-broken-cache.ts --threshold 200 --dry-run
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import FirecrawlApp from "@mendable/firecrawl-js"

// --- CLI ---

const args = process.argv.slice(2)
const argVal = (name: string, fallback?: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}

const threshold = Number.parseInt(argVal("--threshold", "100") ?? "100")
const dryRun = args.includes("--dry-run")
const verbose = args.includes("--verbose")

// --- Paths ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const CACHE_DIR = resolve(OUT_DIR, "source-cache")
const SOURCE_MAP_PATH = resolve(OUT_DIR, "source-url-map.json")

// --- Init ---

const apiKey = process.env.FIRECRAWL_API_KEY
if (!apiKey && !dryRun) {
  console.error("Missing FIRECRAWL_API_KEY")
  process.exit(1)
}

const firecrawl = apiKey ? new FirecrawlApp({ apiKey }) : null

// --- Identify broken caches ---

interface BrokenEntry {
  slug: string
  url: string
  cachePath: string
  lineCount: number
}

function loadSourceMap(): Record<string, string> {
  return JSON.parse(readFileSync(SOURCE_MAP_PATH, "utf-8"))
}

function findBrokenCacheFiles(): BrokenEntry[] {
  const sourceMap = loadSourceMap()
  // Index by slug (strip "cruise:" / "tour:" prefix)
  const slugToUrl = new Map<string, string>()
  for (const [key, url] of Object.entries(sourceMap)) {
    const slug = key.replace(/^(cruise|tour):/, "")
    slugToUrl.set(slug, url)
  }

  const broken: BrokenEntry[] = []
  for (const file of readdirSync(CACHE_DIR)) {
    if (!file.endsWith(".md")) continue
    const slug = file.replace(/\.md$/, "")
    const cachePath = resolve(CACHE_DIR, file)
    const content = readFileSync(cachePath, "utf-8")
    const lineCount = content.split("\n").length
    if (lineCount >= threshold) continue

    const url = slugToUrl.get(slug)
    if (!url) {
      console.warn(`  no URL in source-url-map for slug: ${slug} (${lineCount} lines, skipping)`)
      continue
    }
    broken.push({ slug, url, cachePath, lineCount })
  }
  return broken
}

// --- Rescrape ---

async function rescrape(entry: BrokenEntry): Promise<"ok" | "404" | "error"> {
  if (!firecrawl) return "error"
  // Indochina pages need trailing slash
  const fetchUrl =
    entry.url.includes("indochinatodaytravel") && !entry.url.endsWith("/")
      ? `${entry.url}/`
      : entry.url

  try {
    const result = await firecrawl.scrape(fetchUrl, {
      formats: ["markdown"],
      timeout: 30000,
      onlyMainContent: true,
      waitFor: 2000,
    })
    if (!result.markdown) return "error"
    if (result.markdown.split("\n").length < 50) {
      // Still suspicious — log so the user sees it
      if (verbose) {
        console.log(
          `  ${entry.slug}: scraped but only ${result.markdown.split("\n").length} lines, marking as error`,
        )
      }
      return "error"
    }
    writeFileSync(entry.cachePath, result.markdown)
    return "ok"
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg.includes("404")) return "404"
    return "error"
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

// --- Main ---

async function main() {
  console.log("=== Rescrape Broken Cache ===")
  console.log(`Threshold: <${threshold} lines = broken`)
  console.log(`Dry-run: ${dryRun}`)
  console.log()

  const broken = findBrokenCacheFiles()
  console.log(`Found ${broken.length} broken cache files\n`)

  if (broken.length === 0 || dryRun) {
    if (dryRun) {
      for (const b of broken) {
        console.log(`  ${b.lineCount} lines | ${b.slug} → ${b.url}`)
      }
    }
    process.exit(0)
  }

  let ok = 0
  let still404 = 0
  let stillError = 0

  for (let i = 0; i < broken.length; i++) {
    const entry = broken[i]
    const status = await rescrape(entry)
    if (status === "ok") {
      ok++
      const newLines = readFileSync(entry.cachePath, "utf-8").split("\n").length
      if (verbose) console.log(`  ✓ ${entry.slug}: ${entry.lineCount} → ${newLines} lines`)
      else process.stdout.write("✓")
    } else if (status === "404") {
      still404++
      if (verbose) console.log(`  ✗ ${entry.slug}: 404`)
      else process.stdout.write("4")
    } else {
      stillError++
      if (verbose) console.log(`  ✗ ${entry.slug}: error`)
      else process.stdout.write("✗")
    }
    if (!verbose && (i + 1) % 60 === 0) process.stdout.write("\n")
    // 500ms throttle to be polite to source sites
    if (i < broken.length - 1) await delay(500)
  }

  if (!verbose) console.log()
  console.log("\n=== Summary ===")
  console.log(`Recovered: ${ok}`)
  console.log(`Still 404: ${still404}`)
  console.log(`Still error: ${stillError}`)

  // Write log
  const logPath = resolve(
    OUT_DIR,
    `rescrape-broken-${new Date().toISOString().replace(/[:.]/g, "-")}.json`,
  )
  writeFileSync(
    logPath,
    JSON.stringify({ ok, still404, stillError, threshold, total: broken.length }, null, 2),
  )
  console.log(`Log: ${logPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

// Helper export for tests
export { findBrokenCacheFiles }
