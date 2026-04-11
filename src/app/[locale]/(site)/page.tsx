import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { DecisionShortcuts } from "@/components/conversion/decision-shortcuts"
import { HeroSection } from "@/components/hero/hero-section"
import { HomeCta } from "@/components/home/home-cta"
import { TestimonialsSection } from "@/components/home/testimonials-section"
import { WhyChooseSection } from "@/components/home/why-choose-section"
import { getBrandName } from "@/lib/brand"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import {
  buildJsonLdGraph,
  generateOrganizationJsonLd,
  generateWebSiteJsonLd,
} from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { FEATURED_EXTERNAL_REVIEWS_QUERY, SITE_SETTINGS_QUERY } from "@/sanity/lib/queries"
import type { SanityExternalReview, SanitySiteSettings } from "@/sanity/types"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const [t, brandName] = await Promise.all([getTranslations("metadata"), getBrandName()])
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
      siteName: brandName,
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

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [externalReviews, siteSettings] = await Promise.all([
    sanityFetch<SanityExternalReview[]>({
      query: FEATURED_EXTERNAL_REVIEWS_QUERY,
      tags: ["externalReview"],
    }),
    sanityFetch<SanitySiteSettings | null>({
      query: SITE_SETTINGS_QUERY,
      params: { language: locale },
      tags: ["siteSettings"],
    }),
  ])

  const reviews = externalReviews ?? []
  const usps = siteSettings?.usps ?? []
  const stats = siteSettings?.stats ?? []
  const brandName = await getBrandName()

  return (
    <main className="-mt-16">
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
            ratingValue: siteSettings?.ratingValue,
            ratingCount: siteSettings?.ratingCount,
            bestRating: siteSettings?.bestRating,
            brandName,
          }),
          generateWebSiteJsonLd(locale, brandName),
        )}
        scriptKey="graph"
      />

      <Suspense
        fallback={
          <section className="relative flex min-h-screen items-center justify-center bg-parchment -mt-16">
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
        className="relative z-10 h-16 bg-gradient-to-b from-parchment to-background md:h-24"
        aria-hidden="true"
      />

      <DecisionShortcuts />

      <div className="relative z-10 space-y-12 bg-background py-12 sm:space-y-16 sm:py-16">
        <WhyChooseSection usps={usps} stats={stats} />
        <TestimonialsSection reviews={reviews} />
        <HomeCta />
      </div>
    </main>
  )
}
