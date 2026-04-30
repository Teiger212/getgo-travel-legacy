"use client"
import { type BrandConfig, getBrandConfigFromHostname, getBrandFromHostname } from "@/lib/constants"

export function useBrand(): BrandConfig {
  if (typeof window === "undefined") return getBrandConfigFromHostname("")
  return getBrandConfigFromHostname(window.location.hostname)
}

export function useBrandName(): string {
  if (typeof window === "undefined") return getBrandFromHostname("")
  return getBrandFromHostname(window.location.hostname)
}
