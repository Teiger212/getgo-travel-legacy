"use client"
import { getBrandFromHostname } from "@/lib/constants"

/** Client component hook. Returns brand name from current hostname. */
export function useBrandName(): string {
  if (typeof window === "undefined") return getBrandFromHostname("")
  return getBrandFromHostname(window.location.hostname)
}
