"use client"

import { useLocale } from "next-intl"
import { useCallback, useEffect, useState, useSyncExternalStore } from "react"
import {
  clearShortlist,
  getShortlistServerSnapshot,
  getShortlistSnapshot,
  type ShortlistItem,
  type ShortlistState,
  subscribeShortlist,
  writeShortlist,
} from "@/lib/shortlist/storage"

export function useShortlist() {
  const locale = useLocale() as ShortlistState["locale"]
  const state = useSyncExternalStore(
    subscribeShortlist,
    getShortlistSnapshot,
    getShortlistServerSnapshot,
  )

  // SSR returns DEFAULT_STATE; flip hydrated after mount so consumers can
  // suppress pre-hydration "Saved" labels that would otherwise flash.
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    setHydrated(true)
  }, [])

  const toggleItem = useCallback(
    (item: Omit<ShortlistItem, "savedAt">) => {
      const current = getShortlistSnapshot()
      const exists = current.items.some((i) => i.id === item.id)
      const items = exists
        ? current.items.filter((i) => i.id !== item.id)
        : [...current.items, { ...item, savedAt: Date.now() }]
      writeShortlist({ ...current, items, locale })
    },
    [locale],
  )

  const remove = useCallback(
    (id: string) => {
      const current = getShortlistSnapshot()
      writeShortlist({ ...current, items: current.items.filter((i) => i.id !== id), locale })
    },
    [locale],
  )

  const clear = useCallback(() => {
    clearShortlist()
  }, [])

  const isSaved = useCallback((id: string) => state.items.some((i) => i.id === id), [state.items])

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
