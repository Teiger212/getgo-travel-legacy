import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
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
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
      locale={locale}
      headerClassName="bg-warm-sand/50 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-8 rounded-xl"
    >
      {/* Tour Grid with Filters */}
      <TourGrid initialTours={initialTours} totalCount={totalCount} locale={locale} />
    </ListingPageLayout>
  )
}
