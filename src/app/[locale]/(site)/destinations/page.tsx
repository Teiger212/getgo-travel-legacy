import type { Metadata } from "next"
import { Link } from "@/i18n/navigation"
import {
  Waves,
  Mountain,
  Fish,
  TreePalm,
  Globe,
  Camera,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { sanityFetch } from "@/sanity/lib/fetch"
import {
  DESTINATION_HIGHLIGHTS_QUERY,
  SEASONAL_CARDS_QUERY,
} from "@/sanity/lib/queries"
import type {
  SanityDestinationHighlight,
  SanitySeasonalCard,
} from "@/sanity/types"
import { getIcon } from "@/lib/icon-map"
import { setRequestLocale } from "next-intl/server"
import { getTranslations } from "next-intl/server"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { JsonLd } from "@/components/json-ld"
import { generateTouristDestinationJsonLd } from "@/lib/structured-data"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { FadeIn, StaggerChildren, StaggerItem } from "@/components/animations"

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("destinationsTitle")
  const description = t("destinationsDescription")
  const path = "/destinations"
  const canonical =
    locale === "en"
      ? `https://getgotravel.com.vn${path}`
      : `https://getgotravel.com.vn/${locale}${path}`

  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages(path),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "GetGo Travel",
      locale,
      type: "website",
      images: [{ url: "/images/og-destinations.jpg", width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

const fallbackHighlights = [
  {
    icon: Mountain,
    title: "1,969 Limestone Islands",
    description:
      "Towering karst formations sculpted by 500 million years of geology. Each island has its own shape, name, and legend told by local fishermen.",
  },
  {
    icon: Waves,
    title: "Emerald Waters",
    description:
      "The bay's distinctive green color comes from a mix of limestone minerals and lush vegetation. The water is warm year-round and perfect for swimming and kayaking.",
  },
  {
    icon: Fish,
    title: "Floating Fishing Villages",
    description:
      "Visit communities that have called the bay home for generations. Families live, work, and raise children on the water — a way of life found nowhere else.",
  },
  {
    icon: TreePalm,
    title: "Hidden Beaches & Lagoons",
    description:
      "Tucked behind towering cliffs, secluded beaches and turquoise lagoons await. Accessible only by kayak or small bamboo boat, they feel like your own private paradise.",
  },
  {
    icon: Globe,
    title: "UNESCO World Heritage Site",
    description:
      "Designated in 1994 for its outstanding natural beauty and geological significance. One of Vietnam's most treasured national landscapes.",
  },
  {
    icon: Camera,
    title: "Spectacular Caves",
    description:
      "Sung Sot (Surprise) Cave, Thien Cung (Heavenly Palace) Cave, and dozens more. Millions of years of erosion have created chambers of staggering scale and beauty.",
  },
]

const fallbackSeasons = [
  {
    title: "October - December",
    description:
      "Our top pick. Cool, dry weather with clear skies. Temperatures between 20-25 degrees Celsius. The bay is at its most photogenic.",
  },
  {
    title: "March - May",
    description:
      "Warm and pleasant with calm seas. Ideal for swimming and kayaking. Slightly more humid but fewer crowds than peak season.",
  },
  {
    title: "June - September",
    description:
      "Hot summer with occasional rain showers and dramatic skies. Lowest prices and fewest crowds. Swimming is at its best.",
  },
  {
    title: "January - February",
    description:
      "Cool and misty — the bay takes on a mysterious, ethereal quality. Temperatures around 15-18 degrees Celsius. Pack layers.",
  },
]

export default async function DestinationsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("destinations")
  const nt = await getTranslations("nav")

  const [sanityHighlights, sanitySeasons] = await Promise.all([
    sanityFetch<SanityDestinationHighlight[]>({
      query: DESTINATION_HIGHLIGHTS_QUERY,
      params: { language: locale },
      tags: ["destinationHighlight"],
    }),
    sanityFetch<SanitySeasonalCard[]>({
      query: SEASONAL_CARDS_QUERY,
      params: { language: locale },
      tags: ["seasonalCard"],
    }),
  ])

  const useHighlights = sanityHighlights?.length > 0
  const seasons =
    sanitySeasons?.length > 0 ? sanitySeasons : fallbackSeasons

  return (
    <main>
      <JsonLd data={generateTouristDestinationJsonLd()} />
      {/* Breadcrumbs */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: nt("home"), href: "/" },
            { label: nt("destinations") },
          ]}
          locale={locale}
        />
      </div>

      {/* Hero */}
      <section className="relative flex min-h-[60vh] items-center justify-center bg-neutral-100 px-4">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.1), rgba(0,0,0,0.35))",
          }}
          aria-hidden="true"
        />
        <FadeIn direction="up" className="relative z-10 mx-auto max-w-4xl text-center">
          <Badge variant="outline" className="mb-4">
            {t("unescoWorldHeritage")}
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            {t("haLongBay")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-neutral-600">
            {t("heroDescription")}
          </p>
        </FadeIn>
      </section>

      {/* About the Bay */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2">
            <FadeIn direction="right">
              <h2 className="text-3xl font-bold tracking-tight text-neutral-900">
                {t("landscapeTitle")}
              </h2>
              <div className="mt-6 space-y-4 text-neutral-600 leading-relaxed">
                <p>
                  {t("landscapeParagraph1")}
                </p>
                <p>
                  {t("landscapeParagraph2")}
                </p>
                <p>
                  {t("landscapeParagraph3")}
                </p>
              </div>
              <div className="mt-8">
                <Button size="lg" asChild>
                  <Link href="/cruises">{t("exploreCruisesInHaLongBay")}</Link>
                </Button>
              </div>
            </FadeIn>
            <FadeIn direction="left" delay={0.2} className="grid grid-cols-2 gap-4">
              <div className="aspect-[3/4] rounded-xl bg-neutral-200 flex items-center justify-center text-sm text-neutral-400">
                {t("karstLandscape")}
              </div>
              <div className="aspect-[3/4] rounded-xl bg-neutral-200 flex items-center justify-center text-sm text-neutral-400 mt-8">
                {t("floatingVillage")}
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              {t("whatMakesSpecial")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
              {t("whatMakesSpecialDescription")}
            </p>
          </FadeIn>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {useHighlights
              ? sanityHighlights.map((highlight) => {
                  const Icon = getIcon(highlight.icon)
                  return (
                    <Card key={highlight._id}>
                      <CardHeader>
                        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                          {Icon && <Icon className="size-5 text-primary" />}
                        </div>
                        <CardTitle className="text-lg">
                          {highlight.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed text-neutral-600">
                          {highlight.description}
                        </p>
                      </CardContent>
                    </Card>
                  )
                })
              : fallbackHighlights.map((highlight) => (
                  <Card key={highlight.title}>
                    <CardHeader>
                      <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                        <highlight.icon className="size-5 text-primary" />
                      </div>
                      <CardTitle className="text-lg">
                        {highlight.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-neutral-600">
                        {highlight.description}
                      </p>
                    </CardContent>
                  </Card>
                ))}
          </div>
        </div>
      </section>

      {/* Best Time to Visit */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-neutral-900 text-center">
            {t("bestTimeToVisit")}
          </h2>
          <div className="mt-8 space-y-6 text-neutral-600 leading-relaxed">
            <p>
              {t("bestTimeIntro")}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {seasons.map((season) => (
                <Card key={season.title}>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {season.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-neutral-600">
                      {season.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-neutral-50 py-16 sm:py-24">
        <FadeIn direction="up" className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-neutral-900">
            {t("ctaTitle")}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600">
            {t("ctaDescription")}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/cruises">{t("browseCruises")}</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/contact">{t("askUsAnything")}</Link>
            </Button>
          </div>
        </FadeIn>
      </section>
    </main>
  )
}
