"use client"

import Image from "next/image"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

const HERO_VIDEO_ID = "faIBDKjZQqY"

export function HeroSection() {
  const t = useTranslations("hero")
  const [loadVideo, setLoadVideo] = useState(false)
  const [videoReady, setVideoReady] = useState(false)

  // Photo-first: the poster paints immediately (LCP), the YouTube background
  // fades in after idle — desktop only, skipped for reduced motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (!window.matchMedia("(min-width: 768px)").matches) return

    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(() => setLoadVideo(true), { timeout: 3000 })
      return () => window.cancelIdleCallback(handle)
    }
    const timeout = window.setTimeout(() => setLoadVideo(true), 1500)
    return () => window.clearTimeout(timeout)
  }, [])

  return (
    <section className="relative flex h-[62svh] max-h-[640px] min-h-[420px] items-center overflow-hidden">
      <Image
        src="/images/hero/hero-poster.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />

      {loadVideo && (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
          data-testid="hero-video-background"
        >
          <iframe
            title="Vietnam travel background video"
            src={`https://www.youtube-nocookie.com/embed/${HERO_VIDEO_ID}?autoplay=1&mute=1&loop=1&playlist=${HERO_VIDEO_ID}&controls=0&rel=0&modestbranding=1&playsinline=1&disablekb=1&iv_load_policy=3&fs=0`}
            tabIndex={-1}
            allow="autoplay; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setVideoReady(true)}
            className={cn(
              "absolute top-1/2 left-1/2 h-[56.25vw] min-h-full w-[177.78vh] min-w-full -translate-x-1/2 -translate-y-1/2 border-0 transition-opacity duration-700 ease-out",
              videoReady ? "opacity-100" : "opacity-0",
            )}
          />
        </div>
      )}

      <div className="absolute inset-0 bg-black/25" aria-hidden="true" />
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-transparent"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/40 to-transparent"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto text-center">
          <h1 className="font-serif text-4xl font-bold leading-[1.1] text-white sm:text-5xl lg:text-6xl">
            {t("tagline")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
            {t("subCopy")}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
            <Button asChild size="lg" className="rounded-full px-7">
              <Link href="/tours" data-testid="hero-primary-cta">
                {t("ctaTours")}
              </Link>
            </Button>
            <ContactCtaButton
              href="/contact"
              label={t("ctaPlan")}
              surface="hero_plan_trip"
              buttonProps={{
                size: "lg",
                variant: "outline",
                className:
                  "rounded-full border-white/70 bg-white/10 px-7 text-white hover:bg-white hover:text-foreground",
              }}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
