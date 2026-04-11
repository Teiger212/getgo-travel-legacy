import { Link } from "@/i18n/navigation"

type BlogEditorialCtaProps = {
  category?: string | null
  regions?: string[] | null
  regionNames?: string[] | null
  labels: {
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

  const isCruise = category === "cruise-reviews"

  const href = isCruise
    ? "/cruises"
    : regions?.length
      ? `/tours?region=${regions.join(",")}`
      : "/tours"
  const linkText = isCruise
    ? regionLabel
      ? `${labels.browseCruisesLink} in ${regionLabel}`
      : labels.browseCruisesLink
    : regionLabel
      ? `${labels.browseToursLink} in ${regionLabel}`
      : labels.browseToursLink
  const copy = isCruise ? labels.ctaCruise : regions?.length ? labels.ctaTours : labels.ctaFallback

  return (
    <div className="mt-16 border-t border-emerald-bay/10 pt-10">
      <p className="text-base leading-relaxed text-muted-foreground">
        {copy}{" "}
        <Link href={href} className={linkClass}>
          {linkText}
        </Link>
      </p>
    </div>
  )
}
