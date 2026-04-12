import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { ContentPageLayout } from "@/components/shared/content-page-layout"
import { buildPageMetadata } from "@/lib/i18n-metadata"

export const revalidate = false // fully static — no data fetching

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/terms",
    locale,
    titleKey: "termsTitle",
    descriptionKey: "termsDescription",
  })
}

export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "vi" }, { locale: "zh" }, { locale: "ko" }, { locale: "ja" }]
}

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt] = await Promise.all([getTranslations("legal"), getTranslations("nav")])

  return (
    <ContentPageLayout
      title={t("termsTitle")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("termsTitle") }]}
      locale={locale}
    >
      <div className="mt-12 prose prose-lg max-w-none">
        <p className="text-muted-foreground">
          {t("termsBody").split("info.getgotravel@gmail.com")[0]}
          <a href="mailto:info.getgotravel@gmail.com" className="text-primary hover:underline">
            info.getgotravel@gmail.com
          </a>
          {t("termsBody").split("info.getgotravel@gmail.com")[1]}
        </p>
      </div>
    </ContentPageLayout>
  )
}
