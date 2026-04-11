"use client"

import { Compass, Map as MapIcon, Ship } from "lucide-react"
import { useTranslations } from "next-intl"
import { Link } from "@/i18n/navigation"
import { HeroGuidedSelector } from "./hero-guided-selector"

const VIDEO_SRC = "/experiments/v1-latest.mp4"

const videoMaskStyle: React.CSSProperties = {
  maskImage:
    "linear-gradient(to right, transparent 0%, black 20%, black 80%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
  maskComposite: "intersect",
  WebkitMaskImage:
    "linear-gradient(to right, transparent 0%, black 20%, black 80%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
  WebkitMaskComposite: "source-in",
}

function HeroVideo({ className }: { className?: string }) {
  return (
    <div className={className}>
      <video
        autoPlay
        muted
        loop
        playsInline
        className="h-full w-full object-cover mix-blend-multiply"
        style={videoMaskStyle}
      >
        <source src={VIDEO_SRC} type="video/mp4" />
      </video>
    </div>
  )
}

interface HeroSectionProps {
  headline?: string
  subheadline?: string
}

export function HeroSection({ headline, subheadline }: HeroSectionProps) {
  const t = useTranslations("hero")
  const resolvedHeadline = headline || t("tagline")
  const resolvedSubheadline = subheadline || t("subCopy")

  return (
    <section className="relative min-h-screen bg-parchment -mt-16 pt-16">
      {/* MOBILE: Map then content, stacked vertically */}
      <div className="flex flex-col items-center px-6 pb-8 md:hidden">
        <HeroVideo className="w-full max-w-xs aspect-[4/5] overflow-hidden" />
        <div className="flex flex-col items-center">
          <h1 className="text-center font-serif text-4xl font-bold leading-[1.1] text-foreground md:text-5xl">
            {resolvedHeadline}
          </h1>
          <p className="mt-3 text-center text-base text-muted-foreground">{resolvedSubheadline}</p>

          <div className="mt-8 w-full max-w-sm">
            <HeroGuidedSelector />
          </div>
        </div>
      </div>

      {/* DESKTOP: Side-by-side layout */}
      <div className="relative mx-auto hidden max-w-7xl px-8 pb-12 md:block">
        {/* Video */}
        <HeroVideo className="w-[38%] aspect-[4/9.3] overflow-hidden" />

        {/* Text + search + CTA — editorial spacing, generous vertical rhythm */}
        <div className="absolute top-[14%] right-8 left-[40%] flex flex-col px-4">
          {/* Headline group */}
          <h1 className="max-w-xl font-serif text-5xl leading-[1.08] font-bold text-foreground lg:text-[64px]">
            {resolvedHeadline}
          </h1>
          <p className="mt-6 ml-8 text-lg leading-relaxed text-muted-foreground">
            {resolvedSubheadline}
          </p>

          <div className="mt-16 ml-4 max-w-lg">
            <HeroGuidedSelector />
          </div>

          {/* Quick-link navigation — editorial text links */}
          <div className="mt-14 ml-4 flex max-w-lg gap-12">
            <Link
              href="/tours"
              data-testid="hero-cta"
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
      {/* Scroll indicator — sticky to viewport bottom, scrolls away with content */}
      <div className="sticky bottom-6 hidden md:flex justify-center pointer-events-none">
        <div className="flex flex-col items-center gap-1 text-foreground/40 motion-safe:animate-bounce">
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
