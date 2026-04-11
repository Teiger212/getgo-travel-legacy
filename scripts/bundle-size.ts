/**
 * Measures the gzipped JS bundle size for public pages only.
 * Excludes Sanity Studio chunks (~1.3 MB gzipped) which are isolated to /studio.
 *
 * Usage: pnpm run size
 */

import { createReadStream } from "node:fs"
import fs from "node:fs"
import path from "node:path"
import { createGzip } from "node:zlib"

const LIMIT_BYTES = 2_000_000 // 2 MB gzipped — public site only

const PUBLIC_MANIFESTS = [
  "[locale]/(site)/page",
  "[locale]/(site)/cruises/page",
  "[locale]/(site)/tours/page",
  "[locale]/(site)/cruises/[slug]/page",
  "[locale]/(site)/tours/[slug]/page",
  "[locale]/(site)/blog/page",
  "[locale]/(site)/blog/[slug]/page",
  "[locale]/(site)/explore/page",
  "[locale]/(site)/about/page",
  "[locale]/(site)/contact/page",
]

async function gzipSize(filePath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    let size = 0
    createReadStream(filePath)
      .pipe(createGzip())
      .on("data", (chunk: Buffer) => {
        size += chunk.length
      })
      .on("end", () => resolve(size))
      .on("error", reject)
  })
}

async function main() {
  const nextDir = path.join(process.cwd(), ".next")
  const serverAppDir = path.join(nextDir, "server", "app")

  const publicChunks = new Set<string>()

  for (const route of PUBLIC_MANIFESTS) {
    const manifestPath = path.join(serverAppDir, route + "_client-reference-manifest.js")
    if (!fs.existsSync(manifestPath)) continue
    const content = fs.readFileSync(manifestPath, "utf8")
    const matches = content.matchAll(/"(static\/chunks\/[^"]+\.js)"/g)
    for (const [, chunk] of matches) {
      publicChunks.add(chunk)
    }
  }

  if (publicChunks.size === 0) {
    console.error("No chunks found — run `pnpm build` first")
    process.exit(1)
  }

  let totalGzip = 0
  const large: { name: string; kb: number }[] = []

  for (const chunk of publicChunks) {
    const filePath = path.join(nextDir, chunk)
    if (!fs.existsSync(filePath)) continue
    const gz = await gzipSize(filePath)
    totalGzip += gz
    if (gz > 50_000) large.push({ name: path.basename(chunk), kb: Math.round(gz / 1024) })
  }

  large.sort((a, b) => b.kb - a.kb)
  console.log("\nLargest public chunks (gzipped):")
  large.slice(0, 8).forEach(({ name, kb }) => console.log(`  ${kb} KB  ${name}`))

  const totalKb = Math.round(totalGzip / 1024)
  const limitKb = Math.round(LIMIT_BYTES / 1024)
  const pct = Math.round((totalGzip / LIMIT_BYTES) * 100)

  console.log(`\nPublic JS total: ${totalKb} KB gzipped (${pct}% of ${limitKb} KB limit)`)
  console.log(`Chunks measured: ${publicChunks.size}`)

  if (totalGzip > LIMIT_BYTES) {
    console.error(`\n✗ Over limit by ${totalKb - limitKb} KB`)
    process.exit(1)
  } else {
    console.log(`✓ Within limit`)
  }
}

main()
