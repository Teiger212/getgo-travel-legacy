/**
 * Homepage USP rewrite — English siteSettings doc.
 *
 * Replaces the 4 existing USPs on the EN siteSettings document with rewritten
 * copy that (a) broadens scope from cruise-only to Vietnam-wide, (b) fixes the
 * "Our team lives in Ha Long" contradiction with the Hanoi JSON-LD address,
 * (c) drops the off-brand "Best Price Guarantee" and "24/7 Support" claims.
 *
 * Preserves each array item's _key so downstream drafts/history aren't broken.
 * Idempotent: re-running is a no-op (checks titles before patching).
 *
 * Usage:
 *   pnpm exec tsx scripts/update-homepage-usps.ts           # dry-run
 *   pnpm exec tsx scripts/update-homepage-usps.ts --confirm # live write
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

interface Usp {
  _key: string
  icon?: string | null
  title?: string | null
  description?: string | null
}

interface SiteSettingsDoc {
  _id: string
  language: string
  usps?: Usp[]
}

const NEW_USPS: Array<{ icon: string; title: string; description: string }> = [
  {
    icon: "ShieldCheck",
    title: "Nothing goes on this site unvetted",
    description:
      "Every cruise, tour, and guide on Lantern Route is one we'd send a friend on. If an operator cuts corners on safety, skimps on food, or oversells what the itinerary actually delivers, they don't make the cut.",
  },
  {
    icon: "HandCoins",
    title: "Honest pricing",
    description:
      "We won't tell you we're the cheapest. We will tell you exactly what you're paying for, what you're not, and when a cheaper option would actually serve you better.",
  },
  {
    icon: "Compass",
    title: "We've been on every trip we sell",
    description:
      "Before an itinerary goes on this site, someone from our Hanoi team has done it — slept in the cabin, walked the trail, eaten the meals. It's the only way we know what to recommend and what to warn you about.",
  },
  {
    icon: "MessagesSquare",
    title: "Answers on your channel",
    description:
      "Email, WhatsApp, or Zalo — whichever you prefer. Replies come from our team in Hanoi's Old Quarter, not a chatbot and not a call center.",
  },
]

const EXPECTED_CURRENT_TITLES = [
  "Verified Cruises",
  "Best Price Guarantee",
  "Local Expertise",
  "24/7 Support",
]

const dryRun = !process.argv.includes("--confirm")
const isCli = import.meta.url === `file://${process.argv[1]}`

async function main() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
  const apiVersion = "2024-01-01"
  const token = process.env.SANITY_API_TOKEN

  if (!projectId) {
    console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in env")
    process.exit(1)
  }
  if (!token) {
    console.error("Missing SANITY_API_TOKEN in env")
    process.exit(1)
  }

  const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })
  const mode = dryRun ? "[DRY RUN]" : "[LIVE]"
  console.log(`\n${mode} Updating homepage USPs on "${dataset}" (EN only)\n`)

  const docs = await client.fetch<SiteSettingsDoc[]>(`
    *[_type == "siteSettings" && language == "en" && !(_id in path("drafts.**"))] {
      _id,
      language,
      usps
    }
  `)

  if (docs.length === 0) {
    console.error("No EN siteSettings document found. Aborting.")
    process.exit(1)
  }
  if (docs.length > 1) {
    console.error(`Expected 1 EN siteSettings doc, found ${docs.length}. Aborting.`)
    process.exit(1)
  }

  const doc = docs[0]
  const existing = doc.usps ?? []

  console.log(`Doc: ${doc._id} (language=${doc.language})`)
  console.log(`Existing USPs: ${existing.length}\n`)

  if (existing.length !== 4) {
    console.error(`Expected 4 existing USPs, found ${existing.length}. Aborting — manual review needed.`)
    process.exit(1)
  }

  const titleMatches = existing.map((u, i) => u.title === EXPECTED_CURRENT_TITLES[i])
  const alreadyUpdated = existing.every(
    (u, i) => u.title === NEW_USPS[i].title && u.description === NEW_USPS[i].description,
  )

  if (alreadyUpdated) {
    console.log(`${mode} USPs already match new copy. No-op.`)
    return
  }

  if (!titleMatches.every(Boolean)) {
    console.error("Existing USP titles don't match the expected order. Aborting:")
    existing.forEach((u, i) => {
      const marker = titleMatches[i] ? "✓" : "✗"
      console.error(`  [${i}] ${marker} expected "${EXPECTED_CURRENT_TITLES[i]}", got "${u.title}"`)
    })
    console.error("\nRefusing to patch blindly — re-check the doc in Studio and update this script.")
    process.exit(1)
  }

  console.log("Planned changes:\n")
  for (let i = 0; i < 4; i++) {
    const cur = existing[i]
    const next = NEW_USPS[i]
    console.log(`  [${i}] _key=${cur._key}`)
    console.log(`      icon:         ${cur.icon ?? "(none)"}  →  ${next.icon}`)
    console.log(`      title:        "${cur.title}"  →  "${next.title}"`)
    console.log(`      description:  "${(cur.description ?? "").slice(0, 60)}..."`)
    console.log(`                    →  "${next.description.slice(0, 60)}..."`)
    console.log()
  }

  if (dryRun) {
    console.log(`${mode} Pass --confirm to apply.`)
    return
  }

  const newUsps: Usp[] = existing.map((cur, i) => ({
    _key: cur._key,
    _type: "usp",
    icon: NEW_USPS[i].icon,
    title: NEW_USPS[i].title,
    description: NEW_USPS[i].description,
  })) as Usp[]

  console.log("Committing patch...")
  const result = await client.patch(doc._id).set({ usps: newUsps }).commit()
  console.log(`✅ Committed. Rev: ${result._rev}`)

  console.log(`\nNext: trigger revalidation`)
  console.log(`  curl -X POST "$SITE_URL/api/revalidate?tag=siteSettings&secret=$SANITY_REVALIDATE_SECRET"`)
  console.log(`Or wait up to 4h for the homepage ISR to re-fetch.`)
}

if (isCli) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
