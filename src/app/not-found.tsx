import { Compass } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { BASE_URL, getBrandFromHostname } from "@/lib/constants"

const brandName = getBrandFromHostname(new URL(BASE_URL).hostname)

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `Page Not Found | ${brandName}`,
    description: "The page you are looking for does not exist or has been moved.",
  }
}

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-neutral-100">
          <Compass className="size-8 text-neutral-400" />
        </div>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          You&apos;ve Drifted Off Course
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          The page you are looking for does not exist — it may have been moved or the link might be
          outdated. Let us help you find your way back to the bay.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" asChild>
            <Link href="/">Back to Homepage</Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/cruises">Browse Cruises</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
