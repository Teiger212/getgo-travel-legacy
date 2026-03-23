import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { FadeIn } from "@/components/animations"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { TourGrid } from "@/components/tour/tour-grid"
import { TOURS_PAGE_SIZE } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { fetchTours } from "./actions"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/tours",
    locale,
    titleKey: "toursTitle",
    descriptionKey: "toursDescription",
    ogImagePath: "/images/og-tours.jpg",
  })
}

export default async function ToursPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("tours")
  const nt = await getTranslations("nav")

  const { tours: initialTours, totalCount } = await fetchTours(0, TOURS_PAGE_SIZE - 1, locale)

  return (
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
          locale={locale}
        />

        {/* Page Header */}
        <div className="bg-warm-sand/50 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-8 rounded-xl">
          <FadeIn direction="up" className="max-w-3xl">
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              {t("pageTitle")}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              {t("pageDescription")}
            </p>
          </FadeIn>
        </div>

        {/* Tour Grid with Filters */}
        <TourGrid initialTours={initialTours} totalCount={totalCount} locale={locale} />
      </div>
    </main>
  )
}
