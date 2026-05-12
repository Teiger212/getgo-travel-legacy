import { BedDouble, DoorOpen, Eye, Ruler } from "lucide-react"
import Image from "next/image"
import { PriceDisplay } from "@/components/shared/price-display"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { urlFor } from "@/sanity/lib/image"
import type { SanityCruise } from "@/sanity/types"

type CabinStat = { icon: typeof Ruler; label: string }

function buildCabinStats(cabin: NonNullable<SanityCruise["cabinTypes"]>[number]): CabinStat[] {
  const stats: CabinStat[] = []
  if (cabin.size) stats.push({ icon: Ruler, label: cabin.size })
  if (cabin.bedType) stats.push({ icon: BedDouble, label: cabin.bedType })
  if (cabin.viewType) stats.push({ icon: Eye, label: cabin.viewType })
  if (cabin.hasBalcony) stats.push({ icon: DoorOpen, label: "Private balcony" })
  return stats
}

const SPEC_RESTATING_RE =
  /\b(balcony|terrace|sea view|ocean view|bay view|garden view|panoramic view|double|twin|king bed|queen bed)\b/i

function shouldShowDescription(
  cabin: NonNullable<SanityCruise["cabinTypes"]>[number],
  statCount: number,
): boolean {
  const d = cabin.description?.trim()
  if (!d) return false
  if (d.length >= 120) return true
  if (statCount === 0) return true
  return !SPEC_RESTATING_RE.test(d)
}

type CabinTypesGridProps = {
  cabinTypes: NonNullable<SanityCruise["cabinTypes"]>
  heading: string
  fromLabel: string
  perGuestLabel: string
  photoLabel: string
}

export function CabinTypesGrid({
  cabinTypes,
  heading,
  fromLabel,
  perGuestLabel,
  photoLabel,
}: CabinTypesGridProps) {
  if (cabinTypes.length === 0) return null

  return (
    <section aria-labelledby="cabin-types-heading">
      <h2
        id="cabin-types-heading"
        className="text-2xl font-semibold tracking-tight text-foreground"
      >
        {heading}
      </h2>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {cabinTypes.map((cabin, i) => {
          const stats = buildCabinStats(cabin)
          const showDescription = shouldShowDescription(cabin, stats.length)
          const key = `${cabin.slug?.current ?? "cabin"}-${i}`
          const image = "image" in cabin ? cabin.image : null
          return (
            <Card key={key} className="overflow-hidden pt-0">
              {image ? (
                <div className="relative aspect-video w-full bg-neutral-200">
                  <Image
                    src={urlFor(image).width(700).height(394).url()}
                    alt={cabin.name ?? ""}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    {...("imageLqip" in cabin && cabin.imageLqip
                      ? {
                          placeholder: "blur" as const,
                          blurDataURL: cabin.imageLqip as string,
                        }
                      : {})}
                  />
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center bg-neutral-200 text-sm text-neutral-400">
                  {cabin.name} {photoLabel}
                </div>
              )}
              <CardHeader>
                <CardTitle className="text-lg leading-tight">{cabin.name}</CardTitle>
              </CardHeader>
              <CardContent>
                {stats.length > 0 && (
                  <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-foreground">
                    {stats.map((stat) => {
                      const Icon = stat.icon
                      return (
                        <li key={stat.label} className="flex items-center gap-1.5">
                          <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                          <span>{stat.label}</span>
                        </li>
                      )
                    })}
                  </ul>
                )}
                {showDescription && (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {cabin.description}
                  </p>
                )}
                {cabin.amenities && cabin.amenities.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {cabin.amenities.map((amenity, ai) => (
                      <li key={`${amenity}-${ai}`}>
                        <Badge variant="outline" className="text-xs">
                          {amenity}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
                {(cabin.price ?? 0) > 0 && (
                  <PriceDisplay
                    price={cabin.price ?? 0}
                    prefix={fromLabel}
                    suffix={perGuestLabel}
                    size="sm"
                    className="mt-4"
                  />
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </section>
  )
}
