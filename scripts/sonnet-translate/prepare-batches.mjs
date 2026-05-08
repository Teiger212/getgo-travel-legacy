/**
 * Split an i18n export into per-batch JSON files for Sonnet subagent dispatch.
 * Each batch holds N docs with their full field set so a subagent can translate
 * one batch in a single self-contained call.
 *
 * Run: node scripts/sonnet-translate/prepare-batches.mjs <export.json> <outDir> [batchSize]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

const [exportPath, outDir, sizeArg] = process.argv.slice(2)
if (!exportPath || !outDir) {
  console.error("Usage: prepare-batches.mjs <export.json> <outDir> [batchSize]")
  process.exit(1)
}
const batchSize = Number.parseInt(sizeArg ?? "8")

const data = JSON.parse(readFileSync(exportPath, "utf-8"))
mkdirSync(outDir, { recursive: true })

const docs = data.docs ?? []
const batches = []
for (let i = 0; i < docs.length; i += batchSize) batches.push(docs.slice(i, i + batchSize))

batches.forEach((batch, i) => {
  const id = String(i + 1).padStart(3, "0")
  const out = resolve(outDir, `batch-${id}.json`)
  writeFileSync(
    out,
    JSON.stringify(
      {
        batchId: id,
        docType: data.docType,
        translationType: data.translationType,
        sourceLocale: data.sourceLocale,
        targetLocale: "vi",
        docs: batch,
      },
      null,
      2,
    ),
  )
})

console.log(`wrote ${batches.length} batches of up to ${batchSize} docs each to ${outDir}`)
