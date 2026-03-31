import { ArrowRight, BookOpen, Clock } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { CtaSection } from "@/components/shared/cta-section"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Link } from "@/i18n/navigation"
import { BASE_URL, LOCALE_TO_BCP47 } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { BLOG_POSTS_QUERY } from "@/sanity/lib/queries"
import type { SanityBlogPostListItem } from "@/sanity/types"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("blogTitle")
  const description = t("blogDescription")
  const path = "/blog"
  const canonical = locale === "en" ? `${BASE_URL}${path}` : `${BASE_URL}/${locale}${path}`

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
      type: "website",
      images: [{ url: `${BASE_URL}/images/og-blog.jpg`, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

export default async function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, tc, nt, sanityPosts] = await Promise.all([
    getTranslations("blog"),
    getTranslations("common"),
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
      {/* Blog Grid */}
      {!useSanity ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <BookOpen className="size-12 text-muted-foreground" />
          <h3 className="text-lg font-semibold">{t("emptyStateHeading")}</h3>
          <p className="text-sm text-muted-foreground text-center max-w-sm">
            {t("emptyStateBody")}
          </p>
        </div>
      ) : (
        <StaggerChildren className="mt-12 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-10">
          {posts.map((post, index) => {
            const categoryLabel = post.category
              ? (() => {
                  try {
                    return t(`categories.${post.category}`)
                  } catch {
                    return post.category.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
                  }
                })()
              : null

            return (
              <StaggerItem
                key={post._id}
                className={index === 0 ? "sm:col-span-2 lg:col-span-2" : ""}
              >
                <Card className="h-full flex flex-col overflow-hidden">
                  {post.featuredImage ? (
                    <div className="aspect-video relative overflow-hidden">
                      <Image
                        src={urlFor(post.featuredImage).width(600).height(340).url()}
                        alt={post.featuredImage.alt ?? post.title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        {...(post.featuredImageLqip
                          ? { placeholder: "blur" as const, blurDataURL: post.featuredImageLqip }
                          : {})}
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-neutral-200 flex items-center justify-center text-sm text-neutral-400">
                      {t("articleCoverImage")}
                    </div>
                  )}
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      {categoryLabel && <Badge variant="secondary">{categoryLabel}</Badge>}
                    </div>
                    <CardTitle className="text-lg leading-snug">
                      <Link href={`/blog/${post.slug}`} className="hover:underline">
                        {post.title}
                      </Link>
                    </CardTitle>
                    <CardDescription className="flex items-center gap-3 text-xs">
                      {post.publishedAt && (
                        <span>
                          {new Date(post.publishedAt).toLocaleDateString(
                            LOCALE_TO_BCP47[locale] || "en-US",
                            {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            },
                          )}
                        </span>
                      )}
                      {post.readTime && (
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" />
                          {post.readTime}
                        </span>
                      )}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    {post.excerpt && (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {post.excerpt}
                      </p>
                    )}
                    {post.author?.name && (
                      <p className="mt-2 text-xs text-muted-foreground">{post.author.name}</p>
                    )}
                  </CardContent>
                  <CardFooter>
                    <Button variant="ghost" asChild className="h-11">
                      <Link href={`/blog/${post.slug}`}>
                        {tc("readMore")}
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              </StaggerItem>
            )
          })}
        </StaggerChildren>
      )}
      <CtaSection
        title={t("ctaTitle")}
        subtitle={t("ctaDescription")}
        primaryLabel={t("ctaCruises")}
        primaryHref="/cruises"
        secondaryLabel={t("ctaTours")}
        secondaryHref="/tours"
        className="py-16 sm:py-24"
      />
    </ListingPageLayout>
  )
}
