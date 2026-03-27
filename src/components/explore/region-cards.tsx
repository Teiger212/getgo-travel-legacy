"use client"

import { MapPin } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { regionSquareImages } from "@/data/map-manifest"
import { centralRegions, northRegions, southRegions, type TourismRegion } from "@/data/regions"
import { Link } from "@/i18n/navigation"

function RegionCard({ region }: { region: TourismRegion }) {
  const t = useTranslations("explore")
  const thumb = regionSquareImages[region.id]

  if (thumb) {
    return (
      <Link href={region.href} className="group relative overflow-hidden rounded-xl">
        <div className="relative aspect-square overflow-hidden">
          <Image
            src={thumb.src}
            alt={t(`region_${region.id}`)}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            placeholder="blur"
            blurDataURL={thumb.lqip}
            sizes="(max-width: 640px) 50vw, 33vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-3">
          <h4 className="text-sm font-bold text-white drop-shadow-sm">
            {t(`region_${region.id}`)}
          </h4>
          <p className="mt-0.5 line-clamp-1 text-xs text-white/80 drop-shadow-sm">
            {t(`region_${region.id}_desc`)}
          </p>
        </div>
      </Link>
    )
  }

  // Fallback: plain card without AI image
  return (
    <Link
      href={region.href}
      className="group relative flex flex-col items-center gap-2 rounded-xl border border-neutral-200 bg-background p-4 text-center transition-colors hover:border-jade-mist hover:bg-jade-mist/10"
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-emerald-bay/10 text-emerald-bay transition-colors group-hover:bg-emerald-bay/20">
        <MapPin className="size-5" />
      </div>
      <span className="text-sm font-semibold text-neutral-900">{t(`region_${region.id}`)}</span>
      <span className="line-clamp-2 text-xs text-neutral-500">{t(`region_${region.id}_desc`)}</span>
    </Link>
  )
}

function RegionSection({ label, regions }: { label: string; regions: TourismRegion[] }) {
  return (
    <div>
      <h3 className="mb-5 text-xs font-semibold uppercase tracking-widest text-neutral-400">
        {label}
      </h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {regions.map((region) => (
          <RegionCard key={region.id} region={region} />
        ))}
      </div>
    </div>
  )
}

export function RegionCards() {
  const t = useTranslations("explore")

  return (
    <div className="space-y-10 lg:hidden">
      <RegionSection label={t("mapNorth")} regions={northRegions} />
      <RegionSection label={t("mapCentral")} regions={centralRegions} />
      <RegionSection label={t("mapSouth")} regions={southRegions} />
    </div>
  )
}
