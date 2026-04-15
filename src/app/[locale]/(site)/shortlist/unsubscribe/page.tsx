import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { Link } from "@/i18n/navigation"

// Confirmation landing after /api/shortlist/unsubscribe. Server-rendered,
// locale-aware, noindex — this page is only reached via email links and
// should never show up in search.

export const revalidate = false

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("shortlist.unsubscribe")
  return {
    title: t("metadata.title"),
    robots: { index: false, follow: false },
  }
}

export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "vi" }, { locale: "zh" }, { locale: "ko" }, { locale: "ja" }]
}

export default async function ShortlistUnsubscribePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ ok?: string }>
}) {
  const { locale } = await params
  const { ok } = await searchParams
  setRequestLocale(locale)

  const t = await getTranslations("shortlist.unsubscribe")
  const isTokenMissing = ok === "0"

  return (
    <main className="py-12 sm:py-20">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {t("heading")}
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{t("body")}</p>
        <div className="mt-10">
          <Link
            href="/"
            className="inline-flex items-center text-primary font-medium underline underline-offset-4 hover:text-primary/80"
          >
            {t("backHome")}
          </Link>
        </div>
        {isTokenMissing && (
          <p className="mt-8 text-sm text-muted-foreground/80">
            We couldn't verify your unsubscribe link, but we've stopped sending to this address
            anyway.
          </p>
        )}
      </div>
    </main>
  )
}
