import { SiFacebook, SiInstagram, SiTripadvisor, SiYoutube } from "@icons-pack/react-simple-icons"
import { Mail, MapPin, Phone } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"
import { Link } from "@/i18n/navigation"
import { getBrandName } from "@/lib/brand"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

const fallbackSocialLinks = [
  { platform: "Facebook", url: "https://www.facebook.com/GetGoTravel/" },
  {
    platform: "TripAdvisor",
    url: "https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html",
  },
]

const fallbackContact = {
  email: "info.getgotravel@gmail.com",
  phone: "+84 862 522 029",
  address: "17D P. Hàng Da, Hàng Bông, Hoàn Kiếm, Hà Nội",
}

const socialIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Facebook: SiFacebook,
  Instagram: SiInstagram,
  YouTube: SiYoutube,
  TripAdvisor: SiTripadvisor,
}

function FooterLinkGroup({
  title,
  links,
}: {
  title: string
  links: { href: string; label: string }[]
}) {
  return (
    <div>
      <h3 className="mb-5 text-sm font-semibold uppercase tracking-wider text-jade-mist">
        {title}
      </h3>
      <ul className="space-y-1.5">
        {links.map((link) => (
          <li key={link.href + link.label}>
            <Link
              href={link.href}
              className="inline-block py-1.5 text-sm text-white/70 transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export async function Footer() {
  const t = await getTranslations("footer")
  const tc = await getTranslations("common")

  const companyLinks = [
    { href: "/about", label: t("about") },
    { href: "/about#team", label: t("team") },
  ]

  const cruiseLinks = [{ href: "/cruises", label: t("allCruises") }]

  const tourLinks = [{ href: "/tours", label: t("allTours") }]

  const resourceLinks = [
    { href: "/blog", label: t("blog") },
    { href: "/explore", label: t("explore") },
  ]

  const locale = await getLocale()
  const [settings, brandName] = await Promise.all([getCachedSiteSettings(locale), getBrandName()])

  const contactEmail = settings?.contactEmail || fallbackContact.email
  const contactPhone = settings?.contactPhone || fallbackContact.phone
  const officeAddress = settings?.officeAddress || fallbackContact.address
  const socialLinks = settings?.socialLinks?.length ? settings.socialLinks : fallbackSocialLinks

  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-midnight-karst text-white" role="contentinfo">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        {/* Main footer grid */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-12">
          <FooterLinkGroup title={t("company")} links={companyLinks} />
          <FooterLinkGroup title={t("cruises")} links={cruiseLinks} />
          <FooterLinkGroup title={t("tours")} links={tourLinks} />
          <FooterLinkGroup title={t("resources")} links={resourceLinks} />

          {/* Contact column */}
          <div>
            <h3 className="mb-5 text-sm font-semibold uppercase tracking-wider text-jade-mist">
              {t("contact")}
            </h3>
            <ul className="space-y-1">
              <li>
                <a
                  href={`mailto:${contactEmail}`}
                  className="flex items-center gap-2 py-1.5 text-sm text-white/70 transition-colors hover:text-white"
                >
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  {contactEmail}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${contactPhone.replace(/\s/g, "")}`}
                  className="flex items-center gap-2 py-1.5 text-sm text-white/70 transition-colors hover:text-white"
                >
                  <Phone className="size-4 shrink-0" aria-hidden="true" />
                  {contactPhone}
                </a>
              </li>
              <li>
                <span className="flex items-start gap-2 py-1.5 text-sm text-white/70">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {officeAddress}
                </span>
              </li>
            </ul>

            {/* Social links */}
            <div className="mt-6 flex gap-3">
              {socialLinks
                .filter((social) => {
                  if (!social.url) return false
                  try {
                    const parsed = new URL(social.url)
                    const hostname = parsed.hostname.replace("www.", "")
                    // Skip bare domain URLs like "facebook.com" — only render real profile URLs
                    const knownPlatforms = [
                      "facebook.com",
                      "instagram.com",
                      "youtube.com",
                      "tripadvisor.com",
                    ]
                    if (!knownPlatforms.includes(hostname)) return true
                    // For known social platforms, require a path beyond just "/"
                    const pathSegments = parsed.pathname
                      .replace(/^\/|\/$/g, "")
                      .split("/")
                      .filter(Boolean)
                    return pathSegments.length > 0
                  } catch {
                    return false
                  }
                })
                .map((social) => {
                  const Icon = (social.platform && socialIconMap[social.platform]) || MapPin
                  return (
                    <a
                      key={social.platform}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.platform}
                      className="flex size-11 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </a>
                  )
                })}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 border-t border-white/10 pt-8">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <p className="text-sm text-white/50">
              &copy; {currentYear} {brandName}. {tc("allRightsReserved")}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/50">
              <Link href="/privacy" className="py-1 transition-colors hover:text-white">
                {t("privacyPolicy")}
              </Link>
              <Link href="/terms" className="py-1 transition-colors hover:text-white">
                {t("termsOfService")}
              </Link>
              <span className="py-1">{t("vnatLicense")}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
