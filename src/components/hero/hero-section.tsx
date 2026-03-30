"use client"

import { Compass, Map as MapIcon, Search, Ship } from "lucide-react"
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
  const resolvedHeadline = headline || t("tagline")
  const resolvedSubheadline = subheadline || t("subCopy")

  return (
    <section className="relative min-h-screen bg-[#f5f0e8] -mt-16 pt-16">
      {/* MOBILE: Map then content, stacked vertically */}
      <div className="flex flex-col items-center px-6 pb-8 md:hidden">
        <HeroRouteAnimation className="w-full max-w-xs" showLabels={false} />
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
          <HeroRouteAnimation className="w-full" />
        </div>

        {/* Text + search + CTA — vertically distributed for editorial rhythm */}
        <div className="absolute top-[12%] right-8 bottom-[12%] left-[40%] flex flex-col justify-between px-4">
          <div>
            <h1 className="max-w-xl text-5xl leading-[1.08] font-bold text-foreground lg:text-[64px]">
              {resolvedHeadline}
            </h1>
            <p className="mt-6 ml-16 max-w-md text-lg leading-relaxed text-muted-foreground">
              {resolvedSubheadline}
            </p>
          </div>

          {/* Search stub */}
          <div className="ml-6 max-w-lg">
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

          {/* Quick-link buttons — evenly spaced to match search bar width */}
          <div className="ml-6 flex max-w-lg justify-between">
            <Button
              variant="outline"
              size="lg"
              asChild
              className="min-h-[44px] flex-1 bg-white/80 backdrop-blur-sm hover:bg-white"
            >
              <Link href="/tours" data-testid="hero-cta">
                <Compass className="mr-2 size-4" />
                {t("quickTours")}
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              asChild
              className="ml-3 min-h-[44px] flex-1 bg-white/80 backdrop-blur-sm hover:bg-white"
            >
              <Link href="/cruises">
                <Ship className="mr-2 size-4" />
                {t("quickCruises")}
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              asChild
              className="ml-3 min-h-[44px] flex-1 bg-white/80 backdrop-blur-sm hover:bg-white"
            >
              <Link href="/explore">
                <MapIcon className="mr-2 size-4" />
                {t("quickMap")}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
