import Link from "next/link"
import { Facebook, Instagram, Youtube, MapPin, Mail, Phone } from "lucide-react"

const companyLinks = [
  { href: "/about", label: "About" },
  { href: "/about#team", label: "Team" },
  { href: "/careers", label: "Careers" },
]

const cruiseLinks = [
  { href: "/cruises", label: "All Cruises" },
  { href: "/cruises?category=luxury", label: "Luxury" },
  { href: "/cruises?category=budget", label: "Budget" },
  { href: "/cruises?category=family", label: "Family" },
]

const resourceLinks = [
  { href: "/blog", label: "Blog" },
  { href: "/ha-long-bay-guide", label: "Ha Long Bay Guide" },
  { href: "/faq", label: "FAQ" },
  { href: "/travel-tips", label: "Travel Tips" },
]

const socialLinks = [
  { href: "https://facebook.com", label: "Facebook", icon: Facebook },
  { href: "https://instagram.com", label: "Instagram", icon: Instagram },
  { href: "https://youtube.com", label: "YouTube", icon: Youtube },
  { href: "https://tripadvisor.com", label: "TripAdvisor", icon: MapPin },
]

function FooterLinkGroup({
  title,
  links,
}: {
  title: string
  links: { href: string; label: string }[]
}) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-jade-mist">
        {title}
      </h3>
      <ul className="space-y-3">
        {links.map((link) => (
          <li key={link.href + link.label}>
            <Link
              href={link.href}
              className="text-sm text-white/70 transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer
      className="bg-midnight-karst text-white"
      role="contentinfo"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Main footer grid */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <FooterLinkGroup title="Company" links={companyLinks} />
          <FooterLinkGroup title="Cruises" links={cruiseLinks} />
          <FooterLinkGroup title="Resources" links={resourceLinks} />

          {/* Contact column */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-jade-mist">
              Contact
            </h3>
            <ul className="space-y-3">
              <li>
                <a
                  href="mailto:hello@getgotravel.com"
                  className="flex items-center gap-2 text-sm text-white/70 transition-colors hover:text-white"
                >
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  hello@getgotravel.com
                </a>
              </li>
              <li>
                <a
                  href="tel:+84123456789"
                  className="flex items-center gap-2 text-sm text-white/70 transition-colors hover:text-white"
                >
                  <Phone className="size-4 shrink-0" aria-hidden="true" />
                  +84 123 456 789
                </a>
              </li>
              <li>
                <span className="flex items-start gap-2 text-sm text-white/70">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  Tuan Chau Marina, Ha Long City, Quang Ninh, Vietnam
                </span>
              </li>
            </ul>

            {/* Social links */}
            <div className="mt-6 flex gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="flex size-9 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors hover:bg-white/20 hover:text-white"
                >
                  <social.icon className="size-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 border-t border-white/10 pt-8">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <p className="text-sm text-white/50">
              &copy; {currentYear} GetGo Travel. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-sm text-white/50">
              <Link
                href="/privacy"
                className="transition-colors hover:text-white"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="transition-colors hover:text-white"
              >
                Terms of Service
              </Link>
              <span>VNAT License: XX-XXXX</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
