"use client"

import { useTranslations } from "next-intl"
import { AnimatedStars } from "@/components/animations/animated-stars"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { SectionHeader } from "@/components/shared/section-header"
import { Card, CardContent, CardFooter } from "@/components/ui/card"

interface Testimonial {
  name?: string | null
  text?: string | null
  location?: string | null
  rating?: number | null
}

interface TestimonialsSectionProps {
  testimonials: Testimonial[]
}

export function TestimonialsSection({ testimonials }: TestimonialsSectionProps) {
  const t = useTranslations("home")

  if (testimonials.length === 0) return null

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
                  <AnimatedStars count={testimonials[0].rating ?? 0} />
                  <blockquote className="mt-6 text-xl leading-relaxed font-medium text-foreground sm:text-2xl">
                    &ldquo;{testimonials[0].text}&rdquo;
                  </blockquote>
                  <div className="mt-6">
                    <p className="font-semibold text-foreground">{testimonials[0].name}</p>
                    <p className="text-sm text-muted-foreground">{testimonials[0].location}</p>
                  </div>
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerChildren>

          {/* Supporting testimonials — stacked */}
          <StaggerChildren className="flex flex-col gap-6 lg:col-span-2" staggerDelay={0.15}>
            {testimonials.slice(1).map((testimonial, idx) => (
              <StaggerItem key={testimonial.name}>
                <Card className="bg-background border shadow-sm">
                  <CardContent className="pt-5 pb-4">
                    <AnimatedStars
                      count={testimonial.rating ?? 0}
                      size="sm"
                      delay={0.3 + idx * 0.2}
                    />
                    <blockquote className="mt-3 text-sm leading-relaxed text-foreground">
                      &ldquo;{testimonial.text}&rdquo;
                    </blockquote>
                  </CardContent>
                  <CardFooter className="pt-0">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{testimonial.name}</p>
                      <p className="text-xs text-muted-foreground">{testimonial.location}</p>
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
