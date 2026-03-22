"use client"

import vietnamMapData from "@svg-maps/vietnam"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { useCallback, useState } from "react"
import { mapSegments, regionSquareImages } from "@/data/map-manifest"
import {
  centralRegionIds,
  northRegionIds,
  provinceToRegion,
  southRegionIds,
  type TourismRegion,
  tourismRegions,
} from "@/data/regions"
import { Link } from "@/i18n/navigation"

interface SvgMapLocation {
  id: string
  name: string
  path: string
}

import { AnimatePresence, motion } from "framer-motion"

/* ─── Province → Section mapping ──────────────────────────────── */

const northProvinces = new Set([
  "hagiang",
  "caobang",
  "laocai",
  "laichau",
  "dienbien",
  "sonla",
  "yenbai",
  "tuyenquang",
  "backan",
  "langson",
  "bacgiang",
  "thainguyen",
  "phutho",
  "vinhphuc",
  "hanoi",
  "bacninh",
  "haiduong",
  "haiphong",
  "hungyen",
  "hanam",
  "namdinh",
  "thaibinh",
  "ninhbinh",
  "hoabinh",
  "quangninh",
])

const centralProvinces = new Set([
  "thanhhoa",
  "nghean",
  "hatinh",
  "quangbinh",
  "quangtri",
  "tthue",
  "danang",
  "quangnam",
  "quangngai",
  "binhdinh",
  "phuyen",
  "khanhhoa",
  "ninhthuan",
  "binhthuan",
  "kontum",
  "gialai",
  "daklak",
  "daknong",
  "lamdong",
  "hoangsa",
])

const southProvinces = new Set([
  "hcm",
  "binhduong",
  "dongnai",
  "baria",
  "tayninh",
  "binhphuoc",
  "longan",
  "cantho",
  "angiang",
  "kiengiang",
  "dongthap",
  "bentre",
  "tiengiang",
  "vinhlong",
  "travinh",
  "soctrang",
  "baclieu",
  "camau",
  "haugiang",
  "truongsa",
])

type SectionId = "north" | "central" | "south"

const sectionProvinces: Record<SectionId, Set<string>> = {
  north: northProvinces,
  central: centralProvinces,
  south: southProvinces,
}

const sectionRegionIds: Record<SectionId, Set<string>> = {
  north: northRegionIds,
  central: centralRegionIds,
  south: southRegionIds,
}

const sectionViewBox: Record<SectionId, string> = {
  north: "-10 -10 330 200",
  central: "125 140 260 575",
  south: "80 620 195 195",
}

/* Island inset configuration — renders archipelagos as scaled inset boxes
   like official Vietnamese maps, since the islands are hundreds of SVG units
   offshore and can't fit in the mainland viewbox. */
const sectionIslandInset: Partial<
  Record<
    SectionId,
    { id: string; label: string; srcBox: string; x: number; y: number; size: number }
  >
> = {
  central: { id: "hoangsa", label: "Hoàng Sa", srcBox: "520 370 110 85", x: 320, y: 150, size: 65 },
  south: {
    id: "truongsa",
    label: "Trường Sa",
    srcBox: "370 635 455 245",
    x: 225,
    y: 745,
    size: 49,
  },
}

const sectionSegmentKey: Record<SectionId, string> = {
  north: "vietnam-north-outlined",
  central: "vietnam-central-outlined",
  south: "vietnam-south-outlined",
}

const sectionLabelKey: Record<SectionId, string> = {
  north: "mapNorth",
  central: "mapCentral",
  south: "mapSouth",
}

const sectionAriaKey: Record<SectionId, string> = {
  north: "mapNorthLabel",
  central: "mapCentralLabel",
  south: "mapSouthLabel",
}

/* ─── Region color palette ────────────────────────────────────── */

const regionColors: Record<string, { fill: string; hover: string }> = {
  halong: { fill: "#99f6e4", hover: "#5eead4" },
  hanoi: { fill: "#fde68a", hover: "#fcd34d" },
  sapa: { fill: "#a7f3d0", hover: "#6ee7b7" },
  northeast: { fill: "#fecaca", hover: "#fca5a5" },
  ninhbinh: { fill: "#bfdbfe", hover: "#93bbfd" },
  hue: { fill: "#c7d2fe", hover: "#a5b4fc" },
  hoian: { fill: "#fbcfe8", hover: "#f9a8d4" },
  centralHighlands: { fill: "#d9f99d", hover: "#bef264" },
  southCoast: { fill: "#e9d5ff", hover: "#d8b4fe" },
  hochiminh: { fill: "#fed7aa", hover: "#fdba74" },
  mekong: { fill: "#a5f3fc", hover: "#67e8f9" },
}

const defaultColor = { fill: "#e5e7eb", hover: "#d1d5db" }

function getFill(provinceId: string, hoveredRegion: string | null) {
  const regionId = provinceToRegion[provinceId]
  if (!regionId) return defaultColor.fill
  const colors = regionColors[regionId] ?? defaultColor
  return hoveredRegion === regionId ? colors.hover : colors.fill
}

/* ─── Component ───────────────────────────────────────────────── */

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

/* ─── Master View ─────────────────────────────────────────────── */

const sectionOrder: SectionId[] = ["north", "central", "south"]

function MasterView({
  t,
  onSelect,
}: {
  t: ReturnType<typeof useTranslations<"explore">>
  onSelect: (id: SectionId) => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6"
    >
      {sectionOrder.map((id) => {
        const segment = mapSegments[sectionSegmentKey[id]]
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className="group relative aspect-[16/10] cursor-pointer overflow-hidden rounded-2xl shadow-md transition-all duration-300 hover:shadow-xl hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            {segment ? (
              <Image
                src={segment.src}
                alt={t(sectionAriaKey[id])}
                width={segment.width}
                height={segment.height}
                placeholder="blur"
                blurDataURL={segment.lqip}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="(min-width: 768px) 33vw, 100vw"
              />
            ) : (
              <div className="h-full w-full bg-neutral-100" />
            )}
            {/* Gradient overlay for text readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
            {/* Label */}
            <div className="absolute inset-x-0 bottom-0 p-5 text-left">
              <h3 className="text-xl font-bold text-white sm:text-2xl">{t(sectionLabelKey[id])}</h3>
              <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-white/90 transition-all duration-300 group-hover:gap-2.5">
                {t("mapExploreSection")}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 10a.75.75 0 0 1 .75-.75h10.638l-3.96-3.96a.75.75 0 1 1 1.06-1.06l5.25 5.25a.75.75 0 0 1 0 1.06l-5.25 5.25a.75.75 0 1 1-1.06-1.06l3.96-3.96H3.75A.75.75 0 0 1 3 10Z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
            </div>
          </button>
        )
      })}
    </motion.div>
  )
}

/* ─── Detail View ─────────────────────────────────────────────── */

function DetailView({
  section,
  t,
  hoveredRegion,
  hoveredProvince,
  onHoverRegion,
  onHoverProvince,
  onBack,
}: {
  section: SectionId
  t: ReturnType<typeof useTranslations<"explore">>
  hoveredRegion: string | null
  hoveredProvince: string | null
  onHoverRegion: (id: string | null) => void
  onHoverProvince: (id: string | null) => void
  onBack: () => void
}) {
  const provinces = sectionProvinces[section]
  const regionIds = sectionRegionIds[section]
  const regions = tourismRegions.filter((r) => regionIds.has(r.id))
  const inset = sectionIslandInset[section]
  const islandId = inset?.id
  const locations = (vietnamMapData.locations as SvgMapLocation[]).filter(
    (loc) => provinces.has(loc.id) && loc.id !== islandId,
  )
  const islandLoc = islandId
    ? (vietnamMapData.locations as SvgMapLocation[]).find((loc) => loc.id === islandId)
    : null

  // Resolve tooltip text
  const tooltipRegionId = hoveredProvince ? provinceToRegion[hoveredProvince] : null
  const tooltipText = tooltipRegionId ? t(`region_${tooltipRegionId}`) : null

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-6xl"
    >
      {/* Back button */}
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-neutral-600 transition-colors hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M17 10a.75.75 0 0 1-.75.75H5.612l3.96 3.96a.75.75 0 1 1-1.06 1.06l-5.25-5.25a.75.75 0 0 1 0-1.06l5.25-5.25a.75.75 0 1 1 1.06 1.06l-3.96 3.96h10.638A.75.75 0 0 1 17 10Z"
            clipRule="evenodd"
          />
        </svg>
        {t("mapBackToOverview")}
      </button>

      {/* Section title */}
      <h3 className="mb-6 text-2xl font-bold text-neutral-900">{t(sectionLabelKey[section])}</h3>

      {/* Two-column layout: SVG map + region cards */}
      <div className="flex flex-col gap-8 md:flex-row md:gap-10 lg:gap-12">
        {/* SVG Map */}
        <div className="relative flex-shrink-0 md:sticky md:top-24 md:w-[280px] md:self-start lg:w-[380px]">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox={sectionViewBox[section]}
            className="h-auto w-full"
            role="img"
            aria-label={t(sectionAriaKey[section])}
          >
            {locations.map((loc) => {
              const regionId = provinceToRegion[loc.id]
              const isClickable = !!regionId
              const region = isClickable ? tourismRegions.find((r) => r.id === regionId) : null

              return (
                <ProvinceShape
                  key={loc.id}
                  id={loc.id}
                  path={loc.path}
                  fill={getFill(loc.id, hoveredRegion)}
                  regionId={regionId}
                  href={region?.href}
                  onHoverRegion={onHoverRegion}
                  onHoverProvince={onHoverProvince}
                />
              )
            })}

            {/* Island inset box (like official Vietnamese maps) */}
            {inset && islandLoc && (
              <g>
                <rect
                  x={inset.x}
                  y={inset.y}
                  width={inset.size}
                  height={inset.size}
                  fill="#dbeafe"
                  fillOpacity={0.4}
                  stroke="#94a3b8"
                  strokeWidth={1}
                  strokeDasharray="3 2"
                  rx={2}
                />
                <svg
                  x={inset.x}
                  y={inset.y}
                  width={inset.size}
                  height={inset.size}
                  viewBox={inset.srcBox}
                >
                  <path d={islandLoc.path} fill="#e2b86e" stroke="#c49a4a" strokeWidth={1} />
                </svg>
                <text
                  x={inset.x + inset.size / 2}
                  y={inset.y + inset.size + 12}
                  textAnchor="middle"
                  fontSize={10}
                  fill="#64748b"
                  fontWeight={500}
                >
                  {inset.label}
                </text>
                <text
                  x={inset.x + inset.size / 2}
                  y={inset.y + inset.size + 22}
                  textAnchor="middle"
                  fontSize={8}
                  fill="#94a3b8"
                >
                  1:{Math.round(Number(inset.srcBox.split(" ")[2]) / inset.size)}
                </text>
              </g>
            )}
          </svg>

          {/* Tooltip */}
          <AnimatePresence>
            {tooltipText && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.15 }}
                className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-lg bg-neutral-900/90 px-3 py-1.5 text-sm font-medium text-white shadow-lg"
              >
                {tooltipText}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Region cards */}
        <div className="flex-1">
          <div className="grid grid-cols-1 gap-4">
            {regions.map((region) => (
              <RegionCard
                key={region.id}
                region={region}
                t={t}
                isHighlighted={hoveredRegion === region.id}
                onHover={() => onHoverRegion(region.id)}
                onLeave={() => onHoverRegion(null)}
              />
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

/* ─── Province SVG Shape ──────────────────────────────────────── */

function ProvinceShape({
  id,
  path,
  fill,
  regionId,
  href,
  onHoverRegion,
  onHoverProvince,
}: {
  id: string
  path: string
  fill: string
  regionId: string | undefined
  href: string | undefined
  onHoverRegion: (id: string | null) => void
  onHoverProvince: (id: string | null) => void
}) {
  const handleMouseEnter = useCallback(() => {
    onHoverProvince(id)
    if (regionId) onHoverRegion(regionId)
  }, [id, regionId, onHoverProvince, onHoverRegion])

  const handleMouseLeave = useCallback(() => {
    onHoverProvince(null)
    onHoverRegion(null)
  }, [onHoverProvince, onHoverRegion])

  const pathEl = (
    <path
      d={path}
      fill={fill}
      stroke="#fff"
      strokeWidth={1.5}
      className="transition-colors duration-150"
      style={{ cursor: regionId ? "pointer" : "default" }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    />
  )

  if (href && regionId) {
    return <Link href={href}>{pathEl}</Link>
  }

  return pathEl
}

/* ─── Region Card ─────────────────────────────────────────────── */

function RegionCard({
  region,
  t,
  isHighlighted,
  onHover,
  onLeave,
}: {
  region: TourismRegion
  t: ReturnType<typeof useTranslations<"explore">>
  isHighlighted: boolean
  onHover: () => void
  onLeave: () => void
}) {
  const thumb = regionSquareImages[region.id]
  const colors = regionColors[region.id] ?? defaultColor

  return (
    <Link
      href={region.href}
      className={`group flex items-start gap-5 rounded-xl border p-5 transition-all duration-200 ${
        isHighlighted
          ? "border-teal-300 bg-teal-50/60 shadow-md"
          : "border-neutral-200 bg-white hover:border-teal-200 hover:bg-teal-50/30 hover:shadow-sm"
      }`}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
    >
      {thumb ? (
        <Image
          src={thumb.src}
          alt=""
          width={120}
          height={120}
          className="flex-shrink-0 rounded-lg object-cover"
        />
      ) : (
        <div
          className="h-[120px] w-[120px] flex-shrink-0 rounded-lg"
          style={{ backgroundColor: colors.fill }}
        />
      )}
      <div className="min-w-0">
        <p className="text-base font-semibold text-neutral-900">{t(`region_${region.id}`)}</p>
        <p className="mt-0.5 text-sm text-neutral-500">{t(`region_${region.id}_desc`)}</p>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          {t(`region_${region.id}_detail`)}
        </p>
      </div>
    </Link>
  )
}
