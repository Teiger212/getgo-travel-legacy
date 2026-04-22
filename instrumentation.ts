import * as Sentry from "@sentry/nextjs"

/**
 * Next.js instrumentation hook — runs once per server / edge runtime boot.
 * Dispatches to runtime-specific Sentry config files so each can stay lean.
 *   https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config")
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config")
  }
}

// Automatically capture all unhandled server-side request errors (App Router
// route handlers, server actions, server components). Requires @sentry/nextjs
// >= 8.28.0.
export const onRequestError = Sentry.captureRequestError
