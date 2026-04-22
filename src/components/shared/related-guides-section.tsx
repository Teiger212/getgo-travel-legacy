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
  /** From cruise.relatedGuides / tour.relatedGuides — currently just refs (titles fetched separately if rendered as cards). */
  relatedGuides?: RelatedGuideRef[] | null
  /** Slug of the default hub guide to link to when the product has no curated relatedGuides. */
  defaultHubSlug?: string
}

/**
 * End-of-page CTA section on cruise + tour detail pages. Soft, non-blocking
 * link to the hub guide. If the product has curated related guides set in
 * Sanity, surface them; otherwise default to the hub piece.
 *
 * v1: simple text CTA only — full guide cards (with images, excerpts) come
 * after the hub piece is published and we measure click-through.
 */
export function RelatedGuidesSection({
  relatedGuides,
  defaultHubSlug = "how-to-book-a-vietnam-tour",
}: RelatedGuidesSectionProps) {
  const t = useTranslations("guides")

  // v1: ignore curated relatedGuides array (we'd need to denormalize titles into the cruise/tour
  // query to render them as cards). Always link to the hub piece.
  // TODO post-launch: fetch related guide titles in CRUISE_BY_SLUG_QUERY / TOUR_BY_SLUG_QUERY,
  // render as cards when curated, fall through to hub link when empty.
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
