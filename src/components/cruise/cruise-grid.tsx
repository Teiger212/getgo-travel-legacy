"use client"

import { Suspense } from "react"
import Image from "next/image"
import { Link } from "@/i18n/navigation"
import { Star, Clock, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CruiseFilters, useFilteredCruises } from "./cruise-filters"
import { useTranslations } from "next-intl"
import { motion } from "framer-motion"

interface CruiseCardData {
  name: string
  slug: string
  imageUrl: string
  lqip?: string
  duration: string
  price: number
  rating: number
  reviewCount: number
  guests: string
  description: string
  badge?: string
}

interface CruiseGridProps {
  cruises: CruiseCardData[]
}

function CruiseGridInner({ cruises }: CruiseGridProps) {
  const t = useTranslations("common")
  const ct = useTranslations("cruises")
  const { filtered } = useFilteredCruises(cruises)

  return (
    <>
      <CruiseFilters
        totalCount={cruises.length}
        filteredCount={filtered.length}
      />

      {filtered.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-lg text-muted-foreground">
            No cruises match your filters. Try adjusting your criteria.
          </p>
        </div>
      ) : (
        <motion.div
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-64px" }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.1 } },
          }}
        >
          {filtered.map((cruise) => (
            <motion.div
              key={cruise.slug}
              variants={{
                hidden: { opacity: 0, y: 24 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] } },
              }}
            >
            <Card
              className="group h-full overflow-hidden pt-0 transition-shadow hover:shadow-lg"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image
                  src={cruise.imageUrl}
                  alt={cruise.name}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  {...(cruise.lqip
                    ? { placeholder: "blur" as const, blurDataURL: cruise.lqip }
                    : {})}
                />
                {cruise.badge && (
                  <Badge className="absolute left-3 top-3 bg-primary text-primary-foreground">
                    {cruise.badge}
                  </Badge>
                )}
              </div>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{cruise.name}</CardTitle>
                <CardDescription className="flex flex-wrap gap-3 text-sm">
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {cruise.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="size-3.5 fill-amber-500 text-amber-500" />
                    {cruise.rating} ({cruise.reviewCount})
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="size-3.5" />
                    {cruise.guests}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">
                  {cruise.description}
                </p>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-muted-foreground">
                      {t("from")}{" "}
                    </span>
                    <span className="text-xl font-bold">
                      ${cruise.price}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {" "}
                      {t("perGuest")}
                    </span>
                  </div>
                  <Button asChild size="sm">
                    <Link href={`/cruises/${cruise.slug}`}>
                      {t("viewDetails")}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
            </motion.div>
          ))}
        </motion.div>
      )}
    </>
  )
}

export function CruiseGrid({ cruises }: CruiseGridProps) {
  return (
    <Suspense fallback={null}>
      <CruiseGridInner cruises={cruises} />
    </Suspense>
  )
}
