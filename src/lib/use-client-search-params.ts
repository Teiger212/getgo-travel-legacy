"use client"

import { useEffect, useMemo, useState } from "react"

/**
 * Client-only replacement for next/navigation's useSearchParams.
 *
 * useSearchParams() opts the nearest Suspense boundary into client-side
 * rendering, which either bakes a fallback swap into the static HTML
 * (layout shift on first paint) or fails the build when no boundary exists.
 * This hook returns empty params during prerender/SSR and syncs from the
 * URL after hydration and after every client-side navigation.
 */
export function useClientSearchParams(): URLSearchParams {
  const [search, setSearch] = useState("")

  useEffect(() => {
    const update = () => setSearch(window.location.search)
    window.addEventListener("popstate", update)
    return () => window.removeEventListener("popstate", update)
  }, [])

  // Re-read after every commit so router.push/replace updates are reflected.
  // setSearch bails out when the value is unchanged, so this cannot loop.
  useEffect(() => {
    setSearch(window.location.search)
  })

  return useMemo(() => new URLSearchParams(search), [search])
}
