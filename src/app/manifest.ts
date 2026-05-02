import type { MetadataRoute } from "next"
import { BRAND_NAME } from "@/lib/constants"

const brandName = BRAND_NAME

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${brandName} - Vietnam Travel Agency`,
    short_name: brandName,
    description: `Discover Vietnam with ${brandName} — curated cruises, guided tours, and travel experiences with transparent pricing and local expertise.`,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0F766E",
    icons: [
      { src: "/favicon.ico", sizes: "32x32", type: "image/x-icon" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  }
}
