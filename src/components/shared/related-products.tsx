import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { mapCruiseToCard, mapTourToCard } from "@/lib/sanity-mappers"
import { sanityFetch } from "@/sanity/lib/fetch"
import { RELATED_CRUISES_QUERY, RELATED_TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise, SanityTour } from "@/sanity/types"

interface RelatedProductsProps {
  type: "cruise" | "tour"
  currentSlug: string
  regions?: string[]
  locale: string
  heading: string
  fromLabel: string
  perGuestLabel: string
  inquireLabel?: string
}

export async function RelatedProducts({
  type,
  currentSlug,
  regions,
  locale,
  heading,
  fromLabel,
  perGuestLabel,
  inquireLabel,
}: RelatedProductsProps) {
  let products: ProductCardData[] = []

  if (type === "cruise") {
    const results = await sanityFetch<SanityCruise[]>({
      query: RELATED_CRUISES_QUERY,
      params: { slug: currentSlug, language: locale },
      tags: ["cruise"],
    })

    products = (results ?? []).map((cruise) => mapCruiseToCard(cruise))
  } else {
    const results = await sanityFetch<SanityTour[]>({
      query: RELATED_TOURS_QUERY,
      params: { slug: currentSlug, region: regions?.[0] ?? "", language: locale },
      tags: ["tour"],
    })

    products = (results ?? []).map((tour) => mapTourToCard(tour))
  }

  if (products.length === 0) return null

  return (
    <section className="mt-20 border-t pt-14">
      <h2 className="mb-8 text-2xl font-bold tracking-tight sm:text-3xl">{heading}</h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {products.map((p) => (
          <ProductCard
            key={p.slug}
            item={p}
            href={type === "cruise" ? "/cruises" : "/tours"}
            fromLabel={fromLabel}
            inquireLabel={inquireLabel}
            perGuestLabel={perGuestLabel}
          />
        ))}
      </div>
    </section>
  )
}
