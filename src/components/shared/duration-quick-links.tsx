import { Link } from "@/i18n/navigation"

export interface DurationLink {
  href: string
  label: string
  count: number
  active: boolean
}

interface DurationQuickLinksProps {
  allHref: string
  allLabel: string
  allCount: number
  activeDuration: string | null
  links: DurationLink[]
}

export function DurationQuickLinks({
  allHref,
  allLabel,
  allCount,
  activeDuration,
  links,
}: DurationQuickLinksProps) {
  if (links.length === 0) return null

  const allActive = activeDuration === null

  return (
    <div className="mt-4 mb-6 -mx-4 px-4 sm:mx-0 sm:px-0">
      <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
        <Link
          href={allHref}
          className={[
            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
            allActive
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background text-muted-foreground hover:border-primary hover:text-primary",
          ].join(" ")}
        >
          {allLabel}
          <span className={["text-xs", allActive ? "opacity-75" : "opacity-60"].join(" ")}>
            ({allCount})
          </span>
        </Link>
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={[
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              link.active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:border-primary hover:text-primary",
            ].join(" ")}
          >
            {link.label}
            <span className={["text-xs", link.active ? "opacity-75" : "opacity-60"].join(" ")}>
              ({link.count})
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
