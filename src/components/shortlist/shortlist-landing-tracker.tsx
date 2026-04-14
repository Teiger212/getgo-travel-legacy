"use client"

import { useSearchParams } from "next/navigation"
import { useLocale } from "next-intl"
import { useEffect, useRef } from "react"
import { usePathname } from "@/i18n/navigation"
import { trackShortlistEmailClick } from "@/lib/analytics/events"

// Client mount point for `shortlist_email_click`. The click route on the
// server side 302-redirects, so the analytics event fires here — on the
// landing page — as soon as the user arrives with `utm_source=shortlist`.
// Fires exactly once per navigation (guarded by a ref) so a later param
// mutation cannot duplicate the event.
//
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
    // Dedupe per (pathname, jobId) combination — covers the case where the
    // same tab reopens the same URL via back/forward.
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
