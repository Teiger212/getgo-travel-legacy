import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { ContentPageLayout } from "@/components/shared/content-page-layout"
import { getBrand } from "@/lib/brand"
import { buildPageMetadata } from "@/lib/i18n-metadata"

export const revalidate = false // fully static — no data fetching

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const brand = await getBrand()
  return buildPageMetadata({
    path: "/privacy",
    locale,
    titleKey: "privacyTitle",
    descriptionKey: "privacyDescription",
    brandName: brand.name,
  })
}

export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "vi" }, { locale: "zh" }, { locale: "ko" }, { locale: "ja" }]
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt, brand] = await Promise.all([
    getTranslations("legal"),
    getTranslations("nav"),
    getBrand(),
  ])
  const { email } = brand

  return (
    <ContentPageLayout
      title={t("privacyTitle")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("privacyTitle") }]}
      locale={locale}
    >
      <div className="mt-12 prose prose-lg max-w-none">
        <div className="text-muted-foreground whitespace-pre-line">
          {t.rich("privacyBody", {
            email: () => (
              <a href={`mailto:${email}`} className="text-primary hover:underline">
                {email}
              </a>
            ),
          })}
        </div>
      </div>
    </ContentPageLayout>
  )
}
