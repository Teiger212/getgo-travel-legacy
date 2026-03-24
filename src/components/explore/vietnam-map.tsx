"use client"

import { AnimatePresence } from "framer-motion"
import { useReducedMotion } from "framer-motion"
import { useTranslations } from "next-intl"
import { useSearchParams } from "next/navigation"
import { useCallback, useState } from "react"
import { usePathname, useRouter } from "@/i18n/navigation"
import type { SectionId } from "./map-data"
import { DetailView } from "./map-detail-view"
import { MasterView } from "./map-section-picker"

interface VietnamMapProps {
  className?: string
}

export function VietnamMap({ className }: VietnamMapProps) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const selectedSection = searchParams.get("section") as SectionId | null
  const shouldReduceMotion = useReducedMotion()

  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null)
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null)
  const t = useTranslations("explore")

  const handleSelectSection = useCallback(
    (id: SectionId) => {
      const params = new URLSearchParams(searchParams.toString())
      params.set("section", id)
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
      setHoveredRegion(null)
      setHoveredProvince(null)
    },
    [searchParams, router, pathname],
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
