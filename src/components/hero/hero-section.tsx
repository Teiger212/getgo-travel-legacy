"use client"

import { Search } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { HeroRouteAnimation } from "./hero-route-animation"

interface HeroSectionProps {
  headline?: string
  subheadline?: string
}

export function HeroSection({ headline, subheadline }: HeroSectionProps) {
  const t = useTranslations("hero")
  const searchParams = useSearchParams()
  const mapVariant = (searchParams.get("map") === "clean" ? "clean" : "labeled") as
    | "labeled"
    | "clean"
  const resolvedHeadline = headline || t("tagline")
  const resolvedSubheadline = subheadline || t("subCopy")

  return (
    <section className="relative min-h-screen bg-[#f5f0e8] -mt-16 pt-16">
      {/* MOBILE: Map then content, stacked vertically */}
      <div className="flex flex-col items-center px-6 pb-8 md:hidden">
        <HeroRouteAnimation
          className="w-full max-w-xs"
          showLabels={false}
          mapVariant={mapVariant}
        />
        <div className="flex flex-col items-center">
          <h1 className="text-center text-4xl font-bold leading-[1.1] text-foreground md:text-5xl">
            {resolvedHeadline}
          </h1>
          <p className="mt-3 text-center text-base text-muted-foreground">{resolvedSubheadline}</p>

          {/* Search stub */}
          <div className="mt-8 w-full max-w-sm">
            <div className="flex cursor-default items-center rounded-full bg-white/90 shadow-lg">
              <Search className="ml-4 size-5 shrink-0 text-muted-foreground" />
              <input
                type="text"
                placeholder={t("searchPlaceholder")}
                className="w-full cursor-default bg-transparent py-3.5 pl-3 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                disabled
                aria-label={t("searchPlaceholder")}
              />
              <span className="mr-1.5 shrink-0 rounded-full bg-emerald-bay px-5 py-2 text-sm font-semibold text-white">
                {t("searchButton")}
              </span>
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">{t("searchHint")}</p>
          </div>

          <Button size="lg" asChild className="mt-6 min-h-[44px]">
            <Link href="/tours" data-testid="hero-cta">
              {t("exploreTours")}
            </Link>
          </Button>
        </div>
      </div>

      {/* DESKTOP: Side-by-side layout */}
      <div className="relative mx-auto hidden max-w-7xl px-8 pb-12 md:block">
        {/* Map */}
        <div className="w-[38%]">
          <HeroRouteAnimation className="w-full" mapVariant={mapVariant} />
        </div>

        {/* Text + search + CTA */}
        <div className="absolute top-[42%] right-8 left-[42%] flex flex-col gap-5">
          <h1 className="ml-4 text-5xl leading-[1.1] font-bold text-foreground lg:text-[60px]">
            {resolvedHeadline}
          </h1>
          <p className="ml-12 text-lg text-muted-foreground">{resolvedSubheadline}</p>

          {/* Search stub */}
          <div className="ml-2 mt-1 w-full max-w-sm md:max-w-none">
            <div className="flex cursor-default items-center rounded-full bg-white/90 shadow-lg">
              <Search className="ml-5 size-5 shrink-0 text-muted-foreground" />
              <input
                type="text"
                placeholder={t("searchPlaceholder")}
                className="w-full cursor-default bg-transparent py-4 pl-3 pr-3 text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
                disabled
                aria-label={t("searchPlaceholder")}
              />
              <span className="mr-2 shrink-0 rounded-full bg-emerald-bay px-6 py-2.5 text-sm font-semibold text-white">
                {t("searchButton")}
              </span>
            </div>
            <p className="mt-2 pl-5 text-xs text-muted-foreground">{t("searchHint")}</p>
          </div>

          <Button size="lg" asChild className="ml-8 w-fit min-h-[44px]">
            <Link href="/tours" data-testid="hero-cta">
              {t("exploreTours")}
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
