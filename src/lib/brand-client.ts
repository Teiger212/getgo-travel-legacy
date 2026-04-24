"use client"
import { getBrandFromHostname } from "@/lib/constants"

export function useBrandName(): string {
  if (typeof window === "undefined") return getBrandFromHostname("")
  return getBrandFromHostname(window.location.hostname)
}
