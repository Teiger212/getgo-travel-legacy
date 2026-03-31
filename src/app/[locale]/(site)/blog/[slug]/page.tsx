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
import { getCachedBlogPostMetaStatic, getCachedBlogPostStatic } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { BLOG_SLUGS_QUERY } from "@/sanity/lib/queries"
import type { SanityBlogPost } from "@/sanity/types"

export async function generateStaticParams() {
  // Use client.fetch directly in generateStaticParams — avoids draftMode() entirely
  // and follows Sanity best practice for static param generation
  const { client, isSanityConfigured: configured } = await import("@/sanity/lib/client")
  if (!configured || !client) return []
  const posts = await client
    .withConfig({ useCdn: false })
    .fetch<{ slug: string }[]>(BLOG_SLUGS_QUERY)
  const uniqueSlugs = [...new Set((posts ?? []).map((p) => p.slug))]
  // Pre-render English only at build time; other locales build on-demand via ISR
  return uniqueSlugs.map((slug) => ({ locale: "en", slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const post = await getCachedBlogPostMetaStatic(slug, locale)

  const path = `/blog/${slug}`
  const canonical = locale === "en" ? `${BASE_URL}${path}` : `${BASE_URL}/${locale}${path}`

  const ogImage =
    isSanityConfigured && post?.featuredImage
      ? urlFor(post.featuredImage).width(1200).height(630).url()
      : `${BASE_URL}/images/og-blog.jpg`

  const title = post?.seo?.metaTitle || (post ? post.title : "Travel Journal — GetGo Travel")
  const description = post?.seo?.metaDescription || post?.excerpt || ""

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
    getCachedBlogPostStatic(slug, locale),
  ])

  if (!post) notFound()

  const typedPost = post as SanityBlogPost
  const author = typedPost.author ?? null

  type PortableTextBlock = { _type: string; children?: { text?: string }[] }
  const wordCount = typedPost.body
    ? (typedPost.body as PortableTextBlock[])
        .filter((block) => block._type === "block")
        .flatMap((block) => block.children ?? [])
        .reduce((sum, child) => {
          return sum + (child.text ?? "").split(/\s+/).filter(Boolean).length
        }, 0)
    : undefined

  const title = typedPost.title
  const category = typedPost.category
  const categoryLabel = category
    ? (() => {
        try {
          return t(`categories.${category}` as Parameters<typeof t>[0])
        } catch {
          return category.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
        }
      })()
    : null

  const date = typedPost.publishedAt
    ? new Date(typedPost.publishedAt).toLocaleDateString(LOCALE_TO_BCP47[locale] || "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null
  const readTime = typedPost.readTime ?? null

  const imageUrl =
    isSanityConfigured && typedPost.featuredImage
      ? urlFor(typedPost.featuredImage).width(1200).height(630).url()
      : null

  return (
    <main className="py-16 sm:py-24">
      {post && (
        <JsonLdScript
          data={buildJsonLdGraph(
            generateArticleJsonLd({
              title: typedPost.title,
              description: typedPost.excerpt ?? undefined,
              url:
                locale === "en"
                  ? `${BASE_URL}/blog/${typedPost.slug}`
                  : `${BASE_URL}/${locale}/blog/${typedPost.slug}`,
              locale,
              datePublished: typedPost.publishedAt ?? undefined,
              dateModified: typedPost._updatedAt,
              authorName: author?.name ?? "GetGo Travel",
              imageUrl: imageUrl ?? undefined,
              articleSection: typedPost.category ?? undefined,
              authorSameAs: (author?.sameAs?.filter(Boolean) as string[]) ?? undefined,
              wordCount: wordCount ?? undefined,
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
            {categoryLabel && <Badge variant="secondary">{categoryLabel}</Badge>}
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              {author?.name && (
                <span className="flex items-center gap-1">
                  <User className="size-4" />
                  {author.name}
                </span>
              )}
              {date && (
                <span className="flex items-center gap-1">
                  <Calendar className="size-4" />
                  {date}
                </span>
              )}
              {readTime && (
                <span className="flex items-center gap-1">
                  <Clock className="size-4" />
                  {readTime}
                </span>
              )}
            </div>
          </header>

          {/* Featured Image */}
          {typedPost.featuredImage ? (
            <div className="mt-8 aspect-video relative rounded-xl overflow-hidden">
              <Image
                src={urlFor(typedPost.featuredImage).width(800).height(450).url()}
                alt={typedPost.featuredImage?.alt || title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 768px"
                priority
                {...(typedPost.featuredImageLqip
                  ? {
                      placeholder: "blur" as const,
                      blurDataURL: typedPost.featuredImageLqip as string,
                    }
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
          {typedPost.body ? (
            <div className="mt-10">
              <PortableText value={typedPost.body} />
            </div>
          ) : (
            <p className="mt-10 text-muted-foreground">{t("noContent")}</p>
          )}
        </FadeIn>

        <Separator className="my-10" />

        {/* Author */}
        {author && (
          <div className="flex items-start gap-4">
            {author.photo ? (
              <div className="size-12 shrink-0 rounded-full overflow-hidden relative">
                <Image
                  src={urlFor(author.photo).width(96).height(96).url()}
                  alt={author.name}
                  fill
                  className="object-cover"
                  sizes="48px"
                  {...(author.photoLqip
                    ? { placeholder: "blur" as const, blurDataURL: author.photoLqip as string }
                    : {})}
                />
              </div>
            ) : (
              <div className="size-12 shrink-0 rounded-full bg-neutral-200 flex items-center justify-center text-xs text-neutral-400">
                {tc("photo")}
              </div>
            )}
            <div>
              <p className="font-semibold text-foreground">{author.name}</p>
              {author.bio && <p className="text-sm text-muted-foreground">{author.bio}</p>}
              {author.credentials && author.credentials.length > 0 && (
                <ul className="mt-1 flex flex-wrap gap-1">
                  {author.credentials.map((cred) => (
                    <li
                      key={cred}
                      className="text-xs text-muted-foreground bg-neutral-100 rounded px-2 py-0.5"
                    >
                      {cred}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <Separator className="my-10" />

        {/* CTA */}
        <CtaSection
          title={t("readyToPlan")}
          subtitle={t("readyToPlanDescription")}
          primaryLabel={t("browseCruises")}
          primaryHref="/cruises"
          secondaryLabel={t("talkToOurTeam")}
          secondaryHref="/contact"
          className="mt-16 rounded-2xl bg-emerald-bay/5 p-8 sm:p-12"
        />
      </article>
    </main>
  )
}
