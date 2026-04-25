import { NextResponse } from "next/server"
import createMiddleware from "next-intl/middleware"
import { auth } from "@/auth"
import { routing } from "./i18n/routing"

const intlMiddleware = createMiddleware(routing)

// /staff/* lives outside next-intl's locale routing. Production gates it
// behind Auth.js sessions; preview deploys 404 it at the layout level
// (see src/app/staff/layout.tsx); local dev leaves it open so we can iterate.
export default auth((req) => {
  const { pathname } = req.nextUrl

  if (pathname.startsWith("/staff")) {
    const enforceAuth = process.env.VERCEL_ENV === "production"
    if (enforceAuth && !req.auth && pathname !== "/staff/signin") {
      const url = new URL("/staff/signin", req.url)
      url.searchParams.set("callbackUrl", pathname)
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  return intlMiddleware(req)
})

// Skip middleware on:
//   - /api/*, /_next/*, /studio/*, /prototype/*  — app-internal routes
//   - anything with a dot (sitemap.xml, robots.txt, /images/*.jpg, etc.)
//   - Next.js file-based metadata conventions that live under [locale] but are
//     served with a hashed segment Next adds (opengraph-image-*, twitter-image-*,
//     icon-*, apple-icon). Letting the middleware touch these breaks OG previews
//     because "as-needed" localePrefix strips the /en segment they require.
//
// /staff is intentionally NOT excluded — middleware needs to enforce auth on it.
export const config = {
  matcher: [
    "/((?!api|_next|studio|prototype|.*opengraph-image.*|.*twitter-image.*|.*apple-icon.*|.*icon-.*|monitoring|.*\\..*).*)",
  ],
}
