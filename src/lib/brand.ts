import { headers } from "next/headers"
import { type BrandConfig, getBrandConfigFromHostname } from "@/lib/constants"

/**
 * Resolve the active brand from the incoming request hostname.
 * Server component / generateMetadata / server action only.
 */
export async function getBrand(): Promise<BrandConfig> {
  const h = await headers()
  const host = h.get("host") ?? h.get("x-forwarded-host") ?? ""
  return getBrandConfigFromHostname(host)
}

/** Convenience — just the display name. */
export async function getBrandName(): Promise<string> {
  return (await getBrand()).name
}

/** Convenience — the customer-facing contact email for the active brand. */
export async function getBrandEmail(): Promise<string> {
  return (await getBrand()).email
}
