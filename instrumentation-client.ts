import * as Sentry from "@sentry/nextjs"

/**
 * Next.js 15.3+ client-side instrumentation — runs once when the browser
 * first loads the app shell.
 *   https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/
 */
if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_SENTRY_DSN) {
  const isDev = process.env.NODE_ENV === "development"

  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
    release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,

    // 100 % in dev, 10 % in prod. Vercel Speed Insights already covers Core Web
    // Vitals — Sentry tracing adds per-component / per-fetch spans that help
    // attribute slowness.
    tracesSampleRate: isDev ? 1.0 : 0.1,

    // Session Replay: record 10 % of all sessions + 100 % of sessions that hit
    // an error. Sentry masks text + inputs by default, so PII stays out of
    // recordings unless we explicitly unmask.
    replaysSessionSampleRate: isDev ? 0 : 0.1,
    replaysOnErrorSampleRate: 1.0,

    // Include IP + request headers in events. Sentry scrubs known sensitive
    // patterns server-side. Revisit if we start storing IPs for marketing.
    sendDefaultPii: true,

    // Sentry Logs product: structured log ingestion correlated with traces.
    enableLogs: true,

    integrations: [Sentry.replayIntegration()],

    // Browser-only noise that isn't actionable.
    ignoreErrors: [
      "ResizeObserver loop limit exceeded",
      "ResizeObserver loop completed with undelivered notifications",
      "Non-Error promise rejection captured",
    ],
  })
}

// Hook into App Router navigation transitions so they appear as spans.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
