import { ArrowRight } from "lucide-react"
import { useTranslations } from "next-intl"
import { Link } from "@/i18n/navigation"

interface RelatedGuideRef {
  _id?: string
  slug?: string | null
  title?: string | null
  _ref?: string
}

interface RelatedGuidesSectionProps {
  relatedGuides?: RelatedGuideRef[] | null
  defaultHubSlug?: string
}

export function RelatedGuidesSection({
  relatedGuides,
  defaultHubSlug = "how-to-book-a-vietnam-tour",
}: RelatedGuidesSectionProps) {
  const t = useTranslations("guides")

  // TODO: fetch related guide titles in CRUISE_BY_SLUG_QUERY / TOUR_BY_SLUG_QUERY
  // and render curated guides as cards. Until then we only render the hub link.
  void relatedGuides

  return (
    <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
      <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <p className="text-base text-muted-foreground">{t("notSureCta")}</p>
        <Link
          href={`/guides/${defaultHubSlug}`}
          className="mt-3 inline-flex items-center gap-2 text-base font-medium text-primary hover:underline"
        >
          {t("hubLinkText")}
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  )
}
