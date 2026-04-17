"use client"

import { Heart } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { type MouseEvent, useState } from "react"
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
  // Increments on each click — keyed onto the Heart so the pop animation
  // remounts and re-fires every toggle (not just first save).
  const [popKey, setPopKey] = useState(0)

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    toggleItem({
      id: product.id,
      slug: product.slug,
      productType: product.productType,
    })
    trackShortlistSave({
      locale,
      pagePath,
      action: saved ? "remove" : "add",
      productType: product.productType,
      productSlug: product.slug,
    })
    setPopKey((k) => k + 1)
  }

  const label = saved ? t("ariaRemove", { name: product.name }) : t("aria", { name: product.name })

  if (surface === "card") {
    return (
      <button
        type="button"
        aria-label={label}
        aria-pressed={saved}
        data-hydrated={hydrated || undefined}
        onClick={onClick}
        className={cn(
          "absolute right-3 top-3 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full md:h-9 md:w-9",
          "bg-white text-foreground shadow-sm ring-1 ring-black/5",
          "transition-all duration-200 ease-out",
          "hover:scale-105 hover:shadow-md active:scale-95",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-bay",
          saved && "bg-emerald-bay text-white ring-emerald-bay/30 hover:bg-emerald-bay/95",
          className,
        )}
      >
        <Heart
          key={popKey}
          className="h-5 w-5 transition-transform duration-200 motion-safe:animate-shortlist-heart-pop md:h-4 md:w-4"
          fill={saved ? "currentColor" : "none"}
          strokeWidth={2}
        />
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
        "transition-all duration-200 ease-out active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-emerald-bay/40",
        "border-emerald-bay text-emerald-bay hover:bg-emerald-bay/5",
        saved && "border-emerald-bay bg-emerald-bay text-white hover:bg-emerald-bay/90",
        className,
      )}
    >
      <Heart
        key={popKey}
        className="h-4 w-4 motion-safe:animate-shortlist-heart-pop md:h-3.5 md:w-3.5"
        fill={saved ? "currentColor" : "none"}
        strokeWidth={2}
      />
      {/* Label stays constant — state is communicated by the heart fill +
          background color, not by text. Avoids layout shift across locales
          where "Saved" can be ~2× the width of "Save" (vi/zh/ja). */}
      {t("labelSave")}
    </button>
  )
}
