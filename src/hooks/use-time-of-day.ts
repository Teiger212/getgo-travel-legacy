"use client"

import { useMemo } from "react"

export type TimeOfDay = "dawn" | "morning" | "afternoon" | "golden" | "dusk" | "night"

export function useTimeOfDay(): TimeOfDay {
  return useMemo(() => {
    const hour = new Date().getHours()
    if (hour >= 5 && hour < 7) return "dawn"
    if (hour >= 7 && hour < 12) return "morning"
    if (hour >= 12 && hour < 16) return "afternoon"
    if (hour >= 16 && hour < 18) return "golden"
    if (hour >= 18 && hour < 20) return "dusk"
    return "night"
  }, [])
}
