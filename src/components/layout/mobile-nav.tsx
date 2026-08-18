"use client"

import { motion, useReducedMotion } from "framer-motion"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { navLinks } from "@/data/navigation"
import { Link, usePathname } from "@/i18n/navigation"
import { BRAND_NAME } from "@/lib/constants"
import { cn } from "@/lib/utils"

interface MobileNavProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04, delayChildren: 0.06 } },
}

const itemVariants = {
  hidden: { opacity: 0, x: -8 },
  show: { opacity: 1, x: 0, transition: { duration: 0.25, ease: "easeOut" } },
}

const reducedItemVariants = {
  hidden: { opacity: 1, x: 0 },
  show: { opacity: 1, x: 0 },
}

export function MobileNav({ open, onOpenChange }: MobileNavProps) {
  const t = useTranslations("nav")
  const pathname = usePathname()
  const brandName = BRAND_NAME
  const prefersReducedMotion = useReducedMotion()

  const items = prefersReducedMotion ? reducedItemVariants : itemVariants
  const links = navLinks.map((link) => ({ href: link.href, label: t(link.labelKey) }))

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="flex flex-col gap-0 !duration-200 data-[state=open]:ease-out data-[state=closed]:ease-in [&]:!transition-none motion-reduce:!duration-0"
      >
        <SheetHeader>
          <SheetTitle>
            <Link
              href="/"
              onClick={() => onOpenChange(false)}
              aria-label={`${brandName} — home`}
              className="group flex items-center gap-2.5 transition-[gap] duration-200 ease-out hover:gap-2"
            >
              <Image
                src="/images/logo.svg"
                alt=""
                width={56}
                height={56}
                className="h-14 w-auto object-contain"
              />
              <span className="font-serif text-xl font-bold tracking-wide text-emerald-bay transition-colors duration-200 ease-out group-hover:text-midnight-karst">
                {brandName}
              </span>
            </Link>
          </SheetTitle>
        </SheetHeader>

        <motion.nav
          className="flex flex-1 flex-col gap-1 px-4"
          aria-label="Mobile navigation"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {links.map((link) => {
            const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href)

            return (
              <motion.div key={link.href} variants={items}>
                <SheetClose asChild>
                  <Link
                    href={link.href}
                    className={cn(
                      "block rounded-md px-3 py-3 text-base font-medium transition-colors",
                      isActive
                        ? "bg-emerald-bay/10 text-emerald-bay"
                        : "text-foreground hover:bg-secondary hover:text-emerald-bay",
                    )}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                </SheetClose>
              </motion.div>
            )
          })}
        </motion.nav>

        <SheetFooter>
          <SheetClose asChild>
            <ContactCtaButton
              href="/contact"
              label={t("planMyTrip")}
              surface="mobile_nav_contact"
              buttonProps={{
                className: "w-full rounded-full",
                size: "lg",
                variant: "default",
              }}
            />
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
