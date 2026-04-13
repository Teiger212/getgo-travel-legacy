"use client"

import { useLocale } from "next-intl"
import { useCallback, useEffect, useState } from "react"
import {
  KEY,
  type ShortlistItem,
  type ShortlistState,
  clearShortlist,
  readShortlist,
  writeShortlist,
} from "@/lib/shortlist/storage"

const EMPTY: ShortlistState = { items: [], locale: "en", version: 1 }

export function useShortlist() {
  const locale = useLocale() as ShortlistState["locale"]
  const [state, setState] = useState<ShortlistState>(EMPTY)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setState(readShortlist())
    setHydrated(true)
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setState(readShortlist())
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const toggleItem = useCallback(
    (item: Omit<ShortlistItem, "savedAt">) => {
      setState((current) => {
        const exists = current.items.some((i) => i.id === item.id)
        const items = exists
          ? current.items.filter((i) => i.id !== item.id)
          : [...current.items, { ...item, savedAt: Date.now() }]
        const next: ShortlistState = { ...current, items, locale }
        writeShortlist(next)
        return next
      })
    },
    [locale],
  )

  const remove = useCallback(
    (id: string) => {
      setState((current) => {
        const next: ShortlistState = {
          ...current,
          items: current.items.filter((i) => i.id !== id),
          locale,
        }
        writeShortlist(next)
        return next
      })
    },
    [locale],
  )

  const clear = useCallback(() => {
    clearShortlist()
    setState({ ...EMPTY, locale })
  }, [locale])

  const isSaved = useCallback(
    (id: string) => state.items.some((i) => i.id === id),
    [state.items],
  )

  return {
    items: state.items,
    count: state.items.length,
    isSaved,
    toggleItem,
    remove,
    clear,
    hydrated,
  }
}
