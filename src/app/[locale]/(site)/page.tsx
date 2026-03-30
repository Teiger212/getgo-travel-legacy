import { ShieldCheck } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { AnimatedStars } from "@/components/animations/animated-stars"
import { Counter } from "@/components/animations/counter"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { HeroSection } from "@/components/hero/hero-section"
import { CtaSection } from "@/components/shared/cta-section"
import { SectionHeader } from "@/components/shared/section-header"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { getIcon } from "@/lib/icon-map"
import {
  buildJsonLdGraph,
  generateOrganizationJsonLd,
  generateWebSiteJsonLd,
} from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { FEATURED_TESTIMONIALS_QUERY, SITE_SETTINGS_QUERY } from "@/sanity/lib/queries"
import type { SanitySiteSettings, SanityTestimonial } from "@/sanity/types"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("homeTitle")
  const description = t("homeDescription")
  const canonical = locale === "en" ? BASE_URL : `${BASE_URL}/${locale}`
  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages("/"),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "GetGo Travel",
      locale: LOCALE_TO_BCP47[locale] ?? locale,
      type: "website",
      images: [
        {
          url: `${BASE_URL}/images/og-home.jpg`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

/** Extract numeric value, prefix, and suffix from stat strings like "15,000+", "4.9", "$2M" */
function parseStatValue(value: string): { number: number; prefix: string; suffix: string } | null {
  const match = value.match(/^([^0-9]*)([0-9,.]+)(.*)$/)
  if (!match) return null
  const num = Number.parseFloat(match[2].replace(/,/g, ""))
  if (Number.isNaN(num)) return null
  return { number: num, prefix: match[1], suffix: match[3] }
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("home")

  const [sanityTestimonials, siteSettings] = await Promise.all([
    sanityFetch<SanityTestimonial[]>({
      query: FEATURED_TESTIMONIALS_QUERY,
      params: { language: locale },
      tags: ["testimonial"],
    }),
    sanityFetch<SanitySiteSettings | null>({
      query: SITE_SETTINGS_QUERY,
      params: { language: locale },
      tags: ["siteSettings"],
    }),
  ])

  const testimonials = sanityTestimonials ?? []
  const usps = siteSettings?.usps ?? []
  const stats = siteSettings?.stats ?? []

  return (
    <main className="-mt-16">
      {/* Preload hero map image for LCP */}
      <link
        rel="preload"
        href="/images/hero/vietnam-map-labeled.webp"
        as="image"
        type="image/webp"
      />

      <JsonLdScript
        data={buildJsonLdGraph(
          generateOrganizationJsonLd({
            socialLinks:
              siteSettings?.socialLinks?.filter((l): l is typeof l & { url: string } => !!l.url) ??
              undefined,
            locale,
          }),
          generateWebSiteJsonLd(locale),
        )}
        scriptKey="graph"
      />

      {/* Hero Section */}
      <Suspense
        fallback={
          <section className="relative flex min-h-screen items-center justify-center bg-[#f5f0e8] -mt-16">
            <div className="text-center">
              <div className="mx-auto h-12 w-48 animate-pulse rounded bg-neutral-200" />
              <div className="mx-auto mt-4 h-6 w-64 animate-pulse rounded bg-neutral-200" />
            </div>
          </section>
        }
      >
        <HeroSection
          headline={siteSettings?.heroHeadline || undefined}
          subheadline={siteSettings?.heroSubheadline || undefined}
        />
      </Suspense>

      {/* Hero-to-content transition */}
      <div
        className="relative z-10 h-16 bg-gradient-to-b from-[#f5f0e8] to-background md:h-24"
        aria-hidden="true"
      />

      {/* Content sections with solid background to prevent mobile map bleed-through */}
      <div className="relative z-10 space-y-12 bg-background py-12 sm:space-y-16 sm:py-16">
        {/* Why Choose Us — 2-col layout with breathing room */}
        <section>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader title={t("whyChooseTitle")} subtitle={t("whyChooseDescription")} />
            <StaggerChildren
              staggerDelay={0.15}
              className="mt-12 grid gap-8 sm:grid-cols-2 lg:gap-x-16 lg:gap-y-12"
            >
              {usps.map((usp) => {
                const Icon = getIcon(usp.icon ?? "") || ShieldCheck
                return (
                  <StaggerItem
                    key={usp.title}
                    className="group flex cursor-default gap-5 rounded-xl p-3 -m-3 transition-colors duration-300 hover:bg-emerald-bay/[0.03]"
                  >
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-bay/10 transition-all duration-300 group-hover:bg-emerald-bay/20 group-hover:scale-110 group-hover:shadow-lg group-hover:shadow-emerald-bay/15">
                      <Icon className="size-6 text-emerald-bay" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-foreground transition-colors duration-300 group-hover:text-emerald-bay">
                        {usp.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {usp.description}
                      </p>
                    </div>
                  </StaggerItem>
                )
              })}
            </StaggerChildren>

            {/* Trust stats — animated counters */}
            <div className="mt-14 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 border-t border-emerald-bay/10 pt-10">
              {stats.map((stat, i) => {
                const parsed = parseStatValue(stat.value ?? "")
                return (
                  <div key={stat.label} className="flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold tracking-tight text-emerald-bay sm:text-3xl">
                      {parsed ? (
                        <Counter
                          target={parsed.number}
                          prefix={parsed.prefix}
                          suffix={parsed.suffix}
                          duration={1.8}
                          delay={i * 0.15}
                        />
                      ) : (
                        stat.value
                      )}
                    </span>
                    <span className="text-sm text-muted-foreground">{stat.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Testimonials — featured pull-quote + supporting cards */}
        <section>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader title={t("testimonialsTitle")} subtitle={t("testimonialsDescription")} />

            {testimonials.length > 0 && (
              <div className="mt-14 grid gap-8 lg:grid-cols-5 lg:gap-12">
                {/* Featured testimonial — large pull-quote with decorative accent */}
                <StaggerChildren className="lg:col-span-3">
                  <StaggerItem>
                    <Card className="relative bg-warm-sand/50 border-0 shadow-none overflow-hidden">
                      {/* Decorative pull-quote mark */}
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
                          <p className="text-sm text-muted-foreground">
                            {testimonials[0].location}
                          </p>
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
                            <p className="text-sm font-semibold text-foreground">
                              {testimonial.name}
                            </p>
                            <p className="text-xs text-muted-foreground">{testimonial.location}</p>
                          </div>
                        </CardFooter>
                      </Card>
                    </StaggerItem>
                  ))}
                </StaggerChildren>
              </div>
            )}
          </div>
        </section>

        {/* CTA Section — warm accent background */}
        <CtaSection
          title={t("ctaTitle")}
          subtitle={t("ctaDescription")}
          primaryLabel={t("exploreCruises")}
          primaryHref="/cruises"
          secondaryLabel={t("watchOurStory")}
          secondaryHref="/about"
          className="bg-gradient-to-b from-warm-sand/30 via-warm-sand/50 to-warm-sand/30"
        />
      </div>
    </main>
  )
}
