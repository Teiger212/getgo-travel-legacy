import { ArrowRight, Star } from "lucide-react"
import Image from "next/image"
import { PriceDisplay } from "@/components/shared/price-display"
import type { ProductCardData } from "@/components/shared/product-card"
import { Badge } from "@/components/ui/badge"
import { Link } from "@/i18n/navigation"

interface TopPickCardProps {
  item: ProductCardData
  fromLabel: string
  perGuestLabel: string
  href: string
}

export function TopPickCard({ item, fromLabel, perGuestLabel, href }: TopPickCardProps) {
  return (
    <Link
      href={href}
      className="group relative flex flex-col md:flex-row bg-white rounded-2xl overflow-hidden border-2 border-amber-400 shadow-xl mb-12 hover:shadow-2xl transition-all"
    >
      <div className="absolute top-4 left-4 z-10">
        <Badge className="bg-amber-400 hover:bg-amber-500 text-navy-900 font-bold px-3 py-1 flex items-center gap-1.5 border-none">
          <Star className="size-4 fill-navy-900" />
          TOP PICK
        </Badge>
      </div>

      <div className="relative w-full md:w-2/5 aspect-[16/9] md:aspect-auto">
        <Image
          src={item.imageUrl}
          alt={item.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent md:hidden" />
      </div>

      <div className="flex flex-col flex-1 p-6 md:p-8">
        <div className="mb-auto">
          <div className="flex items-center gap-2 mb-2">
            {item.locationLabel && (
              <>
                <span className="text-amber-600 text-sm font-bold tracking-widest uppercase">
                  {item.locationLabel}
                </span>
                <span className="text-neutral-300">•</span>
              </>
            )}
            <span className="text-neutral-500 text-sm">{item.duration}</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-navy-900 mb-4 group-hover:text-teal-700 transition-colors">
            {item.name}
          </h2>
          <p className="text-neutral-600 line-clamp-2 md:line-clamp-3 mb-6">{item.description}</p>
        </div>

        <div className="flex items-end justify-between mt-4">
          <div>
            <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider mb-1">
              {fromLabel}
            </p>
            <PriceDisplay price={item.price} size="lg" className="font-black text-navy-900" />
            <p className="text-xs text-neutral-500">{perGuestLabel}</p>
          </div>

          <div className="bg-teal-600 text-white px-6 py-3 rounded-full font-bold flex items-center gap-2 group-hover:bg-teal-700 transition-colors shadow-lg">
            View Best Options
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
          </div>
        </div>
      </div>
    </Link>
  )
}
