"use client"

import { useLocale, useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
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
  const { items, count, remove } = useShortlist()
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
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t("title")}</SheetTitle>
        </SheetHeader>

        <div className="px-4 pb-6">
          {count === 0 ? (
            <p className="mt-8 text-sm text-muted-foreground">{t("empty")}</p>
          ) : showForm ? (
            <ShortlistEmailForm
              onSuccess={() => {
                setShowForm(false)
                onOpenChange(false)
              }}
            />
          ) : loading && resolved.length === 0 ? (
            <ul className="mt-4 space-y-4" aria-busy="true">
              {items.map((i) => (
                <li key={i.id} className="flex gap-3">
                  <div className="h-16 w-24 flex-none animate-pulse rounded-lg bg-neutral-200" />
                  <div className="min-w-0 flex-1 space-y-2 py-1">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-200" />
                    <div className="h-3 w-1/3 animate-pulse rounded bg-neutral-200" />
                    <div className="h-3 w-16 animate-pulse rounded bg-neutral-100" />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <ul className="mt-4 space-y-4">
                {resolved.map((r) => {
                  const detailHref = `/${r._type === "cruise" ? "cruises" : "tours"}/${r.slug.current}`
                  return (
                    <li key={r._id} className="flex gap-3">
                      {r.imageUrl && (
                        // biome-ignore lint/performance/noImgElement: drawer preview from absolute Sanity URL
                        <img
                          src={r.imageUrl}
                          alt=""
                          className="h-16 w-24 flex-none rounded-lg bg-neutral-100 object-cover"
                          style={
                            r.lqip
                              ? {
                                  backgroundImage: `url(${r.lqip})`,
                                  backgroundSize: "cover",
                                  backgroundPosition: "center",
                                }
                              : undefined
                          }
                          loading="lazy"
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
                          className="mt-1 text-xs text-muted-foreground underline hover:text-foreground"
                        >
                          {t("removeLabel")}
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <Button
                type="button"
                onClick={() => setShowForm(true)}
                disabled={count === 0}
                className="mt-6 w-full"
              >
                {t("emailMe")}
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
