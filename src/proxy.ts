import createMiddleware from "next-intl/middleware"
import { routing } from "./i18n/routing"

export default createMiddleware(routing)

// Skip the i18n middleware on:
//   - /api/*, /_next/*, /studio/*, /prototype/*, /staff/*  — app-internal routes
//   - anything with a dot (sitemap.xml, robots.txt, /images/*.jpg, etc.)
//   - Next.js file-based metadata conventions that live under [locale] but are
//     served with a hashed segment Next adds (opengraph-image-*, twitter-image-*,
//     icon-*, apple-icon). Letting the proxy touch these breaks OG previews
//     because "as-needed" localePrefix strips the /en segment they require.
export const config = {
  matcher: [
    "/((?!api|_next|studio|prototype|staff|.*opengraph-image.*|.*twitter-image.*|.*apple-icon.*|.*icon-.*|monitoring|.*\\..*).*)",
  ],
}
