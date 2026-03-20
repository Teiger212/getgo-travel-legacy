"use client"

import vietnamMap from "@svg-maps/vietnam"
import { useTranslations } from "next-intl"
import { useCallback, useMemo, useState } from "react"
import { provinceToRegion, tourismRegions } from "@/data/regions"
import { useRouter } from "@/i18n/navigation"

/** Province IDs that belong to the northern half (Hue and above) */
const northProvinces = new Set([
  "hagiang",
  "caobang",
  "laocai",
  "backan",
  "laichau",
  "tuyenquang",
  "langson",
  "yenbai",
  "dienbien",
  "thainguyen",
  "bacgiang",
  "vinhphuc",
  "phutho",
  "sonla",
  "quangninh",
  "bacninh",
  "hanoi",
  "haiduong",
  "haiphong",
  "hungyen",
  "hoabinh",
  "hanam",
  "thaibinh",
  "namdinh",
  "ninhbinh",
  "thanhhoa",
  "nghean",
  "hatinh",
  "quangbinh",
  "quangtri",
  "tthue",
])

/** Islands to exclude entirely */
const excluded = new Set(["hoangsa", "truongsa"])

type SvgLocation = { id: string; name: string; path: string }

interface VietnamMapProps {
  className?: string
}

export function VietnamMap({ className }: VietnamMapProps) {
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null)
  const router = useRouter()
  const t = useTranslations("explore")

  const locations = useMemo(
    () => (vietnamMap.locations as SvgLocation[]).filter((l) => !excluded.has(l.id)),
    [],
  )

  const northLocations = useMemo(
    () => locations.filter((l) => northProvinces.has(l.id)),
    [locations],
  )
  const southLocations = useMemo(
    () => locations.filter((l) => !northProvinces.has(l.id)),
    [locations],
  )

  const handleClick = useCallback(
    (provinceId: string) => {
      const regionId = provinceToRegion[provinceId]
      if (!regionId) return
      const region = tourismRegions.find((r) => r.id === regionId)
      if (region) router.push(region.href)
    },
    [router],
  )

  const getFill = (provinceId: string) => {
    const regionId = provinceToRegion[provinceId]
    if (!regionId) return "#FEF3C7" // unassigned provinces — warm sand

    if (hoveredRegion === regionId) return "#FACC15" // golden yellow on hover
    if (regionId === "halong") return "#FDE047" // bright gold for Ha Long
    return "#FEF9C3" // soft yellow default
  }

  const getRegionName = (provinceId: string) => {
    const regionId = provinceToRegion[provinceId]
    if (!regionId) return null
    return t(`region_${regionId}`)
  }

  const renderPath = (location: SvgLocation) => {
    const regionId = provinceToRegion[location.id]
    return (
      <path
        key={location.id}
        d={location.path}
        fill={getFill(location.id)}
        stroke="#DC2626"
        strokeWidth="1"
        className={
          regionId ? "cursor-pointer transition-colors duration-200" : "pointer-events-none"
        }
        onMouseEnter={() => {
          if (regionId) setHoveredRegion(regionId)
        }}
        onMouseLeave={() => setHoveredRegion(null)}
        onClick={() => handleClick(location.id)}
        role={regionId ? "button" : undefined}
        aria-label={regionId ? (getRegionName(location.id) ?? undefined) : undefined}
        tabIndex={regionId ? 0 : undefined}
        onKeyDown={(e) => {
          if (regionId && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault()
            handleClick(location.id)
          }
        }}
      >
        <title>{location.name}</title>
      </path>
    )
  }

  return (
    <div className={className}>
      <div className="mx-auto flex max-w-5xl items-start justify-center gap-10">
        {/* North Vietnam */}
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <h3 className="mb-4 text-base font-semibold uppercase tracking-wide text-neutral-500">
            {t("mapNorth")}
          </h3>
          <svg
            viewBox="-10 -10 335 427"
            aria-label={t("mapNorthLabel")}
            role="img"
            className="h-auto w-full"
          >
            {northLocations.map(renderPath)}
          </svg>
        </div>

        {/* South Vietnam */}
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <h3 className="mb-4 text-base font-semibold uppercase tracking-wide text-neutral-500">
            {t("mapSouth")}
          </h3>
          <svg
            viewBox="77 384 313 426"
            aria-label={t("mapSouthLabel")}
            role="img"
            className="h-auto w-full"
          >
            {southLocations.map(renderPath)}
          </svg>
        </div>
      </div>

      {/* Tooltip showing hovered region name */}
      {hoveredRegion && (
        <div className="mt-3 text-center">
          <span className="rounded-full bg-yellow-50 px-4 py-1.5 text-sm font-medium text-red-700">
            {t(`region_${hoveredRegion}`)}
          </span>
        </div>
      )}
    </div>
  )
}
