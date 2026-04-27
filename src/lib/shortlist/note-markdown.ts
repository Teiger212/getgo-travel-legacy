import type { ShortlistEmailItem } from "@/lib/shortlist-email"

const formatPrice = (price?: number): string =>
  typeof price === "number" && Number.isFinite(price) ? `$${price.toLocaleString("en-US")}` : "—"

export function buildShortlistNoteTitle(args: {
  date: Date
  productType: "cruise" | "tour" | "mixed"
  itemCount: number
}): string {
  const iso = args.date.toISOString().slice(0, 10)
  return `Shortlist ${iso} — ${args.productType} (${args.itemCount} ${args.itemCount === 1 ? "item" : "items"})`
}

export function buildShortlistNoteMarkdown(args: {
  email: string
  locale: string
  idempotencyKey: string
  items: ShortlistEmailItem[]
  productType: "cruise" | "tour" | "mixed"
  baseUrl: string
}): string {
  const lines: string[] = []
  lines.push(`**Recipient:** ${args.email}`)
  lines.push(`**Locale:** ${args.locale}`)
  lines.push(`**Items:** ${args.items.length} (${args.productType})`)
  lines.push(`**Idempotency:** \`${args.idempotencyKey.slice(0, 16)}…\``)
  lines.push("")
  for (const item of args.items) {
    const path = item.productType === "cruise" ? "cruises" : "tours"
    const url = `${args.baseUrl}/${path}/${item.slug}`
    lines.push(`### [${item.name}](${url})`)
    const meta: string[] = []
    if (item.regionLabel) meta.push(`Region: ${item.regionLabel}`)
    if (item.durationLabel) meta.push(`Duration: ${item.durationLabel}`)
    meta.push(`Price: ${formatPrice(item.price)}`)
    if (typeof item.rating === "number") meta.push(`Rating: ${item.rating.toFixed(1)}`)
    lines.push(`- ${meta.join(" · ")}`)
    if (item.highlights && item.highlights.length > 0) {
      for (const h of item.highlights.slice(0, 3)) lines.push(`  - ${h}`)
    }
    lines.push("")
  }
  return lines.join("\n").trimEnd()
}
