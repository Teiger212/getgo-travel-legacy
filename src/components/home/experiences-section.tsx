"use client"

import { useTranslations } from "next-intl"
import { FadeIn } from "@/components/animations/fade-in"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { SectionHeader } from "@/components/shared/section-header"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Link } from "@/i18n/navigation"

export interface ExperienceTab {
  key: string
  /** Translation key inside the `home` namespace. */
  labelKey: string
  /** Listing base path for the cards ("/cruises" or "/tours"). */
  href: string
  items: ProductCardData[]
}

interface ExperiencesSectionProps {
  tabs: ExperienceTab[]
}

export function ExperiencesSection({ tabs }: ExperiencesSectionProps) {
  const t = useTranslations("home")
  const tc = useTranslations("common")

  const visibleTabs = tabs.filter((tab) => tab.items.length > 0)
  if (visibleTabs.length === 0) return null

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader centered title={t("experiencesTitle")} />

        <Tabs defaultValue={visibleTabs[0].key} className="mt-8 gap-0">
          <div className="-mx-4 flex overflow-x-auto overflow-y-hidden px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
            <TabsList variant="line" className="mx-auto h-auto w-max shrink-0 gap-6 p-0">
              {visibleTabs.map((tab) => (
                <TabsTrigger
                  key={tab.key}
                  value={tab.key}
                  className="flex-none px-0 py-1 after:bg-emerald-bay data-[state=active]:text-emerald-bay"
                >
                  {t(tab.labelKey)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {visibleTabs.map((tab) => (
            <TabsContent key={tab.key} value={tab.key} className="mt-8">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {tab.items.map((item) => (
                  <ProductCard
                    key={item.id}
                    item={item}
                    href={tab.href}
                    fromLabel={tc("from")}
                    inquireLabel={tc("inquireForPricing")}
                    perGuestLabel={tc("perGuest")}
                  />
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>

        <FadeIn className="mt-10 text-center">
          <Link
            href="/tours"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-emerald-bay transition-colors hover:text-emerald-bay/80"
          >
            {t("viewAllTours")}
            <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
          </Link>
        </FadeIn>
      </div>
    </section>
  )
}
