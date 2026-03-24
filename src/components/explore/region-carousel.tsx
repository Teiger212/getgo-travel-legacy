"use client"

import useEmblaCarousel from "embla-carousel-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useState } from "react"
import { regionSquareImages } from "@/data/map-manifest"
import { tourismRegions } from "@/data/regions"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

export function RegionCarousel() {
  const t = useTranslations("explore")
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    dragFree: false,
  })
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([])

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelectedIndex(emblaApi.selectedScrollSnap())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    setScrollSnaps(emblaApi.scrollSnapList())
    onSelect()
    emblaApi.on("select", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
    }
  }, [emblaApi, onSelect])

  const scrollTo = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index)
    },
    [emblaApi],
  )

  // Only include regions that have square images
  const regionsWithImages = tourismRegions.filter((region) => regionSquareImages[region.id])

  return (
    <div className="lg:hidden">
      <div
        role="region"
        aria-label={t("regionsCarouselLabel")}
        className="overflow-hidden"
        ref={emblaRef}
      >
        <div className="flex gap-4 pl-1">
          {regionsWithImages.map((region) => {
            const thumb = regionSquareImages[region.id]
            return (
              <Link
                key={region.id}
                href={region.href}
                className="relative flex-[0_0_72vw] sm:flex-[0_0_320px] overflow-hidden rounded-xl"
              >
                <div className="relative aspect-[3/2] overflow-hidden rounded-xl">
                  <Image
                    src={thumb.src}
                    alt={t(`region_${region.id}`)}
                    fill
                    className="object-cover"
                    placeholder="blur"
                    blurDataURL={thumb.lqip}
                    sizes="(max-width: 640px) 72vw, 320px"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h4 className="text-base font-bold text-white drop-shadow-sm">
                      {t(`region_${region.id}`)}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-sm text-white/80 drop-shadow-sm">
                      {t(`region_${region.id}_desc`)}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-white/90">
                      {t("seeTours")} →
                    </span>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Dot pagination */}
      {scrollSnaps.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-1">
          {scrollSnaps.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              onClick={() => scrollTo(index)}
              className={cn(
                "rounded-full transition-all duration-200",
                index === selectedIndex
                  ? "size-3 bg-emerald-bay"
                  : "size-2 bg-neutral-300 hover:bg-neutral-400",
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}
