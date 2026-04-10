"use client"

import { Compass, Map as MapIcon, Search, Ship } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"

interface HeroComparisonSectionProps {
  version: string
  videoSrc: string
}

function HeroComparisonSection({ version, videoSrc }: HeroComparisonSectionProps) {
  const t = useTranslations("hero")
  const headline = t("tagline")
  const subheadline = t("subCopy")

  return (
    <section className="relative min-h-screen bg-parchment pt-16 border-b border-muted/20">
      {/* Version Badge */}
      <div className="absolute top-20 right-8 z-50 bg-emerald-bay text-white px-4 py-2 font-bold rounded-full shadow-lg">
        {version}
      </div>

      {/* MOBILE: Video then content, stacked vertically */}
      <div className="flex flex-col items-center px-6 pb-8 md:hidden">
        <div className="w-full max-w-xs aspect-[4/5] overflow-hidden">
          <video
            autoPlay
            muted
            loop
            playsInline
            className="h-full w-full object-cover mix-blend-multiply"
            style={{
              maskImage:
                "linear-gradient(to right, transparent 0%, black 20%, black 80%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
              maskComposite: "intersect",
              WebkitMaskImage:
                "linear-gradient(to right, transparent 0%, black 20%, black 80%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
              WebkitMaskComposite: "source-in",
            }}
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        </div>
        <div className="flex flex-col items-center">
          <h1 className="text-center font-serif text-4xl font-bold leading-[1.1] text-foreground md:text-5xl">
            {headline}
          </h1>
          <p className="mt-3 text-center text-base text-muted-foreground">{subheadline}</p>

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
            <Link href="/tours">{t("exploreTours")}</Link>
          </Button>
        </div>
      </div>

      {/* DESKTOP: Side-by-side layout (Mimics hero-section.tsx exactly) */}
      <div className="relative mx-auto hidden max-w-7xl px-8 pb-12 md:block">
        {/* Map/Video Container */}
        <div className="w-[38%] aspect-[4/9.3] overflow-hidden">
          <video
            autoPlay
            muted
            loop
            playsInline
            className="h-full w-full object-cover mix-blend-multiply"
            style={{
              maskImage:
                "linear-gradient(to right, transparent 0%, black 20%, black 80%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
              maskComposite: "intersect",
              WebkitMaskImage:
                "linear-gradient(to right, transparent 0%, black 20%, black 80%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
              WebkitMaskComposite: "source-in",
            }}
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        </div>

        {/* Text + search + CTA — editorial spacing, generous vertical rhythm */}
        <div className="absolute top-[14%] right-8 left-[40%] flex flex-col px-4">
          {/* Headline group */}
          <h1 className="max-w-xl font-serif text-5xl leading-[1.08] font-bold text-foreground lg:text-[64px]">
            {headline}
          </h1>
          <p className="mt-6 ml-8 text-lg leading-relaxed text-muted-foreground">{subheadline}</p>

          {/* Search stub */}
          <div className="mt-20 ml-4 max-w-lg">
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
            <p className="mt-2 ml-5 text-xs text-muted-foreground">{t("searchHint")}</p>
          </div>

          {/* Quick-link navigation — editorial text links */}
          <div className="mt-14 ml-4 flex max-w-lg gap-12">
            <Link
              href="/tours"
              className="group flex items-center gap-2 text-sm font-medium text-foreground/80 transition-colors hover:text-emerald-bay"
            >
              <Compass className="size-4 text-emerald-bay" />
              {t("quickTours")}
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
            <Link
              href="/cruises"
              className="group flex items-center gap-2 text-sm font-medium text-foreground/80 transition-colors hover:text-emerald-bay"
            >
              <Ship className="size-4 text-emerald-bay" />
              {t("quickCruises")}
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
            <Link
              href="/explore"
              className="group flex items-center gap-2 text-sm font-medium text-foreground/80 transition-colors hover:text-emerald-bay"
            >
              <MapIcon className="size-4 text-emerald-bay" />
              {t("quickMap")}
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-6 left-0 right-0 hidden md:flex justify-center pointer-events-none">
        <div className="flex flex-col items-center gap-1 text-foreground/40">
          <span className="text-xs tracking-wider">{t("scrollHint")}</span>
          <svg width="20" height="10" viewBox="0 0 20 10" fill="none" aria-hidden="true">
            <path
              d="M1 1L10 8L19 1"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </section>
  )
}

export default function HeroQAPage() {
  return (
    <main className="w-full">
      <div className="bg-white py-12 px-8 text-center border-b sticky top-0 z-[100] shadow-sm">
        <h1 className="text-3xl font-bold font-serif text-deep-navy">Hero Video QA</h1>
        <p className="text-muted-foreground mt-1">
          Reviewing the 3 video variants in the realistic hero layout
        </p>
      </div>

      <div id="v3">
        <HeroComparisonSection
          version="Vietnam Journey V3: Ink & Landmarks"
          videoSrc="/experiments/v3-latest.mp4"
        />
      </div>
      <div id="v1">
        <HeroComparisonSection
          version="Vietnam Journey V1: Watercolor Map"
          videoSrc="/experiments/v1-latest.mp4"
        />
      </div>
      <div id="v2">
        <HeroComparisonSection
          version="Vietnam Journey V2: Ink Wash & Seals"
          videoSrc="/experiments/v2-latest.mp4"
        />
      </div>
    </main>
  )
}
