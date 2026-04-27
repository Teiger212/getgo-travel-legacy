import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import { readFileSync } from "node:fs"
import { createClient } from "@sanity/client"

interface ViEntry {
  faqId: string
  question: string
  answer: string
}

async function main() {
  const language = process.argv[2] || "vi"
  const file = process.argv[3] || `scripts/output/faq-${language}.json`
  const dryRun = process.argv.includes("--dry-run")

  const client = createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
    apiVersion: "2024-01-01",
    token: process.env.SANITY_API_TOKEN,
    useCdn: false,
  })
  if (!process.env.SANITY_API_TOKEN) {
    throw new Error("SANITY_API_TOKEN required")
  }

  const entries: ViEntry[] = JSON.parse(readFileSync(file, "utf8"))
  console.log(`Importing ${entries.length} ${language.toUpperCase()} translations${dryRun ? " (DRY RUN)" : ""}`)

  const tx = client.transaction()
  let created = 0
  let updated = 0

  for (const e of entries) {
    const docId = `${e.faqId}-${language}`
    const existing = await client.fetch(`*[_id == $id][0]{_id}`, { id: docId })
    const doc = {
      _id: docId,
      _type: "faqEntryTranslation",
      faqEntry: { _type: "reference", _ref: e.faqId },
      language,
      question: e.question,
      answer: e.answer,
    }
    if (existing) {
      tx.createOrReplace(doc)
      updated++
    } else {
      tx.create(doc)
      created++
    }
  }

  console.log(`Plan: ${created} create, ${updated} replace`)
  if (dryRun) {
    console.log("DRY RUN — no changes committed")
    return
  }
  const res = await tx.commit()
  console.log(`Committed transaction ${res.transactionId} with ${res.results.length} results`)
}
main().catch((e) => { console.error(e); process.exit(1) })
