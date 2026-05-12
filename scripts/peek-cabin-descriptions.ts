import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

async function main() {
  const c = createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
    dataset: "staging",
    apiVersion: "2024-01-01",
    token: process.env.SANITY_API_TOKEN,
    useCdn: false,
  })
  type Cabin = { _key: string; name: string | null; description: string | null }
  type Doc = { slug: string; cabinTypes: Cabin[] }
  const docs = await c.fetch<Doc[]>(
    `*[_type == "cruiseTranslation" && language == "en" && defined(cabinTypes) && count(cabinTypes) > 0 && !(_id in path("drafts.**"))]{
      "slug": cruise->slug.current,
      cabinTypes[]{ _key, name, description }
    } | order(slug asc)`,
  )

  const re = /[a-z][A-Z]/
  const broken: { slug: string; cab: Cabin }[] = []
  for (const d of docs) {
    for (const cab of d.cabinTypes) {
      if (cab.description && re.test(cab.description)) broken.push({ slug: d.slug, cab })
    }
  }
  console.log(`Broken cabins: ${broken.length}`)
  console.log(`Affected cruises: ${new Set(broken.map((b) => b.slug)).size}`)
  for (const b of broken.slice(0, 6)) {
    console.log(`\n--- ${b.slug} [${b.cab._key}] ${b.cab.name}`)
    console.log(b.cab.description)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
