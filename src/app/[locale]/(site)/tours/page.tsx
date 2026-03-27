import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { TourGrid } from "@/components/tour/tour-grid"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { fetchAllTours } from "./actions"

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

  const [t, nt, allTours] = await Promise.all([
    getTranslations("tours"),
    getTranslations("nav"),
    fetchAllTours(locale),
  ])

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
      locale={locale}
      headerClassName="bg-warm-sand/50 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-8 rounded-xl"
    >
      <TourGrid tours={allTours} />
    </ListingPageLayout>
  )
}
