import { Clock, Mail, MapPin, Phone, ShieldCheck } from "lucide-react"
import Image from "next/image"
import { getLocale, getTranslations } from "next-intl/server"
import { Link } from "@/i18n/navigation"
import { BRAND_EMAIL, BRAND_NAME } from "@/lib/constants"
import {
  FALLBACK_PHONE,
  FALLBACK_SOCIAL_LINKS,
  isValidSocialUrl,
  socialIconMap,
} from "@/lib/contact"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

export async function Footer() {
  const t = await getTranslations("footer")
  const tc = await getTranslations("common")

  const locale = await getLocale()
  const settings = await getCachedSiteSettings(locale)
  const brandName = BRAND_NAME

  const contactEmail = settings?.contactEmail || BRAND_EMAIL
  const contactPhone = settings?.contactPhone || FALLBACK_PHONE
  const socialLinks = (
    settings?.socialLinks?.length ? settings.socialLinks : FALLBACK_SOCIAL_LINKS
  ).filter(isValidSocialUrl)

  const currentYear = new Date().getFullYear()

  const linkCls = "block py-1.5 text-sm text-white/65 transition-colors hover:text-white"
  const contactRowCls = "flex items-start gap-2 py-1.5 text-sm text-white/65"
  const headingCls = "mb-3 text-base font-semibold text-white"

  return (
    <footer className="bg-midnight-karst text-white" role="contentinfo">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-5 lg:gap-x-10">
          {/* Brand column */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" aria-label={`${brandName} — home`} className="flex items-center gap-2.5">
              <Image
                src="/images/logo.svg"
                alt=""
                width={40}
                height={40}
                className="h-9 w-auto object-contain"
              />
              <span className="font-serif text-lg font-bold uppercase tracking-wide text-white">
                {brandName}
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/65">{t("blurb")}</p>
            <a
              href={`mailto:${contactEmail}`}
              className="mt-4 flex items-center gap-2 py-1.5 text-sm text-white/65 transition-colors hover:text-white"
            >
              <Mail className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{contactEmail}</span>
            </a>
            <p className={contactRowCls}>
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{t("registeredCompany")}</span>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {socialLinks.map((social, index) => {
                const Icon = social.platform ? socialIconMap[social.platform] : undefined
                if (!Icon) return null
                return (
                  <a
                    key={social.platform ?? social.url ?? String(index)}
                    href={social.url ?? ""}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.platform ?? undefined}
                    className="flex size-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition-colors hover:border-white/40 hover:text-white"
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </a>
                )
              })}
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className={headingCls}>{t("explore")}</h3>
            <Link href="/explore" className={linkCls}>
              {t("destinations")}
            </Link>
            <Link href="/tours" className={linkCls}>
              {t("tours")}
            </Link>
            <Link href="/cruises" className={linkCls}>
              {t("halongCruises")}
            </Link>
            <Link href="/guides" className={linkCls}>
              {t("travelGuides")}
            </Link>
          </div>

          {/* Company */}
          <div>
            <h3 className={headingCls}>{t("company")}</h3>
            <Link href="/about" className={linkCls}>
              {t("aboutUs")}
            </Link>
            <Link href="/about#team" className={linkCls}>
              {t("ourTeam")}
            </Link>
            <Link href="/blog" className={linkCls}>
              {t("blog")}
            </Link>
            <Link href="/contact" className={linkCls}>
              {t("contactUs")}
            </Link>
          </div>

          {/* Support */}
          <div>
            <h3 className={headingCls}>{t("support")}</h3>
            <Link href="/faq" className={linkCls}>
              {t("faqs")}
            </Link>
            <Link href="/terms" className={linkCls}>
              {t("terms")}
            </Link>
            <Link href="/privacy" className={linkCls}>
              {t("privacyPolicy")}
            </Link>
          </div>

          {/* Local support */}
          <div className="col-span-2 lg:col-span-1">
            <h3 className={headingCls}>{t("localSupportTitle")}</h3>
            <p className="max-w-xs text-sm leading-relaxed text-white/65">
              {t("localSupportBlurb")}
            </p>
            <a
              href={`tel:${contactPhone.replace(/\s/g, "")}`}
              className="mt-3 flex items-center gap-2 py-1.5 text-sm text-white/65 transition-colors hover:text-white"
            >
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              {contactPhone}
            </a>
            <p className={contactRowCls}>
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{t("address")}</span>
            </p>
            <p className={contactRowCls}>
              <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{t("hours")}</span>
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-center">
          <p className="text-sm text-white/55">
            &copy; {currentYear} {brandName}. {tc("allRightsReserved")}
          </p>
          <p className="mt-2 font-serif text-sm italic text-white/55">{t("heartLine")}</p>
          <p className="mt-2 text-xs text-white/35">{t("vnatLicense")}</p>
        </div>
      </div>
    </footer>
  )
}
