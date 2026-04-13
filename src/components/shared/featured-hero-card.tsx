import Image from "next/image"
import type { ProductCardData } from "@/components/shared/product-card"
import { SaveButton } from "@/components/shortlist/save-button"
import { Link } from "@/i18n/navigation"

interface FeaturedHeroCardProps {
  item: ProductCardData
  /** URL prefix — "/cruises" or "/tours" */
  href: string
  editorPickLabel: string
  viewLabel: string
  fromLabel: string
  perGuestLabel: string
}

function firstSentence(text?: string | null): string | null {
  if (!text) return null
  const match = text.match(/^[^.!?]+[.!?]?/)
  return match ? match[0].trim() : null
}

export function FeaturedHeroCard({
  item,
  href,
  editorPickLabel,
  viewLabel,
  fromLabel,
  perGuestLabel,
}: FeaturedHeroCardProps) {
  const quote = firstSentence(item.description)

  return (
    <div className="mb-6 overflow-hidden rounded-lg border border-border/50 bg-card">
      <div className="md:grid md:grid-cols-[2fr_3fr]">
        {/* Image */}
        <div className="relative aspect-[16/9] md:aspect-auto md:min-h-[260px]">
          <Image
            src={item.imageUrl}
            alt={item.name || ""}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 40vw"
            {...(item.lqip ? { placeholder: "blur" as const, blurDataURL: item.lqip } : {})}
          />
          {item.id && item.productType && (
            <SaveButton
              product={{
                id: item.id,
                slug: item.slug,
                productType: item.productType,
                name: item.name,
              }}
              surface="card"
            />
          )}
        </div>

        {/* Content */}
        <div className="flex flex-col justify-between p-5 md:p-6 lg:p-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-bay">
              {editorPickLabel}
            </span>
            <h3 className="mt-2 text-xl font-bold text-foreground md:text-2xl">{item.name}</h3>
            {quote && (
              <p className="mt-2 text-sm italic text-muted-foreground md:text-base">
                &ldquo;{quote}&rdquo;
              </p>
            )}
          </div>

          <div className="mt-4">
            <div className="mb-3">
              <span className="text-xs text-muted-foreground">{fromLabel} </span>
              <span className="text-xl font-bold text-foreground">${item.price}</span>
              <span className="text-xs text-muted-foreground"> {perGuestLabel}</span>
            </div>
            <Link
              href={`${href}/${item.slug}`}
              className="text-sm font-semibold text-emerald-bay hover:underline"
            >
              {viewLabel} &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
