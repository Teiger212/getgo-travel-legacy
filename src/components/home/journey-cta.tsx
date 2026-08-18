"use client"

import { Map as MapIcon, Send, Sparkles } from "lucide-react"
import { useTranslations } from "next-intl"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import { FadeIn } from "@/components/animations/fade-in"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"

const STEPS = [
  { icon: Sparkles, titleKey: "journeyStep1Title", descriptionKey: "journeyStep1Description" },
  { icon: MapIcon, titleKey: "journeyStep2Title", descriptionKey: "journeyStep2Description" },
  { icon: Send, titleKey: "journeyStep3Title", descriptionKey: "journeyStep3Description" },
] as const

export function JourneyCta() {
  const t = useTranslations("home")

  return (
    <section className="bg-emerald-bay py-16 text-white sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <h2 className="text-balance text-center font-serif text-2xl font-semibold tracking-tight sm:text-3xl lg:text-4xl">
            {t("journeyTitle")}
          </h2>
        </FadeIn>
        <StaggerChildren staggerDelay={0.12} className="mt-12 grid gap-8 sm:grid-cols-3 lg:gap-12">
          {STEPS.map((step) => (
            <StaggerItem key={step.titleKey} className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-white/50">
                <step.icon className="size-5" aria-hidden="true" />
              </span>
              <div className="pt-1.5">
                <h3 className="text-base font-semibold sm:text-lg">{t(step.titleKey)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/85">
                  {t(step.descriptionKey)}
                </p>
              </div>
            </StaggerItem>
          ))}
        </StaggerChildren>
        <FadeIn className="mt-14 flex justify-center">
          <ContactCtaButton
            href="/contact"
            label={t("journeyCtaButton")}
            surface="home_journey_cta"
            buttonProps={{
              size: "lg",
              className: "rounded-full bg-white px-7 text-emerald-bay hover:bg-white/90",
            }}
          />
        </FadeIn>
      </div>
    </section>
  )
}
