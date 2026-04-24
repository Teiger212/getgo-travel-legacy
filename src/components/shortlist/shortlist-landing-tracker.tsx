"use client"

import { useSearchParams } from "next/navigation"
import { useLocale } from "next-intl"
import { useEffect, useRef } from "react"
import { usePathname } from "@/i18n/navigation"
import { trackShortlistEmailClick } from "@/lib/analytics/events"

// `useSearchParams` stays on `next/navigation` because `@/i18n/navigation`
// does not wrap it (see src/i18n/navigation.ts).

export function ShortlistLandingTracker() {
  const params = useSearchParams()
  const pathname = usePathname()
  const locale = useLocale()
  const firedKey = useRef<string | null>(null)

  useEffect(() => {
    if (!params) return
    if (params.get("utm_source") !== "shortlist") return

    const jobId = params.get("jobId") ?? "unknown"
    const productSlug = params.get("utm_content") ?? undefined
    const utmCampaign = params.get("utm_campaign") ?? undefined
    // Dedupe per (pathname, jobId) so back/forward to the same URL in the
    // same tab doesn't duplicate the event.
    const key = `${pathname}::${jobId}`
    if (firedKey.current === key) return
    firedKey.current = key

    trackShortlistEmailClick({
      locale,
      pagePath: pathname,
      jobId,
      productSlug,
      utmCampaign,
    })
  }, [params, pathname, locale])

  return null
}
