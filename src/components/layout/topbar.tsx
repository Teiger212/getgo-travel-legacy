"use client"

import { SiWhatsapp, SiZalo } from "@icons-pack/react-simple-icons"
import { Mail, Phone } from "lucide-react"
import { useTranslations } from "next-intl"
import { type SiteContact, socialIconMap } from "@/lib/contact"
import { cn } from "@/lib/utils"

interface TopbarProps {
  contact: SiteContact
  collapsed: boolean
}

const iconLinkCls =
  "inline-flex size-7 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"

export function Topbar({ contact, collapsed }: TopbarProps) {
  const t = useTranslations("topbar")

  return (
    <div
      className={cn(
        "hidden overflow-hidden bg-emerald-bay transition-[height,opacity] duration-300 ease-out motion-reduce:transition-none sm:block",
        collapsed ? "h-0 opacity-0" : "h-9 opacity-100",
      )}
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 text-[13px] text-white/90 sm:px-6 lg:px-8">
        <p className="hidden truncate font-medium md:block">{t("tagline")}</p>

        <div className="flex items-center gap-1">
          <a
            href={`tel:${contact.phone.replace(/\s/g, "")}`}
            className={iconLinkCls}
            aria-label={contact.phone}
          >
            <Phone className="size-4" aria-hidden="true" />
          </a>
          <a
            href={contact.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={iconLinkCls}
            aria-label="WhatsApp"
          >
            <SiWhatsapp className="size-4" aria-hidden="true" />
          </a>
          <a
            href={contact.zaloUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={iconLinkCls}
            aria-label="Zalo"
          >
            <SiZalo className="size-4" aria-hidden="true" />
          </a>
          <a
            href={`mailto:${contact.email}`}
            className="ml-1 inline-flex items-center gap-2 rounded-full px-2 py-1 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Mail className="size-4 shrink-0" aria-hidden="true" />
            <span className="hidden truncate sm:inline">{contact.email}</span>
          </a>
        </div>

        <div className="hidden items-center gap-1 lg:flex">
          {contact.socialLinks.map((social) => {
            const Icon = social.platform ? socialIconMap[social.platform] : undefined
            if (!Icon) return null
            return (
              <a
                key={social.url}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.platform ?? undefined}
                className={iconLinkCls}
              >
                <Icon className="size-4" aria-hidden="true" />
              </a>
            )
          })}
        </div>
      </div>
    </div>
  )
}
