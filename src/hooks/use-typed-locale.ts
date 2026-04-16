"use client"

import { useLocale } from "next-intl"
import type { Locale } from "@/i18n/config"

/**
 * Typed wrapper around `useLocale()` that returns the app's `Locale` union
 * instead of `string`. next-intl's `useLocale` returns `string` because the
 * library is locale-agnostic, but our app constrains locales to the 5 defined
 * in `i18n/config.ts`.
 */
export function useTypedLocale(): Locale {
  return useLocale() as Locale
}
