"use client"

import { AnimatePresence, useReducedMotion } from "framer-motion"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useState } from "react"
import { usePathname, useRouter } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackLaunchEvent } from "@/lib/analytics/events"
import { useClientSearchParams } from "@/lib/use-client-search-params"
import type { SectionId } from "./map-data"
import { DetailView } from "./map-detail-view"
import { MasterView } from "./map-section-picker"

interface VietnamMapProps {
  className?: string
}

export function VietnamMap({ className }: VietnamMapProps) {
  const searchParams = useClientSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const locale = useLocale()
  const rawSection = searchParams.get("section")
  const VALID_SECTIONS: readonly SectionId[] = ["north", "central", "south"]
  const selectedSection: SectionId | null =
    rawSection && (VALID_SECTIONS as readonly string[]).includes(rawSection)
      ? (rawSection as SectionId)
      : null
  const shouldReduceMotion = useReducedMotion()

  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null)
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null)
  const t = useTranslations("explore")

  const handleSelectSection = useCallback(
    (id: SectionId) => {
      const attribution = readAttributionState()
      const snapshot = attribution?.lastTouch ?? attribution?.firstTouch
      trackLaunchEvent("cta_click", {
        locale,
        page_path: pathname,
        cta_surface: "explore_map",
        region_slug: id,
        ...(snapshot
          ? {
              attribution_source: snapshot.utmSource,
              attribution_medium: snapshot.utmMedium,
              attribution_campaign: snapshot.utmCampaign,
              attribution_referrer: snapshot.referrer,
            }
          : {}),
      })
      const params = new URLSearchParams(searchParams.toString())
      params.set("section", id)
      router.push(`${pathname}?${params.toString()}`, { scroll: false })
      setHoveredRegion(null)
      setHoveredProvince(null)
    },
    [searchParams, router, pathname, locale],
  )

  const handleBack = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete("section")
    const qs = params.toString()
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false })
    setHoveredRegion(null)
    setHoveredProvince(null)
  }, [searchParams, router, pathname])

  return (
    <div className={className}>
      <AnimatePresence mode="wait">
        {selectedSection === null ? (
          <MasterView
            key="master"
            t={t}
            onSelect={handleSelectSection}
            shouldReduceMotion={shouldReduceMotion ?? false}
          />
        ) : (
          <DetailView
            key={`detail-${selectedSection}`}
            section={selectedSection}
            t={t}
            hoveredRegion={hoveredRegion}
            hoveredProvince={hoveredProvince}
            onHoverRegion={setHoveredRegion}
            onHoverProvince={setHoveredProvince}
            onBack={handleBack}
            shouldReduceMotion={shouldReduceMotion ?? false}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
