import { Calendar, Clock, User } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { FadeIn } from "@/components/animations/fade-in"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { CtaSection } from "@/components/shared/cta-section"
import { PortableText } from "@/components/shared/portable-text"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { locales } from "@/i18n/config"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { buildJsonLdGraph, generateArticleJsonLd } from "@/lib/structured-data"
import { isSanityConfigured } from "@/sanity/lib/client"
import { getCachedBlogPost, getCachedBlogPostMeta, sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { BLOG_SLUGS_QUERY } from "@/sanity/lib/queries"
import type { SanityBlogPost } from "@/sanity/types"

export async function generateStaticParams() {
  const posts = await sanityFetch<{ slug: string }[]>({
    query: BLOG_SLUGS_QUERY,
    tags: ["blogPost"],
  })
  const uniqueSlugs = [...new Set((posts ?? []).map((p) => p.slug))]
  return locales.flatMap((locale) => uniqueSlugs.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const post = await getCachedBlogPostMeta(slug, locale)

  const path = `/blog/${slug}`
  const canonical = locale === "en" ? `${BASE_URL}${path}` : `${BASE_URL}/${locale}${path}`

  const ogImage =
    isSanityConfigured && post?.featuredImage
      ? urlFor(post.featuredImage).width(1200).height(630).url()
      : `${BASE_URL}/images/og-blog.jpg`

  const title =
    post?.seo?.metaTitle ||
    (post ? post.title : "First Time in Ha Long Bay? Here Is What We Wish Someone Had Told Us")
  const description =
    post?.seo?.metaDescription ||
    post?.excerpt ||
    "The honest first-timer's guide to Ha Long Bay — choosing the right cruise, what to pack, avoiding scams, and making the most of your time on the water."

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
      siteName: "GetGo Travel",
      locale: LOCALE_TO_BCP47[locale] ?? locale,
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

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const [t, tc, nt, post] = await Promise.all([
    getTranslations("blogDetail"),
    getTranslations("common"),
    getTranslations("nav"),
    getCachedBlogPost(slug, locale),
  ])

  if (!post) notFound()

  // Narrow the author union to the full branch (with name/role/bio)
  const author = post.author && "name" in post.author ? post.author : null

  // Determine display values — Sanity data with fallback to hardcoded
  const title = post.title || "First Time in Ha Long Bay? Here Is What We Wish Someone Had Told Us"
  const category = post.category || "Travel Guide"
  const authorName = author?.name || "Linh Nguyen"
  const authorBio =
    author?.bio ||
    "Founder & Lead Travel Specialist at GetGo Travel. Born in Quang Ninh province and still happiest on the water."
  const date = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString(LOCALE_TO_BCP47[locale] || "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "February 28, 2026"
  const readTime = post.readTime || "8 min read"

  const imageUrl =
    isSanityConfigured && post.featuredImage
      ? urlFor(post.featuredImage).width(1200).height(630).url()
      : null

  return (
    <main className="py-16 sm:py-24">
      {post && (
        <JsonLdScript
          data={buildJsonLdGraph(
            generateArticleJsonLd({
              title: post.title,
              description: post.excerpt ?? undefined,
              url:
                locale === "en"
                  ? `${BASE_URL}/blog/${post.slug}`
                  : `${BASE_URL}/${locale}/blog/${post.slug}`,
              locale,
              datePublished: post.publishedAt ?? undefined,
              dateModified: post._updatedAt,
              authorName: author?.name ?? "GetGo Travel",
              imageUrl: imageUrl ?? undefined,
            }),
          )}
          scriptKey="graph"
        />
      )}
      <article className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: nt("home"), href: "/" },
            { label: nt("blog"), href: "/blog" },
            { label: title },
          ]}
          locale={locale}
        />

        {/* Article Header */}
        <FadeIn direction="up">
          <header className="mt-8">
            <Badge variant="secondary">{category}</Badge>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <User className="size-4" />
                {authorName}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="size-4" />
                {date}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="size-4" />
                {readTime}
              </span>
            </div>
          </header>

          {/* Featured Image */}
          {post.featuredImage ? (
            <div className="mt-8 aspect-video relative rounded-xl overflow-hidden">
              <Image
                src={urlFor(post.featuredImage).width(800).height(450).url()}
                alt={post.featuredImage?.alt || title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 768px"
                priority
                {...(post.featuredImageLqip
                  ? { placeholder: "blur" as const, blurDataURL: post.featuredImageLqip }
                  : {})}
              />
            </div>
          ) : (
            <div className="mt-8 aspect-video rounded-xl bg-neutral-200 flex items-center justify-center text-neutral-400">
              {t("featuredArticleImage")}
            </div>
          )}
        </FadeIn>

        {/* Article Body */}
        <FadeIn delay={0.2}>
          {post.body ? (
            <div className="mt-10">
              <PortableText value={post.body} />
            </div>
          ) : (
            <p className="mt-10 text-muted-foreground">{t("noContent")}</p>
          )}
        </FadeIn>

        <Separator className="my-10" />

        {/* Author */}
        <div className="flex items-start gap-4">
          {author?.photo ? (
            <div className="size-12 shrink-0 rounded-full overflow-hidden relative">
              <Image
                src={urlFor(author.photo).width(96).height(96).url()}
                alt={authorName}
                fill
                className="object-cover"
                sizes="48px"
                {...(author.photoLqip
                  ? { placeholder: "blur" as const, blurDataURL: author.photoLqip }
                  : {})}
              />
            </div>
          ) : (
            <div className="size-12 shrink-0 rounded-full bg-neutral-200 flex items-center justify-center text-xs text-neutral-400">
              {tc("photo")}
            </div>
          )}
          <div>
            <p className="font-semibold text-foreground">{authorName}</p>
            <p className="text-sm text-muted-foreground">{authorBio}</p>
          </div>
        </div>

        <Separator className="my-10" />

        {/* CTA */}
        <CtaSection
          title={t("readyToPlan")}
          subtitle={t("readyToPlanDescription")}
          primaryLabel={t("browseCruises")}
          primaryHref="/cruises"
          secondaryLabel={t("talkToOurTeam")}
          secondaryHref="/contact"
          className="rounded-xl bg-neutral-50 px-6 py-8"
        />
      </article>
    </main>
  )
}
