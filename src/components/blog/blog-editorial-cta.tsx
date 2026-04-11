import { Link } from "@/i18n/navigation"

type BlogEditorialCtaProps = {
  category?: string | null
  regions?: string[] | null
  regionNames?: string[] | null
  labels: {
    ctaBoth: string
    ctaCruise: string
    ctaTours: string
    ctaFallback: string
    browseCruisesLink: string
    browseToursLink: string
    getInTouchLink: string
  }
}

const linkClass =
  "font-medium text-emerald-bay underline underline-offset-2 hover:text-emerald-bay/80 transition-colors"

export function BlogEditorialCta({
  category,
  regions,
  regionNames,
  labels,
}: BlogEditorialCtaProps) {
  const regionLabel = regionNames?.length
    ? regionNames.length === 1
      ? regionNames[0]
      : `${regionNames.slice(0, -1).join(", ")} & ${regionNames[regionNames.length - 1]}`
    : null

  const toursLinkText = regionLabel
    ? `${labels.browseToursLink} in ${regionLabel}`
    : labels.browseToursLink
  const cruisesLinkText = regionLabel
    ? `${labels.browseCruisesLink} in ${regionLabel}`
    : labels.browseCruisesLink

  return (
    <div className="mt-16 border-t border-emerald-bay/10 pt-10">
      <p className="text-base leading-relaxed text-muted-foreground">
        {category === "cruise-reviews" && regions?.length ? (
          <>
            {labels.ctaBoth}{" "}
            <Link href="/cruises" className={linkClass}>
              {cruisesLinkText}
            </Link>
            {" · "}
            <Link href={`/tours?region=${regions.join(",")}`} className={linkClass}>
              {toursLinkText}
            </Link>
          </>
        ) : category === "cruise-reviews" ? (
          <>
            {labels.ctaCruise}{" "}
            <Link href="/cruises" className={linkClass}>
              {cruisesLinkText}
            </Link>
          </>
        ) : regions?.length ? (
          <>
            {labels.ctaTours}{" "}
            <Link href={`/tours?region=${regions.join(",")}`} className={linkClass}>
              {toursLinkText}
            </Link>
          </>
        ) : (
          <>
            {labels.ctaFallback}{" "}
            <Link href="/tours" className={linkClass}>
              {labels.browseToursLink}
            </Link>
            {" · "}
            <Link href="/contact" className={linkClass}>
              {labels.getInTouchLink}
            </Link>
          </>
        )}
      </p>
    </div>
  )
}
