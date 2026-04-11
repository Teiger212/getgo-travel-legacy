import { Link } from "@/i18n/navigation"

type BlogEditorialCtaProps = {
  category?: string | null
  regions?: string[] | null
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

export function BlogEditorialCta({ category, regions, labels }: BlogEditorialCtaProps) {
  return (
    <div className="mt-16 text-lg leading-relaxed text-muted-foreground">
      {category === "cruise-reviews" && regions?.length ? (
        <p>
          {labels.ctaBoth}{" "}
          <Link
            href="/cruises"
            className="text-emerald-bay underline hover:text-emerald-bay/80 transition-colors"
          >
            {labels.browseCruisesLink}
          </Link>
          {" · "}
          <Link
            href={`/tours?region=${regions.join(",")}`}
            className="text-emerald-bay underline hover:text-emerald-bay/80 transition-colors"
          >
            {labels.browseToursLink}
          </Link>
        </p>
      ) : category === "cruise-reviews" ? (
        <p>
          {labels.ctaCruise}{" "}
          <Link
            href="/cruises"
            className="text-emerald-bay underline hover:text-emerald-bay/80 transition-colors"
          >
            {labels.browseCruisesLink}
          </Link>
        </p>
      ) : regions?.length ? (
        <p>
          {labels.ctaTours}{" "}
          <Link
            href={`/tours?region=${regions.join(",")}`}
            className="text-emerald-bay underline hover:text-emerald-bay/80 transition-colors"
          >
            {labels.browseToursLink}
          </Link>
        </p>
      ) : (
        <p>
          {labels.ctaFallback}{" "}
          <Link
            href="/tours"
            className="text-emerald-bay underline hover:text-emerald-bay/80 transition-colors"
          >
            {labels.browseToursLink}
          </Link>
          {" · "}
          <Link
            href="/contact"
            className="text-emerald-bay underline hover:text-emerald-bay/80 transition-colors"
          >
            {labels.getInTouchLink}
          </Link>
        </p>
      )}
    </div>
  )
}
