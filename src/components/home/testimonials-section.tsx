"use client"

import { format } from "date-fns"
import { useTranslations } from "next-intl"
import { AnimatedStars } from "@/components/animations/animated-stars"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { SectionHeader } from "@/components/shared/section-header"
import { PlatformBadge } from "@/components/shared/platform-badge"
import { Card, CardContent, CardFooter } from "@/components/ui/card"

interface ExternalReview {
  _id: string
  platform: string
  reviewerName: string | null
  reviewerLocation: string | null
  rating: number | null
  text: string | null
  reviewDate: string | null
  platformUrl: string
}

interface TestimonialsSectionProps {
  reviews: ExternalReview[]
}

export function TestimonialsSection({ reviews }: TestimonialsSectionProps) {
  const t = useTranslations("home")

  if (reviews.length === 0) return null

  const featured = reviews[0]

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader title={t("testimonialsTitle")} subtitle={t("testimonialsDescription")} />

        <div className="mt-14 grid gap-8 lg:grid-cols-5 lg:gap-12">
          {/* Featured testimonial — large pull-quote with decorative accent */}
          <StaggerChildren className="lg:col-span-3">
            <StaggerItem>
              <Card className="relative bg-warm-sand/50 border-0 shadow-none overflow-hidden">
                <span
                  className="pointer-events-none absolute -top-4 -left-2 select-none font-serif text-[10rem] leading-none text-emerald-bay/[0.06]"
                  aria-hidden="true"
                >
                  &ldquo;
                </span>
                <CardContent className="relative pt-8 pb-6 sm:px-10">
                  <AnimatedStars count={featured.rating ?? 0} />
                  <blockquote className="mt-6 text-xl leading-relaxed font-medium text-foreground sm:text-2xl">
                    &ldquo;{featured.text}&rdquo;
                  </blockquote>
                  <div className="mt-6">
                    <p className="font-semibold text-foreground">{featured.reviewerName}</p>
                    <p className="text-sm text-muted-foreground">{featured.reviewerLocation}</p>
                    <div className="mt-2 flex items-center gap-3">
                      <a
                        href={featured.platformUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition-opacity hover:opacity-80"
                      >
                        <PlatformBadge platform={featured.platform} />
                      </a>
                      {featured.reviewDate && (
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(featured.reviewDate), "MMM yyyy")}
                        </span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerChildren>

          {/* Supporting reviews — stacked */}
          <StaggerChildren className="flex flex-col gap-6 lg:col-span-2" staggerDelay={0.15}>
            {reviews.slice(1).map((review, idx) => (
              <StaggerItem key={review._id}>
                <Card className="bg-background border shadow-sm">
                  <CardContent className="pt-5 pb-4">
                    <AnimatedStars
                      count={review.rating ?? 0}
                      size="sm"
                      delay={0.3 + idx * 0.2}
                    />
                    <blockquote className="mt-3 text-sm leading-relaxed text-foreground">
                      &ldquo;{review.text}&rdquo;
                    </blockquote>
                  </CardContent>
                  <CardFooter className="pt-0">
                    <div className="flex items-center justify-between w-full">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {review.reviewerName}
                        </p>
                        <p className="text-xs text-muted-foreground">{review.reviewerLocation}</p>
                      </div>
                      <a
                        href={review.platformUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition-opacity hover:opacity-80"
                      >
                        <PlatformBadge platform={review.platform} />
                      </a>
                    </div>
                  </CardFooter>
                </Card>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </div>
    </section>
  )
}
