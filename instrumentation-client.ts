import * as Sentry from "@sentry/nextjs"

/**
 * Next.js 15.3+ client-side instrumentation — runs once when the browser
 * first loads the app shell.
 *   https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/
 */
if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
    release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
    // Sample traces at 0 for now — Core Web Vitals come from Vercel Speed Insights.
    tracesSampleRate: 0,
    // Replay is opt-in; leave off until we need it + have a privacy review.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    // Browser-only noise that isn't actionable.
    ignoreErrors: [
      "ResizeObserver loop limit exceeded",
      "ResizeObserver loop completed with undelivered notifications",
      "Non-Error promise rejection captured",
    ],
  })
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
