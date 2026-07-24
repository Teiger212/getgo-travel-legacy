import { withSentryConfig } from "@sentry/nextjs"
import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts")

const nextConfig: NextConfig = {
  // Force-include the @fontsource font files used by src/lib/og-template.tsx
  // in every opengraph-image serverless function trace. Next.js's static
  // analysis can't follow the dynamic `lora-${subset}-700-normal.woff` paths
  // into node_modules, so without this, the function deploys without the
  // font files, readFileSync hits ENOENT, and the OG endpoint 500s.
  outputFileTracingIncludes: {
    "**/opengraph-image*": [
      "./node_modules/@fontsource/lora/files/lora-latin-700-normal.woff",
      "./node_modules/@fontsource/lora/files/lora-latin-ext-700-normal.woff",
      "./node_modules/@fontsource/lora/files/lora-vietnamese-700-normal.woff",
      "./node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff",
      "./node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-ext-500-normal.woff",
      "./node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-vietnamese-500-normal.woff",
    ],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
  },
  async headers() {
    return [
      {
        // Hero video and other static media — cache for a year. Replace the
        // file under a new name if the content ever changes.
        source: "/videos/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/((?!studio).*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://va.vercel-scripts.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https://cdn.sanity.io https://images.unsplash.com https://images.pexels.com https://www.google-analytics.com https://www.googletagmanager.com",
              "font-src 'self'",
              "connect-src 'self' https://*.sanity.io https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.google.com https://stats.g.doubleclick.net https://va.vercel-scripts.com https://*.sentry.io https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io",
              "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://www.google.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
    ]
  },
}

// Sentry build-time options. Naming is bundler-agnostic — @sentry/nextjs v10
// detects Turbopack vs Webpack automatically; these options apply to both.
const sentryBuildOptions = {
  // Source-map upload — activates only when SENTRY_AUTH_TOKEN is set in CI (Vercel).
  // Org/project come from env so we never hard-code account identifiers in the repo.
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  // Tunnel Sentry requests through our own route to sidestep ad blockers.
  tunnelRoute: "/monitoring",
  hideSourceMaps: true,
  // Webpack-specific options. Not used at runtime on Turbopack, but preserved
  // so any future fallback build keeps the same behavior.
  webpack: {
    treeshake: { removeDebugLogging: true },
  },
}

export default withSentryConfig(withNextIntl(nextConfig), sentryBuildOptions)
