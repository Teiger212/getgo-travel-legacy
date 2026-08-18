import { ArrowRight } from "lucide-react"
import Image from "next/image"
import { getTranslations } from "next-intl/server"
import { FadeIn } from "@/components/animations/fade-in"
import { SectionHeader } from "@/components/shared/section-header"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { BRAND_NAME } from "@/lib/constants"

export interface TeaserGuide {
  _id: string
  slug: string
  title: string | null
  excerpt: string | null
  imageUrl: string | null
  imageLqip: string | null
  imageAlt: string | null
}

export async function GuidesTeaser({ guides }: { guides: TeaserGuide[] }) {
  if (guides.length === 0) return null
  const t = await getTranslations("home")

  return (
    <section>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          centered
          title={t("guidesTitle", { brandName: BRAND_NAME })}
          subtitle={t("guidesDescription")}
        />
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {guides.map((guide) => (
            <FadeIn key={guide._id} className="h-full">
              <Link
                href={`/guides/${guide.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <div className="relative aspect-[16/9] overflow-hidden">
                  {guide.imageUrl && (
                    <Image
                      src={guide.imageUrl}
                      alt={guide.imageAlt ?? guide.title ?? ""}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      {...(guide.imageLqip
                        ? { placeholder: "blur" as const, blurDataURL: guide.imageLqip }
                        : {})}
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col px-5 py-4">
                  <h3 className="line-clamp-2 text-balance text-base font-semibold leading-snug tracking-tight text-foreground">
                    {guide.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">
                    {guide.excerpt}
                  </p>
                </div>
              </Link>
            </FadeIn>
          ))}
        </div>
        <FadeIn className="mt-10 text-center">
          <Button asChild>
            <Link href="/guides">
              {t("viewAllGuides")}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </FadeIn>
      </div>
    </section>
  )
}
