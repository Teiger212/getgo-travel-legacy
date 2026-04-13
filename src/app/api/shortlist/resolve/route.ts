import { type NextRequest, NextResponse } from "next/server"
import { client, isSanityConfigured } from "@/sanity/lib/client"
import { urlFor } from "@/sanity/lib/image"

// GET /api/shortlist/resolve?ids=id1,id2,...&lang=en
// Returns lightweight product details for rendering the shortlist drawer.
// Hard cap of 30 IDs (mirrors storage MAX_ITEMS). Only public product fields returned.

const MAX_IDS = 30

const RESOLVE_QUERY = `*[_id in $ids]{
  _id,
  _type,
  "slug": slug.current,
  mainImage,
  "lqip": mainImage.asset->metadata.lqip,
  price,
  ...select(
    _type == "cruise" => {
      "name": coalesce(
        *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $lang][0].name,
        *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0].name,
        internalName
      )
    },
    _type == "tour" => {
      "name": coalesce(
        *[_type == "tourTranslation" && tour._ref == ^._id && language == $lang][0].name,
        *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0].name,
        internalName
      )
    },
    { "name": internalName }
  )
}`

type ResolveHit = {
  _id: string
  _type: string
  slug?: string
  mainImage?: Parameters<typeof urlFor>[0]
  lqip?: string
  price?: number
  name?: string
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("ids") ?? ""
  const ids = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

  if (ids.length === 0) return NextResponse.json({ items: [] })
  if (ids.length > MAX_IDS) return NextResponse.json({ items: [] }, { status: 400 })

  if (!isSanityConfigured || !client) return NextResponse.json({ items: [] })

  const lang = req.nextUrl.searchParams.get("lang") ?? "en"

  const hits = await client.fetch<ResolveHit[]>(
    RESOLVE_QUERY,
    { ids, lang },
    { next: { revalidate: 60 } },
  )

  const items = (hits ?? []).map((hit) => ({
    _id: hit._id,
    _type: hit._type,
    slug: { current: hit.slug ?? "" },
    name: hit.name ?? "",
    price: hit.price,
    imageUrl: hit.mainImage
      ? urlFor(hit.mainImage).width(160).height(120).auto("format").quality(80).url()
      : undefined,
    lqip: hit.lqip,
  }))

  return NextResponse.json({ items })
}
