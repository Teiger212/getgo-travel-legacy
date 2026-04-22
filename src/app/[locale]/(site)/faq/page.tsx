import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { FadeIn } from "@/components/animations/fade-in"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { BASE_URL } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import {
  buildJsonLdGraph,
  generateCollectionPageJsonLd,
  generateFaqPageJsonLd,
} from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { FAQ_ENTRIES_QUERY } from "@/sanity/lib/queries"
import type { FAQ_ENTRIES_QUERY_RESULT } from "@/sanity/types.generated"

export const revalidate = 3600 // 1 hour

// Category render order — matches the order we want on the page.
// Keys must match the schema options in src/sanity/schemas/faq-entry.ts.
const CATEGORY_ORDER = [
  "booking-payment",
  "tours-cruises",
  "practical",
  "communication",
  "inclusions",
] as const

type FaqCategory = (typeof CATEGORY_ORDER)[number]

type FaqItem = FAQ_ENTRIES_QUERY_RESULT[number]

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/faq",
    locale,
    titleKey: "faqTitle",
    descriptionKey: "faqDescription",
    ogImagePath: "/images/og-default.jpg",
  })
}

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt, sanityEntries] = await Promise.all([
    getTranslations("faq"),
    getTranslations("nav"),
    sanityFetch<FAQ_ENTRIES_QUERY_RESULT>({
      query: FAQ_ENTRIES_QUERY,
      params: { language: locale },
      tags: ["faqEntry"],
    }),
  ])

  const rawEntries = sanityEntries ?? []

  // Keep only entries with an actual answer; the query fallback sets answer to null
  // when no translation exists.
  const entries = rawEntries.filter(
    (e): e is FaqItem & { answer: string } => typeof e.answer === "string" && e.answer.length > 0,
  )

  // Sort: featured first, then by the query's existing category/order/name order.
  const sortedEntries = [...entries].sort((a, b) => {
    const featuredA = a.isFeatured ? 1 : 0
    const featuredB = b.isFeatured ? 1 : 0
    if (featuredA !== featuredB) return featuredB - featuredA
    return 0
  })

  // Group by category in render order.
  const grouped = new Map<FaqCategory, Array<FaqItem & { answer: string }>>()
  for (const category of CATEGORY_ORDER) {
    grouped.set(category, [])
  }
  for (const entry of sortedEntries) {
    const list = grouped.get(entry.category as FaqCategory)
    if (list) list.push(entry)
  }

  const pageUrl = locale === "en" ? `${BASE_URL}/faq` : `${BASE_URL}/${locale}/faq`
  const collectionItems = entries.map((e) => ({ name: e.question, url: pageUrl }))

  const hasEntries = entries.length > 0

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("breadcrumb") }]}
      locale={locale}
    >
      <JsonLdScript
        data={buildJsonLdGraph(
          generateCollectionPageJsonLd({
            name: t("pageTitle"),
            description: t("pageDescription"),
            url: pageUrl,
            locale,
            items: collectionItems,
          }),
          ...(hasEntries
            ? [
                generateFaqPageJsonLd({
                  questions: entries.map((e) => ({ question: e.question, answer: e.answer })),
                }),
              ]
            : []),
        )}
        scriptKey="graph"
      />

      {hasEntries ? (
        <div className="mt-10 space-y-12 sm:mt-14">
          {CATEGORY_ORDER.map((category) => {
            const items = grouped.get(category) ?? []
            if (items.length === 0) return null
            return (
              <FadeIn key={category} direction="up">
                <section>
                  <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                    {t(`category_${category}`)}
                  </h2>
                  <Accordion
                    type="multiple"
                    className="mt-4 divide-y divide-border rounded-lg border border-border bg-card"
                  >
                    {items.map((entry) => (
                      <AccordionItem key={entry._id} value={entry._id} className="border-b-0 px-5">
                        <AccordionTrigger className="py-5 text-base font-medium sm:text-lg">
                          {entry.question}
                        </AccordionTrigger>
                        <AccordionContent className="pb-5 text-base leading-relaxed text-muted-foreground">
                          <p className="whitespace-pre-line">{entry.answer}</p>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </section>
              </FadeIn>
            )
          })}
        </div>
      ) : (
        <FadeIn direction="up" className="mt-12">
          <div className="rounded-lg border border-dashed border-border bg-card px-6 py-12 text-center">
            <h2 className="text-xl font-semibold text-foreground sm:text-2xl">{t("emptyTitle")}</h2>
            <p className="mx-auto mt-3 max-w-prose text-base leading-relaxed text-muted-foreground">
              {t("emptyDescription")}
            </p>
          </div>
        </FadeIn>
      )}
    </ListingPageLayout>
  )
}
