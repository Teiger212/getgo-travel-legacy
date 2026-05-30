import { assertValidSignature } from "@sanity/webhook"
import { revalidateTag } from "next/cache"
import { type NextRequest, NextResponse } from "next/server"

// Map Sanity doc types → Next.js cache tags. Tag names match those passed in
// `fetchOptions.tags` from src/sanity/lib/fetch.ts.
const typeToTag: Record<string, string[]> = {
  cruise: ["cruise"],
  cruiseTranslation: ["cruise"],
  tour: ["tour"],
  tourTranslation: ["tour"],
  blogPost: ["blogPost"],
  blogPostTranslation: ["blogPost"],
  teamMember: ["teamMember"],
  teamMemberTranslation: ["teamMember"],
  testimonial: ["testimonial"],
  testimonialTranslation: ["testimonial"],
  siteSettings: ["siteSettings"],
  guide: ["guide"],
  guideTranslation: ["guide"],
  faqEntry: ["faqEntry"],
  faqEntryTranslation: ["faqEntry"],
}

export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET
  if (!secret) {
    return NextResponse.json({ message: "Server misconfigured" }, { status: 500 })
  }

  const rawBody = await request.text()
  const signature = request.headers.get("sanity-webhook-signature") ?? ""

  // Use Sanity's official helper — earlier hand-rolled HMAC compared hex to
  // base64url and produced a false negative on every well-formed delivery.
  try {
    await assertValidSignature(rawBody, signature, secret)
  } catch {
    return NextResponse.json({ message: "Invalid signature" }, { status: 401 })
  }

  let body: Record<string, unknown>
  try {
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 })
  }

  const type = typeof body._type === "string" ? body._type : null

  if (type) {
    // "default" is a built-in Next.js 16 cache life profile (revalidate: 900s, never expire).
    // The second argument is required — omitting it triggers a deprecation warning.
    const tags = typeToTag[type] || ["all"]
    for (const tag of tags) {
      revalidateTag(tag, "default")
    }
    return NextResponse.json({ revalidated: true, tags })
  }

  return NextResponse.json({ revalidated: false })
}
