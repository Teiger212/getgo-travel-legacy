import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { FadeIn } from "@/components/animations"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { BASE_URL } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const title = "Privacy Policy | GetGo Travel"
  const description =
    "GetGo Travel privacy policy. Learn how we handle your personal information when you contact us or use our website."
  const canonical = locale === "en" ? `${BASE_URL}/privacy` : `${BASE_URL}/${locale}/privacy`
  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages("/privacy"),
      canonical,
    },
  }
}

export function generateStaticParams() {
  return [
    { locale: "en" },
    { locale: "vi" },
    { locale: "zh" },
    { locale: "ko" },
    { locale: "ja" },
  ]
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("legal")
  const nt = await getTranslations("nav")

  return (
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: nt("home"), href: "/" }, { label: t("privacyTitle") }]}
          locale={locale}
        />

        <FadeIn direction="up" className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {t("privacyTitle")}
          </h1>

          <div className="mt-12 prose prose-lg max-w-none">
            <p className="text-muted-foreground">
              {t("privacyBody").split("info.getgotravel@gmail.com")[0]}
              <a
                href="mailto:info.getgotravel@gmail.com"
                className="text-primary hover:underline"
              >
                info.getgotravel@gmail.com
              </a>
              {t("privacyBody").split("info.getgotravel@gmail.com")[1]}
            </p>
          </div>
        </FadeIn>
      </div>
    </main>
  )
}
