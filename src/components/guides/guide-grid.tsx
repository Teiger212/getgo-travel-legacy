import Image from "next/image"
import { useTranslations } from "next-intl"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { EmptyState } from "@/components/shared/empty-state"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Link } from "@/i18n/navigation"

export interface GuideListItem {
  _id: string
  slug: string
  title: string | null
  excerpt: string | null
  isFeatured: boolean | null
  lastReviewed: string | null
  mainImageUrl: string | null
  mainImageLqip: string | null
  mainImageAlt: string | null
}

interface GuideGridProps {
  guides: GuideListItem[]
  locale: string
}

export function GuideGrid({ guides }: GuideGridProps) {
  const t = useTranslations("guides")

  if (guides.length === 0) {
    return (
      <EmptyState
        heading={t("emptyTitle")}
        body={t("emptyDescription")}
        clearLabel=""
        showClear={false}
      />
    )
  }

  return (
    <StaggerChildren className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
      {guides.map((guide) => (
        <StaggerItem key={guide._id}>
          <Link
            href={`/guides/${guide.slug}`}
            className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-xl"
          >
            <Card className="h-full overflow-hidden hover:shadow-lg transition-shadow">
              {guide.mainImageUrl && (
                <div className="aspect-[16/9] relative overflow-hidden">
                  <Image
                    src={guide.mainImageUrl}
                    alt={guide.mainImageAlt || guide.title || ""}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    {...(guide.mainImageLqip
                      ? { placeholder: "blur" as const, blurDataURL: guide.mainImageLqip }
                      : {})}
                  />
                  {guide.isFeatured && (
                    <Badge className="absolute top-3 left-3" variant="secondary">
                      {t("featuredBadge")}
                    </Badge>
                  )}
                </div>
              )}
              <CardHeader>
                <CardTitle className="text-xl">{guide.title}</CardTitle>
                {guide.excerpt && (
                  <CardDescription className="text-base">{guide.excerpt}</CardDescription>
                )}
              </CardHeader>
              <CardContent />
            </Card>
          </Link>
        </StaggerItem>
      ))}
    </StaggerChildren>
  )
}
