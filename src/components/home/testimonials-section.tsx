"use client"

import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import Image from "next/image"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useEffect, useState } from "react"
import { AnimatedStars } from "@/components/animations/animated-stars"
import { PlatformBadge } from "@/components/shared/platform-badge"
import { SectionHeader } from "@/components/shared/section-header"
import { cn } from "@/lib/utils"
import type { SanityExternalReview } from "@/sanity/types"

interface TestimonialsSectionProps {
  reviews: SanityExternalReview[]
}

const arrowCls =
  "absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-foreground shadow-md transition-colors hover:bg-white disabled:cursor-default disabled:opacity-40 sm:flex"

export function TestimonialsSection({ reviews }: TestimonialsSectionProps) {
  const t = useTranslations("home")
  const locale = useLocale()

  const [emblaRef, emblaApi] = useEmblaCarousel({ align: "start" })
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([])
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
    setScrollSnaps(emblaApi.scrollSnapList())
    onSelect()
    emblaApi.on("select", onSelect)
    emblaApi.on("reInit", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
      emblaApi.off("reInit", onSelect)
    }
  }, [emblaApi, onSelect])

  if (reviews.length === 0) return null

  return (
    <section data-testid="testimonials-section">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          centered
          title={t("testimonialsTitle")}
          subtitle={t("testimonialsDescription")}
        />
      </div>

      <div className="relative mt-10 overflow-hidden bg-muted sm:mt-8">
        <Image
          src="/images/review-background.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-midnight-karst/20" aria-hidden="true" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="relative">
            <button
              type="button"
              className={cn(arrowCls, "-left-2 lg:-left-5")}
              onClick={() => emblaApi?.scrollPrev()}
              disabled={!canPrev}
              aria-label={t("previousReviews")}
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>

            <div ref={emblaRef} className="cursor-grab overflow-hidden active:cursor-grabbing">
              <div className="-mx-2 flex items-stretch sm:-mx-3">
                {reviews.map((review) => (
                  <div
                    key={review._id}
                    className="min-w-0 flex-[0_0_85%] px-2 sm:flex-[0_0_50%] sm:px-3 lg:flex-[0_0_33.333%] xl:flex-[0_0_25%]"
                  >
                    <figure className="flex h-full flex-col rounded-xl bg-card p-5 shadow-xl sm:rounded-2xl sm:p-6">
                      <AnimatedStars count={review.rating ?? 0} size="sm" />
                      <blockquote className="mt-4 line-clamp-6 flex-1 text-sm leading-relaxed text-foreground sm:text-base">
                        &ldquo;{review.text}&rdquo;
                      </blockquote>
                      <figcaption className="mt-5">
                        <p className="font-semibold text-foreground">{review.reviewerName}</p>
                        {review.reviewDate && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {new Intl.DateTimeFormat(locale, {
                              month: "short",
                              year: "numeric",
                            }).format(new Date(review.reviewDate))}
                          </p>
                        )}
                        <a
                          href={review.platformUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex transition-opacity hover:opacity-70"
                        >
                          <PlatformBadge platform={review.platform} />
                        </a>
                      </figcaption>
                    </figure>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              className={cn(arrowCls, "-right-2 lg:-right-5")}
              onClick={() => emblaApi?.scrollNext()}
              disabled={!canNext}
              aria-label={t("nextReviews")}
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>

          {scrollSnaps.length > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {scrollSnaps.map((snap, i) => (
                <button
                  key={snap}
                  type="button"
                  onClick={() => emblaApi?.scrollTo(i)}
                  aria-label={`${i + 1}`}
                  className={cn(
                    "size-2 cursor-pointer rounded-full transition-colors",
                    i === selectedIndex ? "bg-white" : "bg-white/50 hover:bg-white/75",
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
