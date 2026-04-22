import * as Sentry from "@sentry/nextjs"

/**
 * Sentry server-side config (Node.js runtime).
 *
 * Loaded by instrumentation.ts when NEXT_RUNTIME === "nodejs". Kept in its own
 * file to match Sentry's recommended Next.js SDK layout:
 *   https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/
 */
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA,

    // 100 % in dev, 10 % in prod. Revisit once we see real traffic + cost curve.
    tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,

    // Include IP + request headers in events. Sentry's server-side scrubbing still
    // redacts credit cards, auth tokens, and other default sensitive patterns. If
    // GDPR scope broadens (e.g. we start storing IPs for marketing), revisit.
    sendDefaultPii: true,

    // Attach local variable values to server stack frames — huge debugging win
    // when an error reproduces with a specific input, doesn't leak anything that
    // wasn't already on the stack.
    includeLocalVariables: true,

    // Sentry Logs product: structured log ingestion correlated with traces.
    enableLogs: true,

    maxBreadcrumbs: 50,

    ignoreErrors: ["NEXT_NOT_FOUND", "NEXT_REDIRECT"],
  })
}
