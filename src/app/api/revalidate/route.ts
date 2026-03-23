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

export async function POST(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const secret = searchParams.get("secret")

  if (secret !== process.env.SANITY_REVALIDATE_SECRET) {
    return NextResponse.json({ message: "Invalid secret" }, { status: 401 })
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 })
  }

  const type = body?._type as string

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
