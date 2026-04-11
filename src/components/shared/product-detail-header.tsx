import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { BestForBadge } from "@/components/shared/best-for-badge"
import { cn } from "@/lib/utils"

type MetaItem = {
  icon: LucideIcon
  label: ReactNode
  iconClassName?: string
}

type ProductDetailHeaderProps = {
  title: string
  meta: MetaItem[]
  bestFor?: { key: string; label: string }[]
  badges?: ReactNode
  wrapInFadeIn?: boolean
  metaGapClass?: string
  className?: string
}

export function ProductDetailHeader({
  title,
  meta,
  bestFor,
  badges,
  wrapInFadeIn,
  metaGapClass = "gap-1.5",
  className,
}: ProductDetailHeaderProps) {
  const content = (
    <>
      {badges && <div className="flex flex-wrap items-center gap-2">{badges}</div>}
      <h1
        className={cn(
          "text-3xl font-semibold tracking-tight text-foreground sm:text-4xl",
          badges && "mt-4",
        )}
      >
        {title}
      </h1>
      <div
        className={cn(
          "flex flex-wrap items-center gap-4 text-sm text-muted-foreground",
          wrapInFadeIn ? "mt-4" : "mt-3",
        )}
      >
        {meta.map((item, i) => {
          const Icon = item.icon
          return (
            <span key={i} className={cn("flex items-center", metaGapClass)}>
              <Icon className={cn("size-4", item.iconClassName)} />
              {item.label}
            </span>
          )
        })}
      </div>
      {bestFor && bestFor.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {bestFor.map((tag) => (
            <BestForBadge key={tag.key} label={tag.label} />
          ))}
        </div>
      )}
    </>
  )

  if (wrapInFadeIn) {
    return (
      <FadeIn direction="up" delay={0.1} className={cn("mt-8", className)}>
        {content}
      </FadeIn>
    )
  }

  return <div className={className}>{content}</div>
}
