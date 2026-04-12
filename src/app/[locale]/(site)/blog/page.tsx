import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import type { BlogPostItem } from "@/components/blog/blog-grid"
import { BlogGrid } from "@/components/blog/blog-grid"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { Link } from "@/i18n/navigation"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { buildPageMetadata } from "@/lib/i18n-metadata"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { BLOG_POSTS_QUERY } from "@/sanity/lib/queries"
import type { SanityBlogPostListItem } from "@/sanity/types"

export const revalidate = 3600 // 1 hour

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/blog",
    locale,
    titleKey: "blogTitle",
    descriptionKey: "blogDescription",
    ogImagePath: "/images/og-blog.jpg",
  })
}

export default async function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt, sanityPosts] = await Promise.all([
    getTranslations("blog"),
    getTranslations("nav"),
    sanityFetch<SanityBlogPostListItem[]>({
      query: BLOG_POSTS_QUERY,
      params: { language: locale },
      tags: ["blogPost"],
    }),
  ])

  const posts = sanityPosts ?? []
  const useSanity = posts.length > 0

  const pageUrl = locale === "en" ? `${BASE_URL}/blog` : `${BASE_URL}/${locale}/blog`
  const collectionItems = useSanity
    ? posts
        .filter((p) => p.title)
        .map((p) => ({
          name: p.title,
          url:
            locale === "en" ? `${BASE_URL}/blog/${p.slug}` : `${BASE_URL}/${locale}/blog/${p.slug}`,
        }))
    : undefined

  const blogPosts: BlogPostItem[] = posts.map((post) => ({
    _id: post._id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt ?? null,
    category: post.category ?? null,
    regions: post.regions ?? null,
    publishedAt: post.publishedAt ?? null,
    featured: post.featured ?? null,
    readTime: post.readTime ?? null,
    featuredImage: post.featuredImage ? { alt: post.featuredImage.alt ?? undefined } : null,
    featuredImageUrl: post.featuredImage
      ? urlFor(post.featuredImage).width(600).height(340).url()
      : null,
    featuredImageLqip: (post.featuredImageLqip as string) ?? null,
    author: post.author
      ? {
          name: post.author.name,
          photo: post.author.photo ? { alt: post.author.name } : null,
          photoUrl: post.author.photo ? urlFor(post.author.photo).width(48).height(48).url() : null,
          photoLqip: (post.author.photoLqip as string) ?? null,
        }
      : null,
  }))

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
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
        )}
        scriptKey="graph"
      />
      <Suspense fallback={null}>
        <BlogGrid posts={blogPosts} locale={locale} />
      </Suspense>
    </ListingPageLayout>
  )
}
