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

  const body = await request.json()
  const type = body?._type as string

  if (type) {
    const tags = typeToTag[type] || ["all"]
    for (const tag of tags) {
      revalidateTag(tag, "default")
    }
    return NextResponse.json({ revalidated: true, tags })
  }

  return NextResponse.json({ revalidated: false })
}
