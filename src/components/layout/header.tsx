"use client"

import { Menu } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useState } from "react"
import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { MobileNav } from "@/components/layout/mobile-nav"
import { Button } from "@/components/ui/button"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"
import { navLinks } from "@/data/navigation"
import { Link, usePathname } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

export function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const t = useTranslations("nav")
  const pathname = usePathname()

  const links = navLinks.map((link) => ({ href: link.href, label: t(link.labelKey) }))

  useEffect(() => {
    let rafId: number | null = null

    function handleScroll() {
      if (rafId !== null) return
      rafId = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 10)
        rafId = null
      })
    }

    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", handleScroll)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [])

  const handleMobileNavChange = useCallback((open: boolean) => {
    setMobileNavOpen(open)
  }, [])

  return (
    <header
      className={cn(
        "fixed top-0 right-0 left-0 z-50 shadow-sm transition-[background-color,box-shadow] duration-300",
        scrolled ? "bg-background/95 backdrop-blur-sm" : "bg-background",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" aria-label="GetGo Travel — home" className="flex items-center">
          <Image
            src="/images/logo-placeholder.png"
            alt="GetGo Travel"
            width={140}
            height={36}
            priority
            className="h-9 w-auto object-contain"
          />
        </Link>

        {/* Desktop navigation */}
        <NavigationMenu className="hidden md:flex" viewport={false}>
          <NavigationMenuList>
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
                          ? "bg-golden-hour/15 text-golden-hour"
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
          <LanguageSwitcher />

          {/* Contact CTA (desktop) */}
          <Button asChild size="sm" variant="golden-hour" className="hidden md:inline-flex">
            <Link href="/contact">{t("talkToUs")}</Link>
          </Button>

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
      </div>

      {/* Mobile navigation sheet */}
      <MobileNav open={mobileNavOpen} onOpenChange={handleMobileNavChange} />
    </header>
  )
}
