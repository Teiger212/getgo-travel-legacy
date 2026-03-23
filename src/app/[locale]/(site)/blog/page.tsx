import { ArrowRight, Clock } from "lucide-react"

const localeToBcp47: Record<string, string> = {
  en: "en-US",
  vi: "vi-VN",
  zh: "zh-CN",
  ko: "ko-KR",
  ja: "ja-JP",
}

import type { Metadata } from "next"
import Image from "next/image"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { FadeIn, StaggerChildren, StaggerItem } from "@/components/animations"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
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
import { BASE_URL } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { BLOG_POSTS_QUERY } from "@/sanity/lib/queries"
import type { SanityBlogPost } from "@/sanity/types"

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
      locale,
      type: "website",
      images: [{ url: "/images/og-blog.jpg", width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

const fallbackPosts = [
  {
    title: "First Time in Ha Long Bay? Here Is What We Wish Someone Had Told Us",
    slug: "first-time-ha-long-bay-guide",
    excerpt:
      "From choosing the right cruise to packing the essentials, this is the honest guide we write for our friends. No fluff — just the things that actually make a difference.",
    date: "February 28, 2026",
    readTime: "8 min read",
    category: "Travel Guide",
  },
  {
    title: "Ha Long Bay vs Lan Ha Bay: Which Should You Visit?",
    slug: "ha-long-bay-vs-lan-ha-bay",
    excerpt:
      "Most travelers do not realize there are two bays worth exploring. We break down the differences — scenery, crowds, activities, and which cruises visit each one.",
    date: "February 12, 2026",
    readTime: "6 min read",
    category: "Comparison",
  },
  {
    title: "The Best Time to Visit Ha Long Bay (Month by Month)",
    slug: "best-time-visit-ha-long-bay",
    excerpt:
      "Weather, crowds, and prices change dramatically throughout the year. Here is an honest breakdown of what to expect each month so you can plan around your priorities.",
    date: "January 20, 2026",
    readTime: "5 min read",
    category: "Planning",
  },
]

export default async function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const t = await getTranslations("blog")
  const tc = await getTranslations("common")
  const nt = await getTranslations("nav")

  const sanityPosts = await sanityFetch<SanityBlogPost[]>({
    query: BLOG_POSTS_QUERY,
    params: { language: locale },
    tags: ["blogPost"],
  })

  const useSanity = sanityPosts?.length > 0

  return (
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
          locale={locale}
        />

        {/* Header */}
        <FadeIn direction="up" className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            {t("pageTitle")}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-neutral-600">{t("pageDescription")}</p>
        </FadeIn>

        {/* Blog Grid */}
        <StaggerChildren className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {useSanity
            ? sanityPosts.map((post) => (
                <StaggerItem key={post._id}>
                  <Card className="h-full flex flex-col overflow-hidden">
                    {post.featuredImage ? (
                      <div className="aspect-[16/9] relative overflow-hidden">
                        <Image
                          src={urlFor(post.featuredImage).width(600).height(340).url()}
                          alt={post.title}
                          fill
                          className="object-cover"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          {...(post.featuredImageLqip
                            ? { placeholder: "blur" as const, blurDataURL: post.featuredImageLqip }
                            : {})}
                        />
                      </div>
                    ) : (
                      <div className="aspect-[16/9] bg-neutral-200 flex items-center justify-center text-sm text-neutral-400">
                        {t("articleCoverImage")}
                      </div>
                    )}
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        {post.category && <Badge variant="secondary">{post.category}</Badge>}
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
                              localeToBcp47[locale] || "en-US",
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
                    </CardContent>
                    <CardFooter>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/blog/${post.slug}`}>
                          {tc("readMore")}
                          <ArrowRight className="size-4" />
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                </StaggerItem>
              ))
            : fallbackPosts.map((post) => (
                <StaggerItem key={post.slug}>
                  <Card className="h-full flex flex-col overflow-hidden">
                    <div className="aspect-[16/9] bg-neutral-200 flex items-center justify-center text-sm text-neutral-400">
                      {t("articleCoverImage")}
                    </div>
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{post.category}</Badge>
                      </div>
                      <CardTitle className="text-lg leading-snug">
                        <Link href={`/blog/${post.slug}`} className="hover:underline">
                          {post.title}
                        </Link>
                      </CardTitle>
                      <CardDescription className="flex items-center gap-3 text-xs">
                        <span>{post.date}</span>
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" />
                          {post.readTime}
                        </span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-grow">
                      <p className="text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>
                    </CardContent>
                    <CardFooter>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/blog/${post.slug}`}>
                          {tc("readMore")}
                          <ArrowRight className="size-4" />
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                </StaggerItem>
              ))}
        </StaggerChildren>
      </div>
    </main>
  )
}
