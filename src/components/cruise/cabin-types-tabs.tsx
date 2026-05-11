import { BedDouble, DoorOpen, Eye, Ruler } from "lucide-react"
import Image from "next/image"
import { PriceDisplay } from "@/components/shared/price-display"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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

type CabinTypesTabsProps = {
  cabinTypes: NonNullable<SanityCruise["cabinTypes"]>
  heading: string
  fromLabel: string
  perGuestLabel: string
  photoLabel: string
}

export function CabinTypesTabs({
  cabinTypes,
  heading,
  fromLabel,
  perGuestLabel,
  photoLabel,
}: CabinTypesTabsProps) {
  if (cabinTypes.length === 0) return null

  return (
    <>
      <h2 id="cabin-types-heading" className="text-xl font-semibold text-foreground">
        {heading}
      </h2>
      <Tabs
        defaultValue={cabinTypes[0]?.slug?.current || "deluxe"}
        className="mt-4"
        aria-labelledby="cabin-types-heading"
      >
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList>
            {cabinTypes.map((cabin, i) => (
              <TabsTrigger
                key={`${cabin.slug?.current ?? i}-${i}`}
                value={cabin.slug?.current ?? `cabin-${i}`}
                className="min-h-11"
              >
                {cabin.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {cabinTypes.map((cabin, i) => (
          <TabsContent
            key={`${cabin.slug?.current ?? i}-${i}`}
            value={cabin.slug?.current ?? `cabin-${i}`}
          >
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>{cabin.name}</CardTitle>
                <CardDescription>
                  {cabin.size
                    ? `${cabin.size} with ${cabin.subtitle ?? "private balcony"}`
                    : (cabin.subtitle ?? "")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {"image" in cabin && cabin.image ? (
                  <div className="relative mb-4 aspect-video rounded-lg bg-neutral-200">
                    <Image
                      src={urlFor(cabin.image).width(700).height(394).url()}
                      alt={cabin.name ?? ""}
                      fill
                      className="rounded-lg object-cover"
                      sizes="(max-width: 1024px) 100vw, 66vw"
                      {...("imageLqip" in cabin && cabin.imageLqip
                        ? {
                            placeholder: "blur" as const,
                            blurDataURL: cabin.imageLqip as string,
                          }
                        : {})}
                    />
                  </div>
                ) : (
                  <div className="mb-4 flex aspect-video items-center justify-center rounded-lg bg-neutral-200 text-sm text-neutral-400">
                    {cabin.name} {photoLabel}
                  </div>
                )}
                {(() => {
                  const stats = buildCabinStats(cabin)
                  if (stats.length === 0) return null
                  return (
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
                  )
                })()}
                <p className="text-sm leading-relaxed text-muted-foreground">{cabin.description}</p>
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
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}
