"use client"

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
          <div className="flex-1 px-4 pb-6">
            <p className="mt-8 text-sm text-muted-foreground">{t("empty")}</p>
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
            <div className="flex items-center justify-between px-4 pt-4 text-xs text-muted-foreground">
              <span>{t("itemsCount", { count })}</span>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button type="button" className="cursor-pointer underline hover:text-destructive">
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

            <div className="flex-1 overflow-y-auto px-4 pt-3">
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
                  {resolved.map((r) => {
                    const detailHref = `/${r._type === "cruise" ? "cruises" : "tours"}/${r.slug.current}`
                    return (
                      <li key={r._id} className="flex gap-3">
                        {r.imageUrl && (
                          <Image
                            src={r.imageUrl}
                            alt=""
                            width={96}
                            height={64}
                            className="h-16 w-24 flex-none rounded-lg bg-neutral-200 object-cover"
                            {...(r.lqip
                              ? { placeholder: "blur" as const, blurDataURL: r.lqip }
                              : {})}
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <Link
                            href={detailHref}
                            onClick={() => onOpenChange(false)}
                            className="block truncate font-medium text-foreground hover:text-emerald-bay"
                          >
                            {r.name}
                          </Link>
                          {typeof r.price === "number" && (
                            <p className="text-xs text-muted-foreground">${r.price}</p>
                          )}
                          <button
                            type="button"
                            onClick={() => remove(r._id)}
                            className="mt-1 cursor-pointer text-xs text-muted-foreground underline hover:text-foreground"
                          >
                            {t("removeLabel")}
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <div className="shrink-0 px-4 py-4">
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
