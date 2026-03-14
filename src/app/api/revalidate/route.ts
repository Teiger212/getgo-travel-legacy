import { revalidatePath } from "next/cache"
import { NextRequest, NextResponse } from "next/server"

const typeToPath: Record<string, string[]> = {
  cruise: ["/cruises", "/"],
  blogPost: ["/blog", "/"],
  teamMember: ["/about"],
  testimonial: ["/"],
  destinationHighlight: ["/destinations"],
  seasonalCard: ["/destinations"],
  siteSettings: ["/", "/about", "/contact"],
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
    const paths = typeToPath[type] || ["/"]
    for (const path of paths) {
      revalidatePath(path)
    }
    return NextResponse.json({ revalidated: true, type, paths })
  }

  return NextResponse.json({ revalidated: false })
}
