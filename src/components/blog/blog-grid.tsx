"use client"

import { ArrowRight, BookOpen, Clock } from "lucide-react"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { Suspense, useMemo, useState } from "react"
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

function BlogGridInner({ posts, locale }: BlogGridProps) {
  const t = useTranslations("blog")
  const tc = useTranslations("common")
  const searchParams = useSearchParams()

  // React state is the source of truth — initialized from URL, synced back on change
  const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get("category") ?? "")
  const [selectedRegion, setSelectedRegion] = useState(() => searchParams.get("region") ?? "")

  function syncUrl(category: string, region: string) {
    const params = new URLSearchParams()
    if (category) params.set("category", category)
    if (region) params.set("region", region)
    const qs = params.toString()
    const path = window.location.pathname
    window.history.replaceState(null, "", qs ? `${path}?${qs}` : path)
  }

  function setFilter(key: "category" | "region", value: string) {
    const nextCategory = key === "category" ? value : selectedCategory
    const nextRegion = key === "region" ? value : selectedRegion
    setSelectedCategory(nextCategory)
    setSelectedRegion(nextRegion)
    syncUrl(nextCategory, nextRegion)
  }

  function clearFilters() {
    setSelectedCategory("")
    setSelectedRegion("")
    syncUrl("", "")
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
  const pillActive = `${pillBase} bg-primary text-primary-foreground`
  const pillInactive = `${pillBase} border border-input bg-card text-foreground hover:bg-secondary`

  return (
    <div className="mt-8">
      {/* Category filter pills */}
      <div
        data-testid="category-pills"
        className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-2 scrollbar-hide"
      >
        <button
          type="button"
          className={!selectedCategory ? pillActive : pillInactive}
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
              className={selectedCategory === cat ? pillActive : pillInactive}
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
            className={!selectedRegion ? pillActive : pillInactive}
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
                className={selectedRegion === region ? pillActive : pillInactive}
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
        <StaggerChildren
          key={`${selectedCategory}:${selectedRegion}`}
          className="mt-6 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-10"
        >
          {filtered.map((post, index) => {
            let categoryLabel: string | null = null
            if (post.category) {
              try {
                categoryLabel = t(`categories.${post.category}`)
              } catch {
                categoryLabel = post.category
                  .replace(/-/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())
              }
            }

            const readingMinutes = computeReadingTime(post.excerpt ?? "")
            const bcp47Locale = LOCALE_TO_BCP47[locale] ?? locale

            return (
              <StaggerItem
                key={post._id}
                className={index === 0 ? "sm:col-span-2 lg:col-span-2" : ""}
              >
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
                          ? {
                              placeholder: "blur" as const,
                              blurDataURL: post.featuredImageLqip,
                            }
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
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {post.excerpt}
                      </p>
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
                                ? {
                                    placeholder: "blur" as const,
                                    blurDataURL: post.author.photoLqip,
                                  }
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
              </StaggerItem>
            )
          })}
        </StaggerChildren>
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
