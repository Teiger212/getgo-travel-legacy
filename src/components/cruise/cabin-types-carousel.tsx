"use client"

import useEmblaCarousel from "embla-carousel-react"
import { BedDouble, ChevronLeft, ChevronRight, DoorOpen, Eye, Ruler } from "lucide-react"
import Image from "next/image"
import { useCallback, useEffect, useState } from "react"
import { PriceDisplay } from "@/components/shared/price-display"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { urlFor } from "@/sanity/lib/image"
import type { SanityCruise } from "@/sanity/types"

type Cabin = NonNullable<SanityCruise["cabinTypes"]>[number]
type CabinStat = { icon: typeof Ruler; label: string }

function buildCabinStats(cabin: Cabin): CabinStat[] {
  const stats: CabinStat[] = []
  if (cabin.size) stats.push({ icon: Ruler, label: cabin.size })
  if (cabin.bedType) stats.push({ icon: BedDouble, label: cabin.bedType })
  if (cabin.viewType) stats.push({ icon: Eye, label: cabin.viewType })
  if (cabin.hasBalcony) stats.push({ icon: DoorOpen, label: "Private balcony" })
  return stats
}

const SPEC_RESTATING_RE =
  /\b(balcony|terrace|sea view|ocean view|bay view|garden view|panoramic view|double|twin|king bed|queen bed)\b/i

function shouldShowDescription(cabin: Cabin, statCount: number): boolean {
  const d = cabin.description?.trim()
  if (!d) return false
  if (d.length >= 120) return true
  if (statCount === 0) return true
  return !SPEC_RESTATING_RE.test(d)
}

type CabinTypesCarouselProps = {
  cabinTypes: NonNullable<SanityCruise["cabinTypes"]>
  heading: string
  fromLabel: string
  perGuestLabel: string
  photoLabel: string
  carouselLabel: string
  previousLabel: string
  nextLabel: string
  /** Pre-resolved per-cabin labels: server must interpolate {number} via t("cabinGoToLabel", { number: i + 1 }). */
  goToLabels: string[]
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    if (typeof window === "undefined") return
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReduced(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])
  return reduced
}

export function CabinTypesCarousel({
  cabinTypes,
  heading,
  fromLabel,
  perGuestLabel,
  photoLabel,
  carouselLabel,
  previousLabel,
  nextLabel,
  goToLabels,
}: CabinTypesCarouselProps) {
  const reducedMotion = usePrefersReducedMotion()
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    loop: false,
    duration: reducedMotion ? 0 : 25,
  })
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelectedIndex(emblaApi.selectedScrollSnap())
    setCanPrev(emblaApi.canScrollPrev())
    setCanNext(emblaApi.canScrollNext())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on("select", onSelect)
    emblaApi.on("reInit", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
      emblaApi.off("reInit", onSelect)
    }
  }, [emblaApi, onSelect])

  if (cabinTypes.length === 0) return null
  const isSingle = cabinTypes.length === 1

  return (
    <section aria-labelledby="cabin-types-heading">
      <h2
        id="cabin-types-heading"
        className="text-2xl font-semibold tracking-tight text-foreground"
      >
        {heading}
      </h2>

      <div className="relative mt-6">
        <div
          ref={emblaRef}
          role="region"
          aria-roledescription="carousel"
          aria-label={carouselLabel}
          className="cursor-grab overflow-hidden active:cursor-grabbing"
        >
          <div className="flex">
            {cabinTypes.map((cabin, i) => {
              const stats = buildCabinStats(cabin)
              const showDescription = shouldShowDescription(cabin, stats.length)
              const image = "image" in cabin ? cabin.image : null
              const key = `${cabin.slug?.current ?? "cabin"}-${i}`
              const lqip =
                "imageLqip" in cabin && typeof cabin.imageLqip === "string"
                  ? (cabin.imageLqip as string)
                  : null
              return (
                <div
                  key={key}
                  className="min-w-0 flex-[0_0_100%]"
                  role="group"
                  aria-roledescription="slide"
                  aria-label={cabin.name ?? `Cabin ${i + 1}`}
                >
                  <article className="flex flex-col gap-4">
                    {image ? (
                      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-neutral-100">
                        <Image
                          src={urlFor(image)
                            .width(1280)
                            .height(720)
                            .auto("format")
                            .quality(80)
                            .url()}
                          alt={cabin.name ?? ""}
                          fill
                          className="object-cover"
                          sizes="(max-width: 1024px) 100vw, 700px"
                          {...(lqip ? { placeholder: "blur" as const, blurDataURL: lqip } : {})}
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-neutral-100 text-sm text-neutral-400">
                        {cabin.name} {photoLabel}
                      </div>
                    )}

                    <h3 className="text-xl font-semibold leading-tight text-foreground">
                      {cabin.name}
                    </h3>

                    {stats.length > 0 && (
                      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-foreground">
                        {stats.map((stat) => {
                          const Icon = stat.icon
                          return (
                            <li key={stat.label} className="flex items-center gap-1.5">
                              <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                              <span>{stat.label}</span>
                            </li>
                          )
                        })}
                      </ul>
                    )}

                    {showDescription && (
                      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                        {cabin.description}
                      </p>
                    )}

                    {cabin.amenities && cabin.amenities.length > 0 && (
                      <ul className="flex flex-wrap gap-2">
                        {cabin.amenities.map((amenity, ai) => (
                          <li key={`${amenity}-${ai}`}>
                            <Badge variant="outline" className="text-xs">
                              {amenity}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    )}

                    {(cabin.price ?? 0) > 0 && (
                      <PriceDisplay
                        price={cabin.price ?? 0}
                        prefix={fromLabel}
                        suffix={perGuestLabel}
                        size="sm"
                      />
                    )}
                  </article>
                </div>
              )
            })}
          </div>
        </div>

        {!isSingle && (
          <div className="pointer-events-none absolute inset-x-0 top-0 hidden aspect-video sm:block">
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              disabled={!canPrev}
              aria-label={previousLabel}
              className="pointer-events-auto absolute left-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-neutral-200 bg-white/90 text-foreground shadow-sm backdrop-blur transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              disabled={!canNext}
              aria-label={nextLabel}
              className="pointer-events-auto absolute right-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-neutral-200 bg-white/90 text-foreground shadow-sm backdrop-blur transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {!isSingle && (
        <div className="mt-4 flex items-center justify-center gap-1">
          {cabinTypes.map((cabin, index) => {
            const isActive = index === selectedIndex
            return (
              <button
                key={`dot-${cabin.slug?.current ?? "cabin"}-${index}`}
                type="button"
                aria-label={goToLabels[index] ?? `Cabin ${index + 1}`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => emblaApi?.scrollTo(index)}
                className="flex size-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <span
                  className={cn(
                    "block rounded-full transition-all duration-200",
                    isActive
                      ? "size-2.5 bg-primary"
                      : "size-1.5 bg-neutral-300 hover:bg-neutral-400",
                  )}
                />
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
