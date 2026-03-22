"use client"

import { useTranslations } from "next-intl"
import { useCallback, useState } from "react"
import { AnimatePresence } from "framer-motion"
import type { SectionId } from "./map-data"
import { DetailView } from "./map-detail-view"
import { MasterView } from "./map-section-picker"

interface VietnamMapProps {
  className?: string
}

export function VietnamMap({ className }: VietnamMapProps) {
  const [selectedSection, setSelectedSection] = useState<SectionId | null>(null)
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null)
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null)
  const t = useTranslations("explore")

  const handleBack = useCallback(() => {
    setSelectedSection(null)
    setHoveredRegion(null)
    setHoveredProvince(null)
  }, [])

  return (
    <div className={className}>
      <AnimatePresence mode="wait">
        {selectedSection === null ? (
          <MasterView key="master" t={t} onSelect={setSelectedSection} />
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
          />
        )}
      </AnimatePresence>
    </div>
  )
}
