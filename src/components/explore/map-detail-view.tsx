"use client"

import vietnamMapData from "@svg-maps/vietnam"
import { AnimatePresence, motion } from "framer-motion"
import Image from "next/image"
import { useLocale, type useTranslations } from "next-intl"
import { useCallback, useState } from "react"
import { regionSquareImages } from "@/data/map-manifest"
import { provinceToRegion, type TourismRegion, tourismRegions } from "@/data/regions"
import { Link, usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackLaunchEvent } from "@/lib/analytics/events"
import {
  defaultColor,
  getFill,
  regionColors,
  type SectionId,
  type SvgMapLocation,
  sectionAriaKey,
  sectionIslandInset,
  sectionLabelKey,
  sectionProvinces,
  sectionRegionIds,
  sectionViewBox,
} from "./map-data"

export function DetailView({
  section,
  t,
  hoveredRegion,
  hoveredProvince,
  onHoverRegion,
  onHoverProvince,
  onBack,
  shouldReduceMotion = false,
}: {
  section: SectionId
  t: ReturnType<typeof useTranslations<"explore">>
  hoveredRegion: string | null
  hoveredProvince: string | null
  onHoverRegion: (id: string | null) => void
  onHoverProvince: (id: string | null) => void
  onBack: () => void
  shouldReduceMotion?: boolean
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

  const [tooltipCoords, setTooltipCoords] = useState<{ cx: number; cy: number } | null>(null)

  const handleHoverProvince = useCallback(
    (id: string | null, coords?: { cx: number; cy: number }) => {
      onHoverProvince(id)
      setTooltipCoords(id ? (coords ?? null) : null)
    },
    [onHoverProvince],
  )

  const tooltipRegionId = hoveredProvince ? provinceToRegion[hoveredProvince] : null
  const tooltipText = tooltipRegionId ? t(`region_${tooltipRegionId}`) : null

  const [vx, vy, vw, vh] = sectionViewBox[section].split(" ").map(Number)
  const tooltipStyle: React.CSSProperties = (() => {
    if (!tooltipCoords) {
      // Fallback: center-top (original position)
      return { left: "50%", top: "1rem", transform: "translateX(-50%)" }
    }
    const rawLeft = ((tooltipCoords.cx - vx) / vw) * 100
    const rawTop = ((tooltipCoords.cy - vy) / vh) * 100
    // Clamp: keep tooltip within container bounds (addresses review overflow concern)
    const clampedLeft = Math.max(10, Math.min(90, rawLeft))
    const clampedTop = Math.max(8, rawTop)
    return {
      left: `${clampedLeft}%`,
      top: `${clampedTop}%`,
      transform: "translateX(-50%) translateY(-120%)",
    }
  })()

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
      className="mx-auto max-w-6xl"
    >
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex min-h-11 cursor-pointer items-center gap-2 text-base font-medium text-muted-foreground transition-colors hover:text-emerald-bay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-bay"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-5 w-5"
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

      <h3 className="mb-6 text-2xl font-semibold text-foreground">{t(sectionLabelKey[section])}</h3>

      <div className="flex flex-col gap-8 md:flex-row md:gap-10 lg:gap-12">
        <div className="relative flex-shrink-0 md:sticky md:top-20 md:w-[280px] md:self-start lg:w-[380px]">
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
                  onHoverProvince={handleHoverProvince}
                />
              )
            })}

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

          <AnimatePresence>
            {tooltipText && (
              <motion.div
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: shouldReduceMotion ? 0 : 4 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.15 }}
                style={tooltipStyle}
                className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg bg-neutral-900/90 px-3 py-1.5 text-sm font-medium text-white shadow-lg"
              >
                {tooltipText}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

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
  onHoverProvince: (id: string | null, coords?: { cx: number; cy: number }) => void
}) {
  const handleMouseEnter = useCallback(
    (e: React.MouseEvent<SVGPathElement>) => {
      const bbox = (e.currentTarget as SVGGeometryElement).getBBox()
      // Guard: getBBox can return zero dimensions if element is clipped or not laid out
      const hasValidBox = bbox.width > 0 && bbox.height > 0
      const coords = hasValidBox
        ? { cx: bbox.x + bbox.width / 2, cy: bbox.y + bbox.height / 2 }
        : undefined
      onHoverProvince(id, coords)
      if (regionId) onHoverRegion(regionId)
    },
    [id, regionId, onHoverProvince, onHoverRegion],
  )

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
  const locale = useLocale()
  const pathname = usePathname()
  const thumb = regionSquareImages[region.id]
  const colors = regionColors[region.id] ?? defaultColor

  const trackRegionClick = (destination: "tours" | "blog") => {
    const attribution = readAttributionState()
    const snapshot = attribution?.lastTouch ?? attribution?.firstTouch
    trackLaunchEvent("cta_click", {
      locale,
      page_path: pathname,
      cta_surface: "explore_region",
      region_slug: region.id,
      destination_path: destination === "tours" ? region.href : `/blog?region=${region.id}`,
      destination_type: destination,
      ...(snapshot
        ? {
            attribution_source: snapshot.utmSource,
            attribution_medium: snapshot.utmMedium,
            attribution_campaign: snapshot.utmCampaign,
            attribution_referrer: snapshot.referrer,
          }
        : {}),
    })
  }

  const arrowIcon = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M3 10a.75.75 0 0 1 .75-.75h10.638l-3.96-3.96a.75.75 0 1 1 1.06-1.06l5.25 5.25a.75.75 0 0 1 0 1.06l-5.25 5.25a.75.75 0 1 1-1.06-1.06l3.96-3.96H3.75A.75.75 0 0 1 3 10Z"
        clipRule="evenodd"
      />
    </svg>
  )

  return (
    <div
      className={`group flex flex-col items-start gap-4 rounded-xl border p-4 transition-all duration-200 sm:flex-row sm:gap-5 sm:p-5 ${
        isHighlighted
          ? "border-emerald-bay/30 bg-emerald-bay/5 shadow-md scale-[1.03]"
          : "border-neutral-200 bg-background hover:border-emerald-bay/20 hover:bg-emerald-bay/5 hover:shadow-sm"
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
          className="h-20 w-20 flex-shrink-0 rounded-lg object-cover sm:h-[120px] sm:w-[120px]"
        />
      ) : (
        <div
          className="h-20 w-20 flex-shrink-0 rounded-lg sm:h-[120px] sm:w-[120px]"
          style={{ backgroundColor: colors.fill }}
        />
      )}
      <div className="min-w-0">
        <p className="text-base font-semibold text-foreground">{t(`region_${region.id}`)}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{t(`region_${region.id}_desc`)}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {t(`region_${region.id}_detail`)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link
            href={region.href}
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-bay"
            onClick={() => trackRegionClick("tours")}
          >
            {t("seeTours")}
            {arrowIcon}
          </Link>
          <Link
            href={`/blog?region=${region.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-bay"
            onClick={() => trackRegionClick("blog")}
          >
            {t("seeBlogPosts")}
            {arrowIcon}
          </Link>
        </div>
      </div>
    </div>
  )
}
