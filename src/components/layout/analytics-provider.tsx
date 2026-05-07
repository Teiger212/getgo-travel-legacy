"use client"

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef } from "react"
import { usePathname } from "@/i18n/navigation"
import { captureAttributionState } from "@/lib/analytics/attribution"
import { getPageType, trackLandingPageView } from "@/lib/analytics/events"

function beforeSend(event: BeforeSendEvent) {
  const ua = navigator.userAgent.toLowerCase()
  if (
    /bot|crawl|spider|lighthouse|pagespeed|headless|prerender|seo|check|monitor|uptimerobot|pingdom|gtmetrix|semrush|ahrefs|mj12bot|yandex/.test(
      ua,
    )
  ) {
    return null
  }
  return event
}

interface AnalyticsProviderProps {
  locale: string
}

export function AnalyticsProvider({ locale }: AnalyticsProviderProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const search = searchParams.toString()
  const lastTrackedPage = useRef<string | null>(null)
  const isProduction = process.env.NODE_ENV === "production"

  useEffect(() => {
    if (!isProduction) return

    const pageKey = search ? `${pathname}?${search}` : pathname
    if (lastTrackedPage.current === pageKey) {
      return
    }

    lastTrackedPage.current = pageKey

    const attribution = captureAttributionState({
      locale,
      pathname,
      referrer: document.referrer,
      search,
    })

    trackLandingPageView({
      attribution,
      locale,
      pagePath: pageKey,
      pageType: getPageType(pathname),
    })
  }, [locale, pathname, search])

  return null
}

export function VercelAnalytics() {
  return <Analytics beforeSend={beforeSend} />
}
