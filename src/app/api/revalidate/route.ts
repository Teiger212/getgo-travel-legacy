import { createHmac, timingSafeEqual } from "node:crypto"
import { revalidateTag } from "next/cache"
import { type NextRequest, NextResponse } from "next/server"

const typeToTag: Record<string, string[]> = {
  cruise: ["cruise"],
  cruiseTranslation: ["cruise"],
  tour: ["tour"],
  tourTranslation: ["tour"],
  blogPost: ["blogPost"],
  teamMember: ["teamMember"],
  teamMemberTranslation: ["teamMember"],
  testimonial: ["testimonial"],
  testimonialTranslation: ["testimonial"],
  siteSettings: ["siteSettings"],
}

function verifySignature(rawBody: string, signature: string, secret: string): boolean {
  // Sanity webhook signature format: t=<timestamp>,v1=<hmac>
  const parts = Object.fromEntries(
    signature.split(",").map((part) => {
      const [key, ...rest] = part.split("=")
      return [key, rest.join("=")]
    }),
  )

  const timestamp = parts.t
  const signatureHash = parts.v1
  if (!timestamp || !signatureHash) return false

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex")

  try {
    return timingSafeEqual(Buffer.from(signatureHash), Buffer.from(expected))
  } catch {
    return false
  }
}

export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET
  if (!secret) {
    return NextResponse.json({ message: "Server misconfigured" }, { status: 500 })
  }

  const rawBody = await request.text()
  const signature = request.headers.get("sanity-webhook-signature") ?? ""

  if (!verifySignature(rawBody, signature, secret)) {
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
