import { SiFacebook, SiInstagram, SiTripadvisor, SiYoutube } from "@icons-pack/react-simple-icons"

export const FALLBACK_PHONE = "+84 862 522 029"

export const FALLBACK_SOCIAL_LINKS = [
  { platform: "Facebook", url: "https://www.facebook.com/GetGoTravel/" },
  {
    platform: "TripAdvisor",
    url: "https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html",
  },
]

export const socialIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Facebook: SiFacebook,
  Instagram: SiInstagram,
  YouTube: SiYoutube,
  TripAdvisor: SiTripadvisor,
}

export interface SocialLink {
  platform: string | null
  url: string
}

export interface SiteContact {
  phone: string
  email: string
  whatsappUrl: string
  zaloUrl: string
  socialLinks: SocialLink[]
}

export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, "")
}

export function isValidSocialUrl(social: { url?: string | null }): boolean {
  if (!social.url) return false
  try {
    const parsed = new URL(social.url)
    const hostname = parsed.hostname.replace("www.", "")
    const knownPlatforms = ["facebook.com", "instagram.com", "youtube.com", "tripadvisor.com"]
    if (!knownPlatforms.includes(hostname)) return true
    return (
      parsed.pathname
        .replace(/^\/|\/$/g, "")
        .split("/")
        .filter(Boolean).length > 0
    )
  } catch {
    return false
  }
}
