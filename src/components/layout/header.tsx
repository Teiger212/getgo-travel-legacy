"use client"

import { Menu } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { useCallback, useState } from "react"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { MobileNav } from "@/components/layout/mobile-nav"
import { ShortlistBadge } from "@/components/shortlist/shortlist-badge"
import { Button } from "@/components/ui/button"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"
import { navLinks } from "@/data/navigation"
import { Link, usePathname } from "@/i18n/navigation"
import { useBrandName } from "@/lib/brand-client"
import { cn } from "@/lib/utils"

export function Header() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const t = useTranslations("nav")
  const pathname = usePathname()
  const brandName = useBrandName()

  const links = navLinks.map((link) => ({ href: link.href, label: t(link.labelKey) }))

  const handleMobileNavChange = useCallback((open: boolean) => {
    setMobileNavOpen(open)
  }, [])

  return (
    <header className="fixed top-0 right-0 left-0 z-50 h-16 bg-background shadow-sm">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" aria-label={`${brandName} — home`} className="flex items-center">
          <Image
            src="/images/logo-placeholder.png"
            alt={brandName}
            width={140}
            height={36}
            priority
            className="h-9 w-auto object-contain"
          />
        </Link>

        {/* Desktop navigation */}
        <NavigationMenu className="hidden md:flex" viewport={false}>
          <NavigationMenuList className="gap-1">
            {links.map((link) => {
              const basePath = pathname.replace(/^\/(en|vi|zh|ko|ja)(\/|$)/, "/")
              const isActive = link.href === "/" ? basePath === "/" : basePath.startsWith(link.href)

              return (
                <NavigationMenuItem key={link.href}>
                  <NavigationMenuLink asChild>
                    <Link
                      href={link.href}
                      className={cn(
                        "inline-flex h-9 items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        isActive
                          ? "bg-golden-hour text-white"
                          : "text-foreground hover:bg-secondary hover:text-emerald-bay",
                      )}
                      aria-current={isActive ? "page" : undefined}
                    >
                      {link.label}
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              )
            })}
          </NavigationMenuList>
        </NavigationMenu>

        {/* Right side actions */}
        <div className="flex items-center gap-2">
          <ShortlistBadge />
          <LanguageSwitcher />

          {/* Contact CTA (desktop) */}
          <ContactCtaButton
            href="/contact"
            label={t("contact")}
            surface="header_contact"
            buttonProps={{
              className: "hidden h-9 md:inline-flex",
              size: "sm",
              variant: "golden-hour",
            }}
          />

          {/* Mobile hamburger */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden size-11 text-foreground hover:bg-secondary"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </Button>
        </div>

        {/* Mobile navigation sheet */}
        <MobileNav open={mobileNavOpen} onOpenChange={handleMobileNavChange} />
      </div>
    </header>
  )
}
