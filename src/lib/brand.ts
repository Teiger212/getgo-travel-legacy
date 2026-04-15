import { headers } from "next/headers"
import { type BrandConfig, getBrandConfigFromHostname } from "@/lib/constants"

/**
 * Resolve the active brand (name + contact email) from the incoming request
 * hostname. Server component / generateMetadata / server action only.
 *
 * Destructure what you need: `const { name, email } = await getBrand()`.
 */
export async function getBrand(): Promise<BrandConfig> {
  const h = await headers()
  const host = h.get("host") ?? h.get("x-forwarded-host") ?? ""
  return getBrandConfigFromHostname(host)
}
