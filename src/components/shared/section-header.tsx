import type { ReactNode } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { cn } from "@/lib/utils"

export interface SectionHeaderProps {
  title: string
  subtitle?: string
  centered?: boolean
  label?: string
  icon?: ReactNode
  className?: string
}

export function SectionHeader({
  title,
  subtitle,
  centered,
  label,
  icon,
  className,
}: SectionHeaderProps) {
  return (
    <FadeIn className={cn(centered && "text-center", className)}>
      {(label || icon) && (
        <div
          className={cn(
            "mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-emerald-bay",
            centered && "justify-center",
          )}
        >
          {icon}
          {label && <span>{label}</span>}
        </div>
      )}
      <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{title}</h2>
      {subtitle && (
        <p
          className={cn(
            "mt-4 text-lg leading-relaxed text-muted-foreground",
            centered && "mx-auto max-w-2xl",
          )}
        >
          {subtitle}
        </p>
      )}
    </FadeIn>
  )
}
