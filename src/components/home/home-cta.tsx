"use client"

import { Compass, Map as MapIcon, Ship } from "lucide-react"
import { useTranslations } from "next-intl"
import { SectionHeader } from "@/components/shared/section-header"
import { Link } from "@/i18n/navigation"

export function HomeCta() {
  const t = useTranslations("home")

  const links = [
    { href: "/cruises", icon: Ship, label: t("exploreCruises") },
    { href: "/tours", icon: Compass, label: t("findYourCruise") },
    { href: "/explore", icon: MapIcon, label: t("exploreTheMap") },
  ]

  return (
    <section className="bg-gradient-to-b from-warm-sand/30 via-warm-sand/50 to-warm-sand/30 py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeader title={t("ctaTitle")} subtitle={t("ctaDescription")} centered />
        <div className="mt-10 flex flex-col items-center justify-center gap-6 sm:flex-row sm:gap-10">
          {links.map(({ href, icon: Icon, label }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-center gap-2 text-sm font-medium text-foreground/80 transition-colors hover:text-emerald-bay"
            >
              <Icon className="size-5 text-emerald-bay" />
              {label}
              <span className="transition-transform group-hover:translate-x-0.5">&rarr;</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
