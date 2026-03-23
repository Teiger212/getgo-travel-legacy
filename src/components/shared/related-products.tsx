import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { getLqip } from "@/lib/utils"
import { isSanityConfigured } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { RELATED_CRUISES_QUERY, RELATED_TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise, SanityTour } from "@/sanity/types"

interface RelatedProductsProps {
  type: "cruise" | "tour"
  currentSlug: string
  region?: string
  locale: string
  heading: string
  fromLabel: string
  perGuestLabel: string
}

export async function RelatedProducts({
  type,
  currentSlug,
  region,
  locale,
  heading,
  fromLabel,
  perGuestLabel,
}: RelatedProductsProps) {
  let products: ProductCardData[] = []

  if (type === "cruise") {
    const results = await sanityFetch<SanityCruise[]>({
      query: RELATED_CRUISES_QUERY,
      params: { slug: currentSlug, language: locale },
      tags: ["cruise"],
    })

    products = (results ?? []).map((cruise) => ({
      name: cruise.name,
      slug: cruise.slug,
      imageUrl:
        isSanityConfigured && cruise.mainImage
          ? urlFor(cruise.mainImage).width(800).height(500).auto("format").quality(80).url()
          : "/images/cruise-placeholder.jpg",
      lqip: getLqip(cruise),
      duration: cruise.duration,
      price: cruise.price,
      rating: cruise.rating,
      reviewCount: cruise.reviewCount,
      description: cruise.description,
      badge: cruise.badge,
    }))
  } else {
    const results = await sanityFetch<SanityTour[]>({
      query: RELATED_TOURS_QUERY,
      params: { slug: currentSlug, region: region ?? "", language: locale },
      tags: ["tour"],
    })

    products = (results ?? []).map((tour) => ({
      name: tour.name,
      slug: tour.slug,
      imageUrl:
        isSanityConfigured && tour.mainImage
          ? urlFor(tour.mainImage).width(800).height(500).auto("format").quality(80).url()
          : "/images/tour-placeholder.jpg",
      lqip: getLqip(tour),
      duration: tour.duration,
      price: tour.price,
      rating: tour.rating,
      reviewCount: tour.reviewCount,
      description: tour.description,
      badge: tour.badge,
      highlights: tour.highlights,
    }))
  }

  if (products.length === 0) return null

  return (
    <section className="mt-20 border-t pt-14">
      <h2 className="mb-10 text-2xl font-bold tracking-tight sm:text-3xl">{heading}</h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {products.map((p) => (
          <ProductCard
            key={p.slug}
            item={p}
            href={type === "cruise" ? "/cruises" : "/tours"}
            fromLabel={fromLabel}
            perGuestLabel={perGuestLabel}
          />
        ))}
      </div>
    </section>
  )
}
