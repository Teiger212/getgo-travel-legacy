"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Heart, X } from "lucide-react"
import Image from "next/image"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useShortlist } from "@/hooks/use-shortlist"
import { Link } from "@/i18n/navigation"
import { ShortlistEmailForm } from "./shortlist-email-form"

interface ResolvedItem {
  _id: string
  _type: string
  slug: { current: string }
  name: string
  price?: number
  imageUrl?: string
  lqip?: string
}

interface ShortlistDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ShortlistDrawer({ open, onOpenChange }: ShortlistDrawerProps) {
  const t = useTranslations("shortlist.drawer")
  const locale = useLocale()
  const { items, count, remove, clear } = useShortlist()
  const [resolved, setResolved] = useState<ResolvedItem[]>([])
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    if (!open || items.length === 0) {
      setResolved([])
      setLoading(false)
      return
    }
    const ids = items.map((i) => i.id).join(",")
    let cancelled = false
    setLoading(true)
    fetch(`/api/shortlist/resolve?ids=${ids}&lang=${locale}`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items: ResolvedItem[] }) => {
        if (!cancelled) {
          setResolved(data.items ?? [])
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolved([])
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [open, items, locale])

  useEffect(() => {
    // Reset the email form whenever the drawer closes so re-open returns to the list.
    if (!open) setShowForm(false)
  }, [open])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col sm:max-w-md"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <SheetHeader>
          <SheetTitle>{t("title")}</SheetTitle>
        </SheetHeader>

        {count === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 pb-12 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
              <Heart className="h-7 w-7 text-muted-foreground" strokeWidth={1.75} />
            </div>
            <p className="max-w-[28ch] text-sm text-muted-foreground">{t("empty")}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Link
                href="/cruises"
                onClick={() => onOpenChange(false)}
                className="inline-flex min-h-11 items-center rounded-full border border-emerald-bay/30 bg-white px-4 py-2 text-sm font-medium text-emerald-bay transition-colors hover:bg-emerald-bay/5"
              >
                {t("browseCruises")}
              </Link>
              <Link
                href="/tours"
                onClick={() => onOpenChange(false)}
                className="inline-flex min-h-11 items-center rounded-full border border-emerald-bay/30 bg-white px-4 py-2 text-sm font-medium text-emerald-bay transition-colors hover:bg-emerald-bay/5"
              >
                {t("browseTours")}
              </Link>
            </div>
          </div>
        ) : showForm ? (
          <div className="flex-1 overflow-y-auto px-4 pb-6">
            <ShortlistEmailForm
              onSuccess={() => {
                setShowForm(false)
                onOpenChange(false)
              }}
            />
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-border px-4 pb-3 pt-2 text-xs text-muted-foreground">
              <span className="font-medium">{t("itemsCount", { count })}</span>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    type="button"
                    className="cursor-pointer rounded transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-bay"
                  >
                    {t("clearAll")}
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("clearConfirmTitle")}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("clearConfirmDescription", { count })}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("clearConfirmCancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={clear}
                      className="bg-destructive text-white hover:bg-destructive/90"
                    >
                      {t("clearConfirmAction")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3">
              {loading && resolved.length === 0 ? (
                <ul className="space-y-4" aria-busy="true">
                  {items.map((i) => (
                    <li key={i.id} className="flex gap-3">
                      <Skeleton className="h-16 w-24 flex-none rounded-lg" />
                      <div className="min-w-0 flex-1 space-y-2 py-1">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/3" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="space-y-4">
                  <AnimatePresence initial={false}>
                    {resolved.map((r) => {
                      const detailHref = `/${r._type === "cruise" ? "cruises" : "tours"}/${r.slug.current}`
                      return (
                        <motion.li
                          key={r._id}
                          layout
                          initial={false}
                          exit={{
                            opacity: 0,
                            x: 24,
                            transition: { duration: 0.22, ease: [0.25, 1, 0.5, 1] },
                          }}
                          className="group flex gap-3"
                        >
                          {r.imageUrl && (
                            <Link
                              href={detailHref}
                              onClick={() => onOpenChange(false)}
                              tabIndex={-1}
                              aria-hidden="true"
                              className="flex-none overflow-hidden rounded-lg"
                            >
                              <Image
                                src={r.imageUrl}
                                alt=""
                                width={96}
                                height={64}
                                className="h-16 w-24 bg-neutral-200 object-cover transition-transform duration-300 group-hover:scale-105"
                                {...(r.lqip
                                  ? { placeholder: "blur" as const, blurDataURL: r.lqip }
                                  : {})}
                              />
                            </Link>
                          )}
                          <div className="min-w-0 flex-1">
                            <Link
                              href={detailHref}
                              onClick={() => onOpenChange(false)}
                              className="block truncate font-medium text-foreground transition-colors hover:text-emerald-bay focus-visible:outline-none focus-visible:text-emerald-bay focus-visible:underline"
                            >
                              {r.name}
                            </Link>
                            {typeof r.price === "number" && (
                              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                ${r.price}
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={() => remove(r._id)}
                              className="mt-1.5 inline-flex cursor-pointer items-center gap-1 rounded text-xs text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-bay"
                            >
                              <X className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                              {t("removeLabel")}
                            </button>
                          </div>
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            <div className="shrink-0 border-t border-border px-4 py-4">
              <Button
                type="button"
                onClick={() => setShowForm(true)}
                disabled={count === 0}
                className="w-full"
              >
                {t("emailMe")}
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
