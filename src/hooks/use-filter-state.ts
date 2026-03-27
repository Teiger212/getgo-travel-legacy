"use client"

import { useSearchParams } from "next/navigation"
import { useCallback } from "react"
import { usePathname, useRouter } from "@/i18n/navigation"

interface UseFilterStateOptions {
  /** Param keys to track for active filter count */
  filterKeys: string[]
  /** Sort param values that should be treated as "default" (deleted from URL) */
  defaultSortValues?: string[]
}

interface UseFilterStateReturn {
  searchParams: URLSearchParams
  sort: string
  /** Get comma-separated param as string array */
  getParamValues: (key: string) => string[]
  /** Set a single-value param (e.g., sort) */
  setParam: (key: string, value: string) => void
  /** Toggle a value in a multi-value param */
  handleMultiChange: (key: string, value: string, checked: boolean) => void
  /** Clear all params */
  clearFilters: () => void
  /** Number of filter keys that have active selections */
  activeCount: number
  hasActiveFilters: boolean
}

export function useFilterState(options: UseFilterStateOptions): UseFilterStateReturn {
  const { filterKeys, defaultSortValues = ["rating"] } = options
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const sort = searchParams.get("sort") ?? "rating"

  const getParamValues = useCallback(
    (key: string): string[] => {
      const v = searchParams.get(key) ?? ""
      return v ? v.split(",").filter(Boolean) : []
    },
    [searchParams],
  )

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (
        value === "all" ||
        value === "" ||
        (key === "sort" && defaultSortValues.includes(value))
      ) {
        params.delete(key)
      } else {
        params.set(key, value)
      }
      const query = params.toString()
      router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false })
    },
    [searchParams, router, pathname, defaultSortValues],
  )

  const handleMultiChange = useCallback(
    (key: string, value: string, checked: boolean) => {
      const params = new URLSearchParams(searchParams.toString())
      const current = params.get(key) ?? ""
      const values = current ? current.split(",").filter(Boolean) : []
      const updated = checked ? [...values, value] : values.filter((v) => v !== value)
      if (updated.length === 0) {
        params.delete(key)
      } else {
        params.set(key, updated.join(","))
      }
      const query = params.toString()
      router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false })
    },
    [searchParams, router, pathname],
  )

  const clearFilters = useCallback(() => {
    router.replace(pathname, { scroll: false })
  }, [router, pathname])

  const activeCount = filterKeys.reduce(
    (count, key) => count + (getParamValues(key).length > 0 ? 1 : 0),
    0,
  )

  return {
    searchParams,
    sort,
    getParamValues,
    setParam,
    handleMultiChange,
    clearFilters,
    activeCount,
    hasActiveFilters: activeCount > 0,
  }
}
