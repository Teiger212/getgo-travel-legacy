import Image from "next/image"
import { getTranslations } from "next-intl/server"
import { SectionHeader } from "@/components/shared/section-header"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

// Curated subset of tourism regions; span shapes the 3+3 asymmetric grid.
const DESTINATIONS: Array<{ id: string; wide?: boolean }> = [
  { id: "hanoi", wide: true },
  { id: "halong" },
  { id: "sapa" },
  { id: "ninhbinh" },
  { id: "hochiminh", wide: true },
  { id: "hoian" },
]

export async function DestinationsSection() {
  const t = await getTranslations("home")
  const te = await getTranslations("explore")

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          centered
          title={t("destinationsTitle")}
          subtitle={t("destinationsDescription")}
        />
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:auto-rows-[22rem] lg:grid-cols-4">
          {DESTINATIONS.map((destination) => {
            const name = te(`region_${destination.id}`)
            return (
              <Link
                key={destination.id}
                href={`/tours/region/${destination.id}`}
                className={cn(
                  "group relative aspect-square overflow-hidden rounded-xl lg:aspect-auto lg:h-full",
                  destination.wide ? "lg:col-span-2" : "lg:col-span-1",
                )}
              >
                <Image
                  src={`/images/destinations/${destination.id}.webp`}
                  alt={name}
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-black/15"
                  aria-hidden="true"
                />
                <div className="absolute inset-0 flex items-center justify-center p-4">
                  <h3 className="text-raised-strong text-center text-xl font-extrabold uppercase tracking-tight text-white transition-transform duration-500 group-hover:scale-[1.03] sm:text-2xl lg:text-4xl">
                    {name}
                  </h3>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
