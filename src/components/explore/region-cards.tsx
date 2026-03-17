"use client"

import { useTranslations } from "next-intl"
import { Link } from "@/i18n/navigation"
import { northRegions, southRegions, type TourismRegion } from "@/data/regions"
import { MapPin } from "lucide-react"

function RegionCard({ region }: { region: TourismRegion }) {
  const t = useTranslations("explore")

  return (
    <Link
      href={region.href}
      className="group relative flex flex-col items-center gap-2 rounded-xl border border-neutral-200 bg-white p-4 text-center transition-colors hover:border-yellow-300 hover:bg-yellow-50"
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-yellow-50 text-red-600 transition-colors group-hover:bg-yellow-100">
        <MapPin className="size-5" />
      </div>
      <span className="text-sm font-semibold text-neutral-900">
        {t(`region_${region.id}`)}
      </span>
      <span className="line-clamp-2 text-xs text-neutral-500">
        {t(`region_${region.id}_desc`)}
      </span>
    </Link>
  )
}

export function RegionCards() {
  const t = useTranslations("explore")

  return (
    <div className="space-y-8 lg:hidden">
      {/* North */}
      <div>
        <h3 className="mb-3 text-base font-semibold uppercase tracking-wide text-neutral-500">
          {t("mapNorth")}
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {northRegions.map((region) => (
            <RegionCard key={region.id} region={region} />
          ))}
        </div>
      </div>

      {/* South */}
      <div>
        <h3 className="mb-3 text-base font-semibold uppercase tracking-wide text-neutral-500">
          {t("mapSouth")}
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {southRegions.map((region) => (
            <RegionCard key={region.id} region={region} />
          ))}
        </div>
      </div>
    </div>
  )
}
