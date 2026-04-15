/**
 * Vietnamese homepage copy update — VI siteSettings doc.
 *
 * Translates the new EN homepage hero + USPs into Vietnamese, replacing the
 * stale "Khám Phá Việt Nam Theo Cách Của Bạn" / "Verified Cruises / Best
 * Price Guarantee / Local Expertise / 24/7 Support" copy.
 *
 * Preserves _keys on the USP array so drafts/history stay intact.
 * Idempotent.
 *
 * Note: translations approved by user as best-effort drafts (not native-
 * reviewed). The brand-metaphor "Lộ trình đèn lồng" is the hinge and may need
 * a second pass from a VI native speaker.
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/update-homepage-vi.ts
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/update-homepage-vi.ts --confirm
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

interface Usp {
  _key: string
  _type?: string
  icon?: string | null
  title?: string | null
  description?: string | null
}

interface SiteSettingsDoc {
  _id: string
  language: string
  heroHeadline?: string | null
  heroSubheadline?: string | null
  usps?: Usp[]
}

const NEW_HEADLINE = "Lộ trình đèn lồng của bạn qua Việt Nam."
const NEW_SUBHEADLINE =
  "Du thuyền, tour có hướng dẫn và những hành trình được tuyển chọn — lên kế hoạch bởi đội ngũ của chúng tôi tại Hà Nội, theo cách một người bạn đang sống ở đây sẽ làm cho bạn."

const NEW_USPS: Array<{ icon: string; title: string; description: string }> = [
  {
    icon: "ShieldCheck",
    title: "Không gì được đưa lên trang này mà chưa được kiểm định",
    description:
      "Mỗi du thuyền, tour và hướng dẫn trên Lantern Route đều là nơi chúng tôi sẵn sàng gửi gắm bạn bè mình. Nếu một đơn vị cắt xén an toàn, tiết kiệm vào bữa ăn, hoặc quảng cáo vượt quá thực tế của lịch trình, họ không vượt qua được.",
  },
  {
    icon: "HandCoins",
    title: "Giá cả trung thực",
    description:
      "Chúng tôi sẽ không nói rằng mình rẻ nhất. Chúng tôi sẽ nói chính xác bạn đang trả cho điều gì, điều gì không bao gồm, và khi nào một lựa chọn rẻ hơn thực sự sẽ phù hợp với bạn hơn.",
  },
  {
    icon: "Compass",
    title: "Chúng tôi đã đi mọi chuyến đi mà mình bán",
    description:
      "Trước khi một lịch trình xuất hiện trên trang này, ai đó trong đội ngũ Hà Nội của chúng tôi đã trải qua — ngủ trong cabin, đi bộ trên con đường, thưởng thức các bữa ăn. Đó là cách duy nhất để chúng tôi biết nên giới thiệu gì và cảnh báo bạn về điều gì.",
  },
  {
    icon: "MessagesSquare",
    title: "Trả lời trên kênh bạn chọn",
    description:
      "Email, WhatsApp, hoặc Zalo — tùy bạn. Phản hồi đến từ đội ngũ của chúng tôi tại Phố Cổ Hà Nội, không phải chatbot và không phải tổng đài.",
  },
]

const EXPECTED_CURRENT_TITLES = [
  "Du Thuyền Đã Xác Minh",
  "Cam Kết Giá Tốt Nhất",
  "Chuyên Gia Địa Phương",
  "Hỗ Trợ 24/7",
]

const dryRun = !process.argv.includes("--confirm")
const isCli = import.meta.url === `file://${process.argv[1]}`

async function main() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
  const apiVersion = "2024-01-01"
  const token = process.env.SANITY_API_TOKEN

  if (!projectId || !token) {
    console.error("Missing Sanity env")
    process.exit(1)
  }

  const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })
  const mode = dryRun ? "[DRY RUN]" : "[LIVE]"
  console.log(`\n${mode} Updating VI homepage copy on "${dataset}"\n`)

  const docs = await client.fetch<SiteSettingsDoc[]>(`
    *[_type == "siteSettings" && language == "vi" && !(_id in path("drafts.**"))] {
      _id, language, heroHeadline, heroSubheadline, usps
    }
  `)
  if (docs.length !== 1) {
    console.error(`Expected 1 VI siteSettings doc, found ${docs.length}`)
    process.exit(1)
  }
  const doc = docs[0]
  const existing = doc.usps ?? []

  if (existing.length !== 4) {
    console.error(`Expected 4 VI USPs, found ${existing.length}. Aborting.`)
    process.exit(1)
  }

  const alreadyUpdated =
    doc.heroHeadline === NEW_HEADLINE &&
    doc.heroSubheadline === NEW_SUBHEADLINE &&
    existing.every((u, i) => u.title === NEW_USPS[i].title)

  if (alreadyUpdated) {
    console.log(`${mode} VI copy already matches new values. No-op.`)
    return
  }

  const titleMatches = existing.map((u, i) => u.title === EXPECTED_CURRENT_TITLES[i])
  if (!titleMatches.every(Boolean)) {
    console.error("Existing VI USP titles don't match expected order:")
    existing.forEach((u, i) => {
      const marker = titleMatches[i] ? "✓" : "✗"
      console.error(`  [${i}] ${marker} expected "${EXPECTED_CURRENT_TITLES[i]}", got "${u.title}"`)
    })
    process.exit(1)
  }

  console.log(`Doc: ${doc._id}`)
  console.log(`\nHero:`)
  console.log(`  headline:    "${doc.heroHeadline}"`)
  console.log(`            -> "${NEW_HEADLINE}"`)
  console.log(`  subheadline: "${doc.heroSubheadline}"`)
  console.log(`            -> "${NEW_SUBHEADLINE}"`)

  console.log(`\nUSPs:`)
  for (let i = 0; i < 4; i++) {
    console.log(`  [${i}] "${existing[i].title}" -> "${NEW_USPS[i].title}"`)
  }

  if (dryRun) {
    console.log(`\n${mode} Pass --confirm to apply.`)
    return
  }

  const newUsps: Usp[] = existing.map((cur, i) => ({
    _key: cur._key,
    _type: "usp",
    icon: NEW_USPS[i].icon,
    title: NEW_USPS[i].title,
    description: NEW_USPS[i].description,
  })) as Usp[]

  console.log("\nCommitting patch...")
  const result = await client
    .patch(doc._id)
    .set({
      heroHeadline: NEW_HEADLINE,
      heroSubheadline: NEW_SUBHEADLINE,
      usps: newUsps,
    })
    .commit()
  console.log(`✅ Committed. Rev: ${result._rev}`)
}

if (isCli) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
