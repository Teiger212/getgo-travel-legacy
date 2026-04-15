"use client"

import { Heart } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import type { MouseEvent } from "react"
import { useShortlist } from "@/hooks/use-shortlist"
import { usePathname } from "@/i18n/navigation"
import { trackShortlistSave } from "@/lib/analytics/events"
import { cn } from "@/lib/utils"

interface SaveButtonProps {
  product: {
    id: string
    slug: string
    productType: "cruise" | "tour"
    name: string
  }
  surface: "card" | "detail"
  className?: string
}

export function SaveButton({ product, surface, className }: SaveButtonProps) {
  const t = useTranslations("shortlist.saveButton")
  const locale = useLocale()
  const pagePath = usePathname()
  const { isSaved, toggleItem, hydrated } = useShortlist()
  const saved = hydrated && isSaved(product.id)

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    // Read fresh — `saved` is gated on `hydrated` for SSR-safe rendering, but
    // the click can fire before hydration commits, which would mis-label a
    // remove as an add in analytics. toggleItem already re-reads from storage.
    const wasSaved = isSaved(product.id)
    toggleItem({
      id: product.id,
      slug: product.slug,
      productType: product.productType,
    })
    trackShortlistSave({
      locale,
      pagePath,
      action: wasSaved ? "remove" : "add",
      productType: product.productType,
      productSlug: product.slug,
    })
  }

  const label = saved ? t("ariaRemove", { name: product.name }) : t("aria", { name: product.name })

  if (surface === "card") {
    return (
      <button
        type="button"
        aria-label={label}
        aria-pressed={saved}
        onClick={onClick}
        className={cn(
          "absolute right-3 top-3 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full md:h-9 md:w-9",
          "bg-white/90 shadow-md backdrop-blur-sm transition-transform",
          "hover:scale-105 focus-visible:outline-2 focus-visible:outline-emerald-bay",
          saved && "bg-emerald-bay text-white",
          className,
        )}
      >
        <Heart className="h-5 w-5 md:h-4 md:w-4" fill={saved ? "currentColor" : "none"} />
      </button>
    )
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={saved}
      onClick={onClick}
      className={cn(
        "inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium md:px-3 md:py-2 md:text-xs",
        "border-emerald-bay text-emerald-bay hover:bg-emerald-bay/5",
        saved && "bg-emerald-bay text-white hover:bg-emerald-bay/90",
        className,
      )}
    >
      <Heart className="h-4 w-4 md:h-3.5 md:w-3.5" fill={saved ? "currentColor" : "none"} />
      {saved ? t("labelSaved") : t("labelSave")}
    </button>
  )
}
