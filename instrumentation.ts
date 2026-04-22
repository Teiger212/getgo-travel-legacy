import * as Sentry from "@sentry/nextjs"

/**
 * Next.js instrumentation hook — runs once per server / edge runtime boot.
 * Wired per Sentry's Next.js SDK guidance:
 *   https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/
 */
export async function register() {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) {
    return
  }

  if (process.env.NEXT_RUNTIME === "nodejs") {
    Sentry.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      // Start conservative — bump to 0.1–0.3 once traces are useful.
      tracesSampleRate: 0,
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
      release: process.env.VERCEL_GIT_COMMIT_SHA,
      // Keep breadcrumbs from getting noisy on busy pages.
      maxBreadcrumbs: 50,
      // Skip capturing benign errors that don't represent real problems.
      ignoreErrors: ["NEXT_NOT_FOUND", "NEXT_REDIRECT"],
    })
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    Sentry.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      tracesSampleRate: 0,
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
      release: process.env.VERCEL_GIT_COMMIT_SHA,
      ignoreErrors: ["NEXT_NOT_FOUND", "NEXT_REDIRECT"],
    })
  }
}

export const onRequestError = Sentry.captureRequestError
