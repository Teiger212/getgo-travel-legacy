import { BreadcrumbJsonLd } from "next-seo"
import { Fragment } from "react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Link } from "@/i18n/navigation"
import { buildCanonicalUrl } from "@/lib/i18n-metadata"

export interface BreadcrumbEntry {
  label: string
  href?: string
}

interface BreadcrumbsProps {
  items: BreadcrumbEntry[]
  locale: string
  currentPath?: string
}

export function Breadcrumbs({ items, locale, currentPath }: BreadcrumbsProps) {
  const jsonLdItems = items
    .filter((item) => item.href || currentPath)
    .map((item) => {
      const path = item.href ?? currentPath ?? "/"
      const url = buildCanonicalUrl(path, locale)
      return { name: item.label, item: url }
    })

  return (
    <>
      <BreadcrumbJsonLd items={jsonLdItems} />
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          {items.map((item, index) => (
            <Fragment key={index}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {index === items.length - 1 ? (
                  <BreadcrumbPage>{item.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={item.href ?? "/"}>{item.label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
    </>
  )
}
