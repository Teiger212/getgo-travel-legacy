import { headers } from "next/headers"
import { getBrandFromHostname } from "@/lib/constants"

/** Server component / generateMetadata / server action only. */
export async function getBrandName(): Promise<string> {
  const h = await headers()
  const host = h.get("host") ?? h.get("x-forwarded-host") ?? ""
  return getBrandFromHostname(host)
}
