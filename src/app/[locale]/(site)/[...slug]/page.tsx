import { notFound } from "next/navigation"

/**
 * Catch-all route that triggers the locale-aware not-found boundary
 * for any path that doesn't match a known route under [locale]/(site)/.
 *
 * Without this, Next.js App Router falls back to the root not-found.tsx
 * for unmatched paths, bypassing the locale-specific not-found.tsx.
 */
export default function CatchAllPage() {
  notFound()
}
