import { SiFacebook, SiInstagram, SiTripadvisor, SiYoutube } from "@icons-pack/react-simple-icons"
import { Mail, MapPin, Phone } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"
import { Link } from "@/i18n/navigation"
import { getBrand } from "@/lib/brand"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

const fallbackSocialLinks = [
  { platform: "Facebook", url: "https://www.facebook.com/GetGoTravel/" },
  {
    platform: "TripAdvisor",
    url: "https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html",
  },
]

const fallbackPhone = "+84 862 522 029"

const socialIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Facebook: SiFacebook,
  Instagram: SiInstagram,
  YouTube: SiYoutube,
  TripAdvisor: SiTripadvisor,
}

function isValidSocialUrl(social: { url?: string | null }): boolean {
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

export async function Footer() {
  const t = await getTranslations("footer")
  const tc = await getTranslations("common")

  const locale = await getLocale()
  const [settings, brand] = await Promise.all([getCachedSiteSettings(locale), getBrand()])
  const brandName = brand.name

  const contactEmail = settings?.contactEmail || brand.email
  const contactPhone = settings?.contactPhone || fallbackPhone
  const socialLinks = (
    settings?.socialLinks?.length ? settings.socialLinks : fallbackSocialLinks
  ).filter(isValidSocialUrl)

  const currentYear = new Date().getFullYear()

  const linkCls = "block py-1 text-sm text-white/60 transition-colors hover:text-white/90"
  const contactCls =
    "flex items-center gap-2 py-1 text-sm text-white/60 transition-colors hover:text-white/90"
  const headingCls = "mb-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-jade-mist/80"

  return (
    <footer className="bg-midnight-karst text-white" role="contentinfo">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
        {/*
          Flat 4-col CSS grid.
          Mobile (grid-cols-2): Discover fills cols 1-2, then Company section below.
          Desktop (lg:grid-cols-4): Discover cols 1-2, Company cols 3-4 — same row band.
          Headers explicit at row-start-1; content at row-start-2/3.
        */}
        <div className="grid grid-cols-2 gap-x-6 lg:grid-cols-4 lg:gap-x-10">
          <h3 className={`col-span-2 ${headingCls}`}>{t("discover")}</h3>

          <Link href="/cruises" className={linkCls}>
            {t("allCruises")}
          </Link>
          <Link href="/guides" className={linkCls}>
            {t("guides")}
          </Link>
          <Link href="/tours" className={linkCls}>
            {t("allTours")}
          </Link>
          <Link href="/blog" className={linkCls}>
            {t("blog")}
          </Link>
          <Link href="/explore" className={linkCls}>
            {t("explore")}
          </Link>
          <Link href="/faq" className={linkCls}>
            {t("faq")}
          </Link>

          <h3
            className={`col-span-2 mt-5 ${headingCls} lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:mt-0`}
          >
            {t("company")}
          </h3>

          {/* Col 3 — nav links */}
          <Link
            href="/about"
            className={`col-span-2 ${linkCls} lg:col-span-1 lg:col-start-3 lg:row-start-2`}
          >
            {t("about")}
          </Link>
          <Link
            href="/about#team"
            className={`col-span-2 ${linkCls} lg:col-span-1 lg:col-start-3 lg:row-start-3`}
          >
            {t("team")}
          </Link>

          {/* Social icons — under Team */}
          <div className="col-span-2 mt-2 flex items-center gap-4 lg:col-span-1 lg:col-start-3 lg:row-start-4 lg:mt-1">
            {socialLinks.map((social, index) => {
              const Icon = (social.platform && socialIconMap[social.platform]) || MapPin
              return (
                <a
                  key={social.platform ?? social.url ?? String(index)}
                  href={social.url ?? ""}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.platform ?? undefined}
                  className="text-white/40 transition-colors hover:text-white/80"
                >
                  <Icon className="size-4" aria-hidden="true" />
                </a>
              )
            })}
          </div>

          {/* Col 4 — contact */}
          <a
            href={`mailto:${contactEmail}`}
            className={`col-span-2 mt-5 ${contactCls} lg:col-span-1 lg:col-start-4 lg:row-start-2 lg:mt-0`}
          >
            <Mail className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{contactEmail}</span>
          </a>
          <a
            href={`tel:${contactPhone.replace(/\s/g, "")}`}
            className={`col-span-2 ${contactCls} lg:col-span-1 lg:col-start-4 lg:row-start-3`}
          >
            <Phone className="size-3.5 shrink-0" aria-hidden="true" />
            {contactPhone}
          </a>
        </div>

        {/* Bottom bar */}
        <div className="mt-4 border-t border-white/[0.07] pt-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-white/40">
              &copy; {currentYear} {brandName}. {tc("allRightsReserved")}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/40">
              <Link href="/privacy" className="transition-colors hover:text-white/60">
                {t("privacyPolicy")}
              </Link>
              <Link href="/terms" className="transition-colors hover:text-white/60">
                {t("termsOfService")}
              </Link>
              <span>{t("vnatLicense")}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
