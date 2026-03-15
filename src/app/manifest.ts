import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GetGo Travel - Ha Long Bay Cruises",
    short_name: "GetGo Travel",
    description:
      "Discover and book personally vetted Ha Long Bay cruises with transparent pricing and local expertise.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0F766E",
    icons: [
      { src: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  }
}
