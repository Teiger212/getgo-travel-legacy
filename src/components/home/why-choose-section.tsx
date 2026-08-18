"use client"

import { ShieldCheck } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { FadeIn } from "@/components/animations/fade-in"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { getIcon } from "@/lib/icon-map"
import { cn } from "@/lib/utils"

interface Usp {
  icon?: string | null
  title?: string | null
  description?: string | null
}

interface WhyChooseSectionProps {
  usps: Usp[]
  /** Team photo (siteSettings.aboutImage). Omit to render the USP grid full-width. */
  imageUrl?: string
  imageLqip?: string
  imageAlt?: string
}

export function WhyChooseSection({ usps, imageUrl, imageLqip, imageAlt }: WhyChooseSectionProps) {
  const t = useTranslations("home")

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className={cn("grid gap-10", imageUrl && "lg:grid-cols-2 lg:items-stretch lg:gap-16")}>
          {imageUrl && (
            <FadeIn className="relative aspect-[4/3] overflow-hidden rounded-xl lg:aspect-auto lg:h-full lg:min-h-[28rem]">
              <Image
                src={imageUrl}
                alt={imageAlt ?? ""}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                {...(imageLqip ? { placeholder: "blur" as const, blurDataURL: imageLqip } : {})}
              />
            </FadeIn>
          )}

          <div>
            <FadeIn>
              <h2 className="font-serif text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
                {t("whyChooseTitle")}
              </h2>
            </FadeIn>
            <StaggerChildren
              staggerDelay={0.12}
              className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2"
            >
              {usps.map((usp) => {
                const Icon = getIcon(usp.icon ?? "") || ShieldCheck
                return (
                  <StaggerItem key={usp.title} className="flex gap-4">
                    <Icon
                      className="mt-0.5 size-6 shrink-0 text-emerald-bay"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-base font-semibold text-foreground">{usp.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {usp.description}
                      </p>
                    </div>
                  </StaggerItem>
                )
              })}
            </StaggerChildren>
            <FadeIn>
              <Button asChild className="mt-10 h-11 px-6">
                <Link href="/about#team">{t("meetOurTeam")}</Link>
              </Button>
            </FadeIn>
          </div>
        </div>
      </div>
    </section>
  )
}
