import { Calendar, Clock, User } from "lucide-react"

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
import { FadeIn } from "@/components/animations"
import { ArticleJsonLd } from "next-seo"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { PortableText } from "@/components/portable-text"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Link } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import { isSanityConfigured } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { BLOG_POST_BY_SLUG_QUERY, BLOG_SLUGS_QUERY } from "@/sanity/lib/queries"
import type { SanityBlogPost } from "@/sanity/types"

export const revalidate = 60

export async function generateStaticParams() {
  const slugs = await sanityFetch<{ slug: string }[]>({
    query: BLOG_SLUGS_QUERY,
    tags: ["blogPost"],
  })

  const blogSlugs = (slugs || []).map((s) => s.slug)

  return routing.locales.flatMap((locale) => blogSlugs.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const post = await sanityFetch<SanityBlogPost | null>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["blogPost"],
  })

  const path = `/blog/${slug}`
  const canonical =
    locale === "en"
      ? `https://getgotravel.com.vn${path}`
      : `https://getgotravel.com.vn/${locale}${path}`

  const ogImage =
    isSanityConfigured && post?.featuredImage
      ? urlFor(post.featuredImage).width(1200).height(630).url()
      : "/images/og-blog.jpg"

  const title =
    post?.seo?.metaTitle ||
    (post
      ? `${post.title} | GetGo Travel`
      : "First Time in Ha Long Bay? Here Is What We Wish Someone Had Told Us | GetGo Travel")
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
      locale,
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

  const t = await getTranslations("blogDetail")
  const tc = await getTranslations("common")
  const nt = await getTranslations("nav")

  const post = await sanityFetch<SanityBlogPost | null>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: ["blogPost"],
  })

  // Determine display values — Sanity data with fallback to hardcoded
  const title = post?.title || "First Time in Ha Long Bay? Here Is What We Wish Someone Had Told Us"
  const category = post?.category || "Travel Guide"
  const authorName = post?.author?.name || "Linh Nguyen"
  const authorBio =
    post?.author?.bio ||
    "Founder & Lead Travel Specialist at GetGo Travel. Born in Quang Ninh province and still happiest on the water."
  const date = post?.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString(localeToBcp47[locale] || "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "February 28, 2026"
  const readTime = post?.readTime || "8 min read"

  const imageUrl =
    isSanityConfigured && post?.featuredImage
      ? urlFor(post.featuredImage).width(1200).height(630).url()
      : null

  return (
    <main className="py-16 sm:py-24">
      {post && (
        <ArticleJsonLd
          type="Article"
          headline={post.title}
          description={post.excerpt}
          url={
            locale === "en"
              ? `https://getgotravel.com.vn/blog/${post.slug}`
              : `https://getgotravel.com.vn/${locale}/blog/${post.slug}`
          }
          datePublished={post.publishedAt}
          author={{ name: post.author?.name ?? post.authorName ?? "GetGo Travel" }}
          publisher={{ name: "GetGo Travel", url: "https://getgotravel.com.vn" }}
          image={imageUrl ?? undefined}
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
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              {title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-neutral-500">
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
          {post?.featuredImage ? (
            <div className="mt-8 aspect-[16/9] relative rounded-xl overflow-hidden">
              <Image
                src={urlFor(post.featuredImage).width(800).height(450).url()}
                alt={title}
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
            <div className="mt-8 aspect-[16/9] rounded-xl bg-neutral-200 flex items-center justify-center text-neutral-400">
              {t("featuredArticleImage")}
            </div>
          )}
        </FadeIn>

        {/* Article Body */}
        <FadeIn delay={0.2}>
          {post?.body ? (
            <div className="mt-10">
              <PortableText value={post.body} />
            </div>
          ) : (
            <div className="mt-10 space-y-6 text-neutral-700 leading-relaxed">
              <p className="text-lg">
                We have helped thousands of travelers plan their first Ha Long Bay cruise, and the
                same questions come up again and again. This guide is our honest answer to all of
                them — the advice we give friends, not the polished version you find in most travel
                blogs.
              </p>

              <h2 className="text-2xl font-semibold text-neutral-900 pt-4">
                Choose Your Cruise Before Your Dates
              </h2>
              <p>
                This might sound backwards, but hear us out. The cruise you choose matters more than
                the exact dates. A great cruise in January will give you a better experience than a
                mediocre one in the &quot;perfect&quot; weather of October. Start by deciding on
                your budget, preferred duration, and what kind of experience you want — then find
                the cruise that matches, then pick your dates.
              </p>
              <p>
                Day cruises are ideal if you are short on time or want to keep costs low. Overnight
                cruises (2 days / 1 night) are our most popular option — you get the sunset, the
                stargazing, and the sunrise over the karsts. Three-day cruises go deeper into the
                bay, often reaching Lan Ha Bay, where the waters are calmer and the crowds thinner.
              </p>

              <h2 className="text-2xl font-semibold text-neutral-900 pt-4">
                How to Spot a Scam (and Avoid One)
              </h2>
              <p>
                Unfortunately, scams exist in the Ha Long Bay cruise industry. Here are the red
                flags we tell every traveler to watch for:
              </p>
              <ul className="list-disc space-y-2 pl-6">
                <li>
                  <strong>Prices that seem too good to be true.</strong> A legitimate overnight
                  cruise with meals and activities cannot cost $50 per person. If the price is
                  dramatically below market rate, something is being cut — usually safety, food
                  quality, or both.
                </li>
                <li>
                  <strong>Stock photos or heavily edited images.</strong> Ask for recent, unedited
                  photos of the cabins and ship. A reputable operator will happily share them.
                </li>
                <li>
                  <strong>Vague itineraries.</strong> A good cruise operator gives you a detailed,
                  hour-by-hour itinerary. If they cannot tell you exactly what you will see and do,
                  that is a warning sign.
                </li>
                <li>
                  <strong>No reviews on independent platforms.</strong> Check TripAdvisor and Google
                  Reviews, not just the operator&apos;s own website.
                </li>
              </ul>

              <h2 className="text-2xl font-semibold text-neutral-900 pt-4">What to Pack</h2>
              <p>
                The bay&apos;s weather can change quickly. Here is what we recommend regardless of
                season:
              </p>
              <ul className="list-disc space-y-2 pl-6">
                <li>
                  Swimsuit and quick-dry towel (most cruises provide towels, but having your own is
                  handy for kayaking)
                </li>
                <li>Light rain jacket — even in the dry season, a passing shower is possible</li>
                <li>Sunscreen and hat for the sundeck</li>
                <li>Comfortable shoes for cave visits (the steps can be steep and slippery)</li>
                <li>Camera with a waterproof case if you plan to kayak</li>
                <li>
                  Motion sickness medication if you are prone — the bay is generally calm, but it is
                  better to be prepared
                </li>
              </ul>

              <h2 className="text-2xl font-semibold text-neutral-900 pt-4">
                The One Thing Most Guides Will Not Tell You
              </h2>
              <p>
                Ha Long Bay can get crowded, especially at the most popular stops like Sung Sot Cave
                and Ti Top Island. If avoiding crowds matters to you, consider a cruise that visits
                Bai Tu Long Bay or Lan Ha Bay instead. These areas are equally stunning, less
                visited, and increasingly popular with experienced travelers who have done their
                research.
              </p>
              <p>
                Alternatively, travel midweek instead of on weekends, and avoid Vietnamese public
                holidays (especially Tet in late January or early February). The difference in crowd
                levels is dramatic.
              </p>
            </div>
          )}
        </FadeIn>

        <Separator className="my-10" />

        {/* Author */}
        <div className="flex items-start gap-4">
          {post?.author?.photo ? (
            <div className="size-12 shrink-0 rounded-full overflow-hidden relative">
              <Image
                src={urlFor(post.author.photo).width(96).height(96).url()}
                alt={authorName}
                fill
                className="object-cover"
                sizes="48px"
                {...(post.author.photoLqip
                  ? { placeholder: "blur" as const, blurDataURL: post.author.photoLqip }
                  : {})}
              />
            </div>
          ) : (
            <div className="size-12 shrink-0 rounded-full bg-neutral-200 flex items-center justify-center text-xs text-neutral-400">
              {tc("photo")}
            </div>
          )}
          <div>
            <p className="font-semibold text-neutral-900">{authorName}</p>
            <p className="text-sm text-neutral-500">{authorBio}</p>
          </div>
        </div>

        <Separator className="my-10" />

        {/* CTA */}
        <div className="rounded-xl bg-neutral-50 px-6 py-8 text-center">
          <h3 className="text-xl font-semibold text-neutral-900">{t("readyToPlan")}</h3>
          <p className="mx-auto mt-2 max-w-lg text-sm text-neutral-600">
            {t("readyToPlanDescription")}
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild>
              <Link href="/cruises">{t("browseCruises")}</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/contact">{t("talkToOurTeam")}</Link>
            </Button>
          </div>
        </div>
      </article>
    </main>
  )
}
