"use client"

import { Heart } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { useShortlist } from "@/hooks/use-shortlist"
import { cn } from "@/lib/utils"
import { ShortlistDrawer } from "./shortlist-drawer"

interface ShortlistBadgeProps {
  className?: string
}

export function ShortlistBadge({ className }: ShortlistBadgeProps) {
  const t = useTranslations("shortlist.badge")
  const { count, hydrated } = useShortlist()
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("aria", { count })}
        className={cn(
          "relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary hover:text-emerald-bay focus-visible:outline-2 focus-visible:outline-emerald-bay",
          className,
        )}
      >
        <Heart className="size-5" />
        {hydrated && count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-bay px-1.5 text-[11px] font-semibold text-white">
            {count}
          </span>
        )}
      </button>
      <ShortlistDrawer open={open} onOpenChange={setOpen} />
    </>
  )
}
