"use client"

import { MessageCircle, ShieldCheck } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Counter } from "@/components/animations/counter"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { SectionHeader } from "@/components/shared/section-header"
import { Link, usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackContactCtaClick } from "@/lib/analytics/events"
import { useBrandName } from "@/lib/brand-client"
import { getIcon } from "@/lib/icon-map"

interface Usp {
  icon?: string | null
  title?: string | null
  description?: string | null
}

interface Stat {
  value?: string | null
  label?: string | null
}

interface WhyChooseSectionProps {
  usps: Usp[]
  stats: Stat[]
}

function parseStatValue(value: string): { number: number; prefix: string; suffix: string } | null {
  const match = value.match(/^([^0-9]*)([0-9,.]+)(.*)$/)
  if (!match) return null
  const num = Number.parseFloat(match[2].replace(/,/g, ""))
  if (Number.isNaN(num)) return null
  return { number: num, prefix: match[1], suffix: match[3] }
}

export function WhyChooseSection({ usps, stats }: WhyChooseSectionProps) {
  const t = useTranslations("home")
  const brandName = useBrandName()
  const locale = useLocale()
  const pathname = usePathname()

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title={t("whyChooseTitle", { brandName })}
          subtitle={t("whyChooseDescription")}
        />
        <StaggerChildren
          staggerDelay={0.15}
          className="mt-12 grid gap-8 sm:grid-cols-2 lg:gap-x-16 lg:gap-y-12"
        >
          {usps.map((usp) => {
            const Icon = getIcon(usp.icon ?? "") || ShieldCheck
            return (
              <StaggerItem
                key={usp.title}
                className="group flex items-center cursor-default gap-5 rounded-xl p-3 -m-3 transition-colors duration-300 hover:bg-emerald-bay/[0.03]"
              >
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-bay/10 transition-all duration-300 group-hover:bg-emerald-bay/20 group-hover:scale-110 group-hover:shadow-lg group-hover:shadow-emerald-bay/15">
                  <Icon className="size-6 text-emerald-bay" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground transition-colors duration-300 group-hover:text-emerald-bay">
                    {usp.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {usp.description}
                  </p>
                </div>
              </StaggerItem>
            )
          })}
        </StaggerChildren>

        {/* Stats + contact — single compact row */}
        <div className="mt-14 flex flex-wrap items-center justify-center gap-x-16 gap-y-4 border-t border-emerald-bay/10 pt-10">
          {stats.map((stat, i) => {
            const parsed = parseStatValue(stat.value ?? "")
            return (
              <div key={stat.label} className="flex flex-col items-center text-center">
                <span className="text-2xl font-extrabold tracking-tight text-emerald-bay sm:text-3xl">
                  {parsed ? (
                    <Counter
                      target={parsed.number}
                      prefix={parsed.prefix}
                      suffix={parsed.suffix}
                      duration={1.8}
                      delay={i * 0.15}
                    />
                  ) : (
                    stat.value
                  )}
                </span>
                <span className="text-xs text-muted-foreground">{stat.label}</span>
              </div>
            )
          })}
          <span className="hidden h-10 w-px bg-emerald-bay/20 sm:block" aria-hidden="true" />
          <Link
            href="/contact"
            className="group flex items-center gap-2.5 text-base font-medium text-emerald-bay transition-colors hover:text-emerald-bay/80"
            onClick={() =>
              trackContactCtaClick({
                attribution: readAttributionState(),
                destinationPath: "/contact",
                locale,
                pagePath: pathname,
                surface: "home_why_choose",
              })
            }
          >
            <MessageCircle className="size-5" />
            {t("talkToOurTeam")}
            <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
