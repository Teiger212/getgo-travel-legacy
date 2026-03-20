import { draftMode } from "next/headers"
import { redirect } from "next/navigation"
import type { NextRequest } from "next/server"

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const secret = searchParams.get("secret")
  const slug = searchParams.get("slug") || "/"

  if (secret !== process.env.SANITY_PREVIEW_SECRET) {
    return new Response("Invalid secret", { status: 401 })
  }

  // Prevent open redirect — slug must be a relative path
  if (!slug.startsWith("/") || slug.startsWith("//") || slug.includes("://")) {
    return new Response("Invalid slug", { status: 400 })
  }

  ;(await draftMode()).enable()
  redirect(slug)
}
