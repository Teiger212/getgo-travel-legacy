"use client"

import * as Sentry from "@sentry/nextjs"
import { useEffect } from "react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
    console.error("Global error:", error)
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          backgroundColor: "#fff",
          color: "#171717",
        }}
      >
        <main
          style={{
            display: "flex",
            minHeight: "100vh",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
        >
          <div style={{ maxWidth: "28rem", textAlign: "center" }}>
            <div
              style={{
                width: "4rem",
                height: "4rem",
                margin: "0 auto",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "9999px",
                backgroundColor: "#fef2f2",
                fontSize: "2rem",
              }}
            >
              ⚠
            </div>
            <h1
              style={{
                marginTop: "1.5rem",
                fontSize: "1.875rem",
                fontWeight: 700,
                letterSpacing: "-0.025em",
              }}
            >
              Something went wrong
            </h1>
            <p style={{ marginTop: "1rem", fontSize: "1.125rem", color: "#737373" }}>
              An unexpected error occurred. Please try again or return to the homepage.
            </p>
            <div
              style={{
                marginTop: "2rem",
                display: "flex",
                gap: "0.75rem",
                justifyContent: "center",
              }}
            >
              <button
                type="button"
                onClick={reset}
                style={{
                  padding: "0.75rem 1.5rem",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  color: "#fff",
                  backgroundColor: "#0f766e",
                  border: "none",
                  borderRadius: "0.5rem",
                  cursor: "pointer",
                }}
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => (window.location.href = "/")}
                style={{
                  padding: "0.75rem 1.5rem",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  color: "#171717",
                  backgroundColor: "transparent",
                  border: "1px solid #d4d4d4",
                  borderRadius: "0.5rem",
                  cursor: "pointer",
                }}
              >
                Back to homepage
              </button>
            </div>
          </div>
        </main>
      </body>
    </html>
  )
}
