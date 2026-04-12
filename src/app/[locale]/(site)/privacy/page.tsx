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
    path: "/privacy",
    locale,
    titleKey: "privacyTitle",
    descriptionKey: "privacyDescription",
  })
}

export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "vi" }, { locale: "zh" }, { locale: "ko" }, { locale: "ja" }]
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt] = await Promise.all([getTranslations("legal"), getTranslations("nav")])

  return (
    <ContentPageLayout
      title={t("privacyTitle")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("privacyTitle") }]}
      locale={locale}
    >
      <div className="mt-12 prose prose-lg max-w-none">
        <p className="text-muted-foreground">
          {t("privacyBody").split("info.getgotravel@gmail.com")[0]}
          <a href="mailto:info.getgotravel@gmail.com" className="text-primary hover:underline">
            info.getgotravel@gmail.com
          </a>
          {t("privacyBody").split("info.getgotravel@gmail.com")[1]}
        </p>
      </div>
    </ContentPageLayout>
  )
}
