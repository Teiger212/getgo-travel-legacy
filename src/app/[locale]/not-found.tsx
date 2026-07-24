"use client"

import { Compass } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"

// Client component on purpose: the previous server implementation read the
// locale from request headers via headers(), which opted the entire [locale]
// tree out of static prerendering. The locale comes from NextIntlClientProvider.
export default function NotFound() {
  const t = useTranslations("notFound")

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-neutral-100">
          <Compass className="size-8 text-neutral-400" />
        </div>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t("heading")}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t("description")}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" asChild>
            <Link href="/">{t("backHome")}</Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/cruises">{t("browseCruises")}</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
