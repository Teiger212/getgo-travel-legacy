import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { HeroSection } from "@/components/hero/hero-section"
import { DestinationsSection } from "@/components/home/destinations-section"
import { ExperiencesSection, type ExperienceTab } from "@/components/home/experiences-section"
import { GuidesTeaser, type TeaserGuide } from "@/components/home/guides-teaser"
import { HomeCta } from "@/components/home/home-cta"
import { JourneyCta } from "@/components/home/journey-cta"
import { StatsStrip } from "@/components/home/stats-strip"
import { TestimonialsSection } from "@/components/home/testimonials-section"
import { WhyChooseSection } from "@/components/home/why-choose-section"
import { BASE_URL, BRAND_EMAIL, BRAND_NAME, toBcp47 } from "@/lib/constants"
import { FALLBACK_PHONE, phoneDigits } from "@/lib/contact"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { mapCruiseToCard, mapTourToCard } from "@/lib/sanity-mappers"
import {
  buildJsonLdGraph,
  generateOrganizationJsonLd,
  generateWebSiteJsonLd,
} from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import {
  FEATURED_EXTERNAL_REVIEWS_QUERY,
  GUIDES_QUERY,
  HOME_CRUISES_QUERY,
  HOME_TOURS_BY_TYPE_QUERY,
  SITE_SETTINGS_QUERY,
} from "@/sanity/lib/queries"
import type {
  SanityCruise,
  SanityExternalReview,
  SanitySiteSettings,
  SanityTour,
} from "@/sanity/types"

// Homepage experience tabs map to tour.tourType facets; cruises get their own query.
const TOUR_TABS = [
  { key: "private", labelKey: "tabPrivateTours", tourType: "private" },
  { key: "smallGroup", labelKey: "tabSmallGroup", tourType: "group" },
  { key: "family", labelKey: "tabFamily", tourType: "family" },
  { key: "luxury", labelKey: "tabLuxury", tourType: "luxury" },
  { key: "adventure", labelKey: "tabAdventure", tourType: "adventure" },
  { key: "culture", labelKey: "tabCulture", tourType: "cultural" },
] as const

interface SanityGuideListResult {
  _id: string
  slug: string | null
  title: string | null
  excerpt: string | null
  mainImage: { alt?: string | null; asset?: unknown } | null
  mainImageLqip: string | null
}

export const revalidate = 14400 // 4 hours

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const brandName = BRAND_NAME
  const title = t("homeTitle")
  const description = t("homeDescription", { brandName })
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
      locale: toBcp47(locale),
      type: "website",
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

  const [externalReviews, siteSettings, homeCruises, sanityGuides, ...homeTourLists] =
    await Promise.all([
      sanityFetch<SanityExternalReview[]>({
        query: FEATURED_EXTERNAL_REVIEWS_QUERY,
        tags: ["externalReview"],
      }),
      sanityFetch<SanitySiteSettings | null>({
        query: SITE_SETTINGS_QUERY,
        params: { language: locale },
        tags: ["siteSettings"],
      }),
      sanityFetch<SanityCruise[]>({
        query: HOME_CRUISES_QUERY,
        params: { language: locale },
        tags: ["cruise"],
      }),
      sanityFetch<SanityGuideListResult[]>({
        query: GUIDES_QUERY,
        params: { language: locale },
        tags: ["guide"],
      }),
      ...TOUR_TABS.map((tab) =>
        sanityFetch<SanityTour[]>({
          query: HOME_TOURS_BY_TYPE_QUERY,
          params: { language: locale, tourType: tab.tourType },
          tags: ["tour"],
        }),
      ),
    ])

  const th = await getTranslations("home")
  const reviews = externalReviews ?? []
  const usps = siteSettings?.usps ?? []
  const stats = siteSettings?.stats ?? []
  const brandName = BRAND_NAME
  const whatsappUrl = `https://wa.me/${phoneDigits(siteSettings?.contactPhone || FALLBACK_PHONE)}`

  const teaserGuides: TeaserGuide[] = ((sanityGuides as SanityGuideListResult[] | null) ?? [])
    .filter((g): g is SanityGuideListResult & { slug: string } => Boolean(g.slug))
    .slice(0, 3)
    .map((g) => ({
      _id: g._id,
      slug: g.slug,
      title: g.title,
      excerpt: g.excerpt,
      imageUrl: g.mainImage?.asset
        ? urlFor(g.mainImage as Parameters<typeof urlFor>[0])
            .width(640)
            .height(360)
            .auto("format")
            .quality(80)
            .url()
        : null,
      imageLqip: g.mainImageLqip,
      imageAlt: g.mainImage?.alt ?? null,
    }))

  // D3: homepage cards are inquiry-only — zeroed price renders the
  // "Inquire for pricing" label and routes to /contact with prefill.
  const experienceTabs: ExperienceTab[] = [
    {
      key: "cruises",
      labelKey: "tabCruises",
      href: "/cruises",
      items: (homeCruises ?? []).map((cruise) => ({ ...mapCruiseToCard(cruise), price: 0 })),
    },
    ...TOUR_TABS.map((tab, i) => ({
      key: tab.key,
      labelKey: tab.labelKey,
      href: "/tours",
      items: ((homeTourLists[i] as SanityTour[] | null) ?? []).map((tour) => ({
        ...mapTourToCard(tour),
        price: 0,
      })),
    })),
  ]

  return (
    <main>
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
            email: BRAND_EMAIL,
          }),
          generateWebSiteJsonLd(locale, brandName),
        )}
        scriptKey="graph"
      />

      <HeroSection />

      <StatsStrip stats={stats} />

      <div className="relative z-10 space-y-12 bg-background py-12 sm:space-y-16 sm:py-16">
        <DestinationsSection />
        <ExperiencesSection tabs={experienceTabs} />
        <WhyChooseSection
          usps={usps}
          imageUrl={
            siteSettings?.aboutImage
              ? urlFor(siteSettings.aboutImage)
                  .width(960)
                  .height(720)
                  .auto("format")
                  .quality(80)
                  .url()
              : undefined
          }
          imageLqip={(siteSettings?.aboutLqip as string | undefined) ?? undefined}
          imageAlt={th("teamPhotoAlt", { brandName })}
        />
        <JourneyCta />
        <TestimonialsSection reviews={reviews} />
        <GuidesTeaser guides={teaserGuides} />
        <HomeCta whatsappUrl={whatsappUrl} />
      </div>
    </main>
  )
}
