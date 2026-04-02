"use client"

import { ArrowRight, Clock } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { Suspense, useMemo } from "react"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { EmptyState } from "@/components/shared/empty-state"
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
import { useFilterState } from "@/hooks/use-filter-state"
import { Link } from "@/i18n/navigation"
import { LOCALE_TO_BCP47 } from "@/lib/constants"
import { computeReadingTime } from "@/lib/reading-time"

const CATEGORIES = [
  "destination-guides",
  "travel-tips",
  "food-drink",
  "cruise-reviews",
  "planning-logistics",
] as const

const REGIONS = [
  "halong",
  "hanoi",
  "sapa",
  "northeast",
  "ninhbinh",
  "hue",
  "hoian",
  "centralHighlands",
  "southCoast",
  "hochiminh",
  "mekong",
] as const

export interface BlogPostItem {
  _id: string
  slug: string
  title: string
  excerpt?: string | null
  category?: string | null
  regions?: string[] | null
  publishedAt?: string | null
  featured?: boolean | null
  readTime?: string | null
  featuredImage?: { alt?: string } | null
  featuredImageUrl?: string | null
  featuredImageLqip?: string | null
  author?: {
    name: string
    photo?: { alt?: string } | null
    photoUrl?: string | null
    photoLqip?: string | null
  } | null
}

interface BlogGridProps {
  posts: BlogPostItem[]
  locale: string
}

function BlogGridSkeleton() {
  return (
    <div className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-10">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-video bg-neutral-200 rounded-lg" />
          <div className="mt-4 h-4 bg-neutral-200 rounded w-3/4" />
          <div className="mt-2 h-3 bg-neutral-200 rounded w-1/2" />
        </div>
      ))}
    </div>
  )
}

function getCategoryLabel(
  category: string | null | undefined,
  t: ReturnType<typeof useTranslations<"blog">>,
): string | null {
  if (!category) return null
  try {
    return t(`categories.${category}`)
  } catch {
    return category.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  }
}

function FeaturedRow({
  heroes,
  sidebar,
  locale,
  t,
  tc,
}: {
  heroes: BlogPostItem[]
  sidebar: BlogPostItem | null
  locale: string
  t: ReturnType<typeof useTranslations<"blog">>
  tc: ReturnType<typeof useTranslations<"common">>
}) {
  const bcp47Locale = LOCALE_TO_BCP47[locale] ?? locale

  return (
    <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
      {/* Left — 2 stacked hero cards (2 cols) */}
      <div className="lg:col-span-2 flex flex-col gap-6 lg:gap-8">
        {heroes.map((hero, i) => {
          const heroCategory = getCategoryLabel(hero.category, t)
          const heroReadingMinutes = computeReadingTime(hero.excerpt ?? "")
          return (
            <Link key={hero._id} href={`/blog/${hero.slug}`} className="group block flex-1">
              <div className="relative h-full min-h-[220px] sm:min-h-[260px] rounded-xl overflow-hidden">
                {hero.featuredImageUrl ? (
                  <Image
                    src={hero.featuredImageUrl}
                    alt={hero.featuredImage?.alt ?? hero.title}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    sizes="(max-width: 1024px) 100vw, 66vw"
                    priority={i === 0}
                    {...(hero.featuredImageLqip
                      ? { placeholder: "blur" as const, blurDataURL: hero.featuredImageLqip }
                      : {})}
                  />
                ) : (
                  <div className="w-full h-full bg-neutral-200 flex items-center justify-center text-neutral-400">
                    {t("articleCoverImage")}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
                  {heroCategory && (
                    <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded-full bg-white/20 text-white backdrop-blur-sm mb-2">
                      {heroCategory}
                    </span>
                  )}
                  <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug tracking-tight line-clamp-2">
                    {hero.title}
                  </h3>
                  {hero.excerpt && (
                    <p className="mt-1.5 text-sm text-white/80 line-clamp-1 max-w-2xl hidden sm:block">
                      {hero.excerpt}
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-3 text-xs text-white/70">
                    {hero.publishedAt && (
                      <span>
                        {new Date(hero.publishedAt).toLocaleDateString(bcp47Locale, {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </span>
                    )}
                    {hero.readTime && (
                      <span className="flex items-center gap-1">
                        <Clock className="size-3" />
                        {t("minRead", { count: heroReadingMinutes })}
                      </span>
                    )}
                    {hero.author && (
                      <span className="flex items-center gap-1">
                        {hero.author.photoUrl && (
                          <span className="size-4 rounded-full overflow-hidden relative inline-block flex-shrink-0">
                            <Image
                              src={hero.author.photoUrl}
                              alt={hero.author.name}
                              fill
                              className="object-cover"
                              {...(hero.author.photoLqip
                                ? {
                                    placeholder: "blur" as const,
                                    blurDataURL: hero.author.photoLqip,
                                  }
                                : {})}
                            />
                          </span>
                        )}
                        {hero.author.name}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Right — 1 sidebar card (1 col, full height) */}
      {sidebar && <BlogCard post={sidebar} locale={locale} t={t} tc={tc} />}
    </div>
  )
}

function BlogCard({
  post,
  locale,
  t,
  tc,
}: {
  post: BlogPostItem
  locale: string
  t: ReturnType<typeof useTranslations<"blog">>
  tc: ReturnType<typeof useTranslations<"common">>
}) {
  const bcp47Locale = LOCALE_TO_BCP47[locale] ?? locale
  const categoryLabel = getCategoryLabel(post.category, t)
  const readingMinutes = computeReadingTime(post.excerpt ?? "")

  return (
    <Card data-testid="blog-card" className="h-full flex flex-col overflow-hidden">
      {post.featuredImageUrl ? (
        <div className="aspect-video relative overflow-hidden">
          <Image
            src={post.featuredImageUrl}
            alt={post.featuredImage?.alt ?? post.title}
            fill
            className="object-cover transition-transform duration-300 ease-out hover:scale-105"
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
              {new Date(post.publishedAt).toLocaleDateString(bcp47Locale, {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="size-3" />
            {t("minRead", { count: readingMinutes })}
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        {post.excerpt && (
          <p className="text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>
        )}
        {post.author && (
          <div className="mt-3 flex items-center gap-2">
            {post.author.photoUrl && (
              <div className="size-6 rounded-full overflow-hidden relative flex-shrink-0">
                <Image
                  src={post.author.photoUrl}
                  alt={post.author.name}
                  fill
                  className="object-cover"
                  {...(post.author.photoLqip
                    ? { placeholder: "blur" as const, blurDataURL: post.author.photoLqip }
                    : {})}
                />
              </div>
            )}
            <p className="text-xs text-muted-foreground">{post.author.name}</p>
          </div>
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
  )
}

function BlogGridInner({ posts, locale }: BlogGridProps) {
  const t = useTranslations("blog")
  const tc = useTranslations("common")
  const { setParam, clearFilters, searchParams } = useFilterState({
    filterKeys: ["category", "region"],
  })

  const selectedCategory = searchParams.get("category") ?? ""
  const selectedRegion = searchParams.get("region") ?? ""

  function setFilter(key: "category" | "region", value: string) {
    setParam(key, value)
  }

  // Compute which regions have at least one post
  const availableRegions = useMemo(() => {
    const regionSet = new Set<string>()
    for (const post of posts) {
      if (post.regions) {
        for (const r of post.regions) {
          regionSet.add(r)
        }
      }
    }
    return REGIONS.filter((r) => regionSet.has(r))
  }, [posts])

  const showRegionPills = availableRegions.length > 0

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      if (selectedCategory && p.category !== selectedCategory) return false
      if (selectedRegion && (!p.regions || !p.regions.includes(selectedRegion))) return false
      return true
    })
  }, [posts, selectedCategory, selectedRegion])

  if (posts.length === 0) {
    return (
      <div data-testid="empty-state" className="mt-8">
        <EmptyState
          heading={t("storiesComingSoon")}
          body={t("storiesComingSoonBody")}
          clearLabel={tc("clearFilters")}
        />
      </div>
    )
  }

  const pillBase =
    "h-9 px-4 text-sm font-semibold rounded-full transition-colors duration-150 whitespace-nowrap"
  const catActive = `${pillBase} bg-primary text-primary-foreground`
  const catInactive = `${pillBase} border border-primary/30 bg-card text-foreground hover:bg-primary/10`
  const regActive = `${pillBase} bg-golden-hour text-white`
  const regInactive = `${pillBase} border border-golden-hour/30 bg-card text-foreground hover:bg-golden-hour/10`

  return (
    <div className="mt-8">
      {/* Category filter pills */}
      <div
        data-testid="category-pills"
        className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-2 scrollbar-hide"
      >
        <button
          type="button"
          className={!selectedCategory ? catActive : catInactive}
          onClick={() => setFilter("category", "")}
          data-active={!selectedCategory ? "true" : "false"}
        >
          {t("filterAll")}
        </button>
        {CATEGORIES.map((cat) => {
          let label: string
          try {
            label = t(`categories.${cat}`)
          } catch {
            label = cat.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
          }
          return (
            <button
              key={cat}
              type="button"
              className={selectedCategory === cat ? catActive : catInactive}
              onClick={() => setFilter("category", selectedCategory === cat ? "" : cat)}
              data-active={selectedCategory === cat ? "true" : "false"}
            >
              {label}
            </button>
          )
        })}
      </div>

      {/* Region filter pills (only shown when posts have region data) */}
      {showRegionPills && (
        <div
          data-testid="region-pills"
          className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-2 mt-4 scrollbar-hide"
        >
          <button
            type="button"
            className={!selectedRegion ? regActive : regInactive}
            onClick={() => setFilter("region", "")}
            data-active={!selectedRegion ? "true" : "false"}
          >
            {t("filterAll")}
          </button>
          {availableRegions.map((region) => {
            let label: string
            try {
              label = t(`regions.${region}`)
            } catch {
              label = region
            }
            return (
              <button
                key={region}
                type="button"
                className={selectedRegion === region ? regActive : regInactive}
                onClick={() => setFilter("region", selectedRegion === region ? "" : region)}
                data-active={selectedRegion === region ? "true" : "false"}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}

      {/* Empty state when filters produce no results */}
      {filtered.length === 0 ? (
        <div data-testid="empty-state" className="mt-8">
          <EmptyState
            heading={t("noMatchHeading")}
            body={t("noMatchBody")}
            clearLabel={tc("clearFilters")}
            onClearFilters={clearFilters}
          />
        </div>
      ) : (
        <div key={`${selectedCategory}:${selectedRegion}`} className="mt-6 space-y-8 lg:space-y-10">
          {/* Featured row: 2 stacked hero cards (2 cols) + 1 sidebar card (1 col) */}
          {filtered.length >= 1 && (
            <FeaturedRow
              heroes={filtered.slice(0, 2)}
              sidebar={filtered[2] ?? null}
              locale={locale}
              t={t}
              tc={tc}
            />
          )}

          {/* Remaining posts in standard 3-col grid */}
          {filtered.length > 3 && (
            <StaggerChildren className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-10">
              {filtered.slice(3).map((post) => (
                <StaggerItem key={post._id}>
                  <BlogCard post={post} locale={locale} t={t} tc={tc} />
                </StaggerItem>
              ))}
            </StaggerChildren>
          )}
        </div>
      )}
    </div>
  )
}

export function BlogGrid({ posts, locale }: BlogGridProps) {
  return (
    <Suspense fallback={<BlogGridSkeleton />}>
      <BlogGridInner posts={posts} locale={locale} />
    </Suspense>
  )
}
