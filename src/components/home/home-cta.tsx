"use client"

import { SiWhatsapp } from "@icons-pack/react-simple-icons"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import { FadeIn } from "@/components/animations/fade-in"
import { Button } from "@/components/ui/button"

interface HomeCtaProps {
  whatsappUrl: string
}

export function HomeCta({ whatsappUrl }: HomeCtaProps) {
  const t = useTranslations("home")

  return (
    <section className="relative isolate overflow-hidden">
      <Image
        src="/images/cta-hanoi-sunset.jpg"
        alt=""
        fill
        sizes="100vw"
        className="-z-10 object-cover object-center"
      />
      <div className="absolute inset-0 -z-10 bg-midnight-karst/45" aria-hidden="true" />

      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <FadeIn>
          <h2 className="font-serif text-3xl font-semibold leading-tight text-white drop-shadow-sm sm:text-4xl lg:text-5xl">
            {t("ctaTitle")}
          </h2>
        </FadeIn>
        <FadeIn
          delay={0.15}
          className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4"
        >
          <ContactCtaButton
            href="/contact"
            label={t("planMyTrip")}
            surface="home_final_cta"
            buttonProps={{
              size: "lg",
              className: "w-full min-w-56 sm:w-auto",
            }}
          />
          <Button
            asChild
            size="lg"
            className="w-full min-w-56 bg-white text-foreground hover:bg-white/90 sm:w-auto"
          >
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              <SiWhatsapp aria-hidden="true" />
              {t("chatOnWhatsApp")}
            </a>
          </Button>
        </FadeIn>
      </div>
    </section>
  )
}
