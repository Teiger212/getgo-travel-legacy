import type { Metadata } from "next"
import Link from "next/link"
import { Clock, ArrowRight } from "lucide-react"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "Travel Journal | GetGo Travel",
  description:
    "Honest travel stories, guides, and tips for exploring Ha Long Bay. Written by locals who know every cave, cove, and floating village.",
}

const posts = [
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

export default function BlogPage() {
  return (
    <main className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            Travel Journal
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-neutral-600">
            Honest stories, practical guides, and local insights to help you
            get the most out of your Ha Long Bay experience. Written by our
            team — the same people who answer your emails and book your cruises.
          </p>
        </div>

        {/* Blog Grid */}
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Card key={post.slug} className="overflow-hidden">
              <div className="aspect-[16/9] bg-neutral-200 flex items-center justify-center text-sm text-neutral-400">
                Article cover image
              </div>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{post.category}</Badge>
                </div>
                <CardTitle className="text-lg leading-snug">
                  <Link
                    href={`/blog/${post.slug}`}
                    className="hover:underline"
                  >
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
              <CardContent>
                <p className="text-sm leading-relaxed text-neutral-600">
                  {post.excerpt}
                </p>
              </CardContent>
              <CardFooter>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/blog/${post.slug}`}>
                    Read More
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </main>
  )
}
