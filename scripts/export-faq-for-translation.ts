import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import { writeFileSync, mkdirSync } from "node:fs"
import { createClient } from "@sanity/client"

async function main() {
  const client = createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
    apiVersion: "2024-01-01",
    token: process.env.SANITY_API_WRITE_TOKEN || process.env.SANITY_API_READ_TOKEN,
    useCdn: false,
  })
  const data = await client.fetch(
    `*[_type=="faqEntryTranslation" && language=="en"]{
      _id,
      "faqId": faqEntry._ref,
      "internalName": faqEntry->internalName,
      "category": faqEntry->category,
      question,
      answer
    } | order(category asc, internalName asc)`,
  )
  mkdirSync("scripts/output", { recursive: true })
  writeFileSync("scripts/output/faq-en.json", JSON.stringify(data, null, 2))
  console.log(`Wrote ${data.length} entries to scripts/output/faq-en.json`)
}
main().catch((e) => { console.error(e); process.exit(1) })
