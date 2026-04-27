import type { TypedObject } from "@portabletext/types"
import { Calendar } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { FadeIn } from "@/components/animations/fade-in"
import { ReadingProgress } from "@/components/blog/reading-progress"
import { TableOfContents } from "@/components/guides/table-of-contents"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { PortableText } from "@/components/shared/portable-text"
import { Separator } from "@/components/ui/separator"
import { Link } from "@/i18n/navigation"
import { getBrand } from "@/lib/brand"
import { BASE_URL, toBcp47 } from "@/lib/constants"
import { buildCanonicalUrl, getAlternateLanguages } from "@/lib/i18n-metadata"
import { extractHeadings } from "@/lib/portable-text-toc"
import { buildJsonLdGraph, generateArticleJsonLd } from "@/lib/structured-data"
import { cn, formatLongDate } from "@/lib/utils"
import { isSanityConfigured } from "@/sanity/lib/client"
import { sanityFetch, sanityFetchStatic } from "@/sanity/lib/fetch"
import { buildOgImageUrl, urlFor } from "@/sanity/lib/image"
import { GUIDE_BY_SLUG_QUERY, GUIDE_SLUGS_QUERY } from "@/sanity/lib/queries"

export async function generateStaticParams() {
  const { client, isSanityConfigured: configured } = await import("@/sanity/lib/client")
  if (!configured || !client) return []
  const guides = await client
    .withConfig({ useCdn: false })
    .fetch<{ slug: string }[]>(GUIDE_SLUGS_QUERY)
  const uniqueSlugs = [...new Set((guides ?? []).map((g) => g.slug))]
  // Pre-render English only at build time; other locales build on-demand via ISR
  return uniqueSlugs.map((slug) => ({ locale: "en", slug }))
}

export const revalidate = 86400 // 24 hours

interface GuideDetailDoc {
  _id: string
  _updatedAt?: string
  slug: string | null
  title: string | null
  excerpt: string | null
  body: unknown
  tableOfContents: boolean | null
  lastReviewed: string | null
  mainImage: { alt?: string | null; asset?: unknown } | null
  mainImageLqip: string | null
  seo?: { metaTitle?: string | null; metaDescription?: string | null } | null
  relatedProducts?: Array<{
    _type: "cruise" | "tour"
    slug: string | null
    name: string | null
    mainImage?: { alt?: string | null; asset?: unknown } | null
    lqip?: string | null
  }> | null
  relatedGuides?: Array<{
    _id: string
    slug: string | null
    title: string | null
    excerpt: string | null
    mainImage?: { alt?: string | null; asset?: unknown } | null
    mainImageLqip?: string | null
  }> | null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const guide = await sanityFetchStatic<GuideDetailDoc>({
    query: GUIDE_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["guide"],
  })

  const path = `/guides/${slug}`
  const canonical = buildCanonicalUrl(path, locale)

  const ogImage = buildOgImageUrl(
    guide?.mainImage?.asset ? (guide.mainImage as Parameters<typeof urlFor>[0]) : null,
    `${BASE_URL}/images/og-default.jpg`,
  )

  const { name: brandName } = await getBrand()
  const title = guide?.seo?.metaTitle || guide?.title || `Guide — ${brandName}`
  const description = guide?.seo?.metaDescription || guide?.excerpt || ""

  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages(path),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: brandName,
      locale: toBcp47(locale),
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const [t, nt, guide, brand] = await Promise.all([
    getTranslations("guides"),
    getTranslations("nav"),
    sanityFetch<GuideDetailDoc>({
      query: GUIDE_BY_SLUG_QUERY,
      params: { slug, language: locale },
      tags: ["guide"],
    }),
    getBrand(),
  ])
  const brandName = brand.name

  if (!guide) notFound()

  const title = guide.title ?? ""
  const lastReviewedDate = guide.lastReviewed ? formatLongDate(guide.lastReviewed, locale) : null

  const imageUrl =
    isSanityConfigured && guide.mainImage?.asset
      ? urlFor(guide.mainImage as Parameters<typeof urlFor>[0])
          .width(1200)
          .height(630)
          .url()
      : null

  const body = guide.body as TypedObject | TypedObject[] | null
  const { headings, idByKey } = extractHeadings(body)
  const showToc = guide.tableOfContents === true && headings.length >= 3
  const tocLabel = t("onThisPage")

  return (
    <main className="py-16 sm:py-24">
      <ReadingProgress articleSelector="article" />
      <JsonLdScript
        data={buildJsonLdGraph(
          generateArticleJsonLd({
            title,
            description: guide.excerpt ?? undefined,
            url: buildCanonicalUrl(`/guides/${slug}`, locale),
            locale,
            datePublished: guide.lastReviewed ?? undefined,
            dateModified: guide._updatedAt ?? guide.lastReviewed ?? undefined,
            authorName: brandName,
            brandName,
            imageUrl: imageUrl ?? undefined,
          }),
        )}
        scriptKey="graph"
      />
      <article className={cn("mx-auto max-w-3xl px-4 sm:px-6 lg:px-8", showToc && "xl:max-w-6xl")}>
        <div className={showToc ? "xl:mx-auto xl:max-w-3xl" : ""}>
          <Breadcrumbs
            items={[
              { label: nt("home"), href: "/" },
              { label: t("breadcrumb"), href: "/guides" },
              { label: title },
            ]}
            locale={locale}
          />

          <FadeIn eager direction="up">
            {imageUrl ? (
              <div className="aspect-[21/9] sm:aspect-video relative sm:rounded-xl overflow-hidden -mx-4 sm:mx-0">
                <Image
                  src={imageUrl}
                  alt={guide.mainImage?.alt || title}
                  fill
                  className="object-cover"
                  sizes="100vw"
                  priority
                  {...(guide.mainImageLqip
                    ? { placeholder: "blur" as const, blurDataURL: guide.mainImageLqip }
                    : {})}
                />
              </div>
            ) : (
              <div className="aspect-[21/9] sm:aspect-video sm:rounded-xl bg-neutral-200 -mx-4 sm:mx-0" />
            )}

            <header className="mt-6">
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                {title}
              </h1>
              {guide.excerpt && (
                <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
                  {guide.excerpt}
                </p>
              )}
              {lastReviewedDate && (
                <div className="mt-4 flex items-center gap-1 text-sm text-muted-foreground">
                  <Calendar className="size-4" />
                  <span>
                    {t("lastReviewed")} {lastReviewedDate}
                  </span>
                </div>
              )}
            </header>
          </FadeIn>

          <Separator className="my-8" />
        </div>

        <div
          className={
            showToc
              ? "xl:grid xl:grid-cols-[minmax(0,720px)_240px] xl:justify-center xl:gap-x-16"
              : ""
          }
        >
          <div className={showToc ? "xl:col-start-1 xl:min-w-0" : ""}>
            {showToc && (
              <details className="group mb-8 rounded-lg border border-border bg-card px-5 py-3 xl:hidden">
                <summary className="cursor-pointer list-none text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground marker:hidden">
                  {tocLabel}
                </summary>
                <div className="mt-4">
                  <TableOfContents headings={headings} label={tocLabel} />
                </div>
              </details>
            )}

            {body ? (
              <FadeIn eager direction="up">
                <div className="prose prose-neutral prose-lg max-w-none prose-p:leading-8 prose-headings:font-semibold prose-headings:tracking-tight prose-h2:font-serif prose-h2:text-2xl prose-h2:mt-12 prose-h2:mb-4 prose-h3:font-serif prose-h3:text-xl prose-h3:mt-8 prose-a:text-primary prose-a:underline-offset-4 hover:prose-a:underline prose-blockquote:border-l-2 prose-blockquote:border-primary prose-blockquote:font-serif prose-blockquote:not-italic prose-blockquote:text-foreground/90 [&>*:first-child]:mt-0">
                  <PortableText value={body} idByKey={idByKey} />
                </div>
              </FadeIn>
            ) : null}

            {guide.relatedGuides && guide.relatedGuides.length > 0 && (
              <FadeIn direction="up" delay={0.2}>
                <Separator className="my-12" />
                <section>
                  <h2 className="text-xl font-semibold mb-4">{t("relatedGuidesHeading")}</h2>
                  <ul className="space-y-3">
                    {guide.relatedGuides
                      .filter((rg) => rg.slug)
                      .map((rg) => (
                        <li key={rg._id}>
                          <Link
                            href={`/guides/${rg.slug}`}
                            className="text-primary hover:underline"
                          >
                            {rg.title}
                          </Link>
                          {rg.excerpt && (
                            <p className="text-sm text-muted-foreground mt-1">{rg.excerpt}</p>
                          )}
                        </li>
                      ))}
                  </ul>
                </section>
              </FadeIn>
            )}
          </div>

          {showToc && (
            <aside className="hidden xl:col-start-2 xl:block">
              <div className="sticky top-24">
                <TableOfContents headings={headings} label={tocLabel} />
              </div>
            </aside>
          )}
        </div>
      </article>
    </main>
  )
}
