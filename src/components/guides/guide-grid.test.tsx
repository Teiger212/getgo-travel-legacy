// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      emptyTitle: "Guides coming soon",
      emptyDescription: "We're writing honest guides.",
      featuredBadge: "Featured",
    }
    return map[key] ?? key
  },
}))

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt?: string; src: string }) => (
    // biome-ignore lint/performance/noImgElement: stub for unit test render
    <img src={src} alt={alt ?? ""} />
  ),
}))

vi.mock("@/components/animations/stagger-children", () => ({
  StaggerChildren: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  StaggerItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

import { GuideGrid, type GuideListItem } from "./guide-grid"

const SAMPLE: GuideListItem = {
  _id: "g1",
  slug: "how-to-book-a-vietnam-tour",
  title: "How to book a Vietnam tour",
  excerpt: "Honest comparison of booking paths.",
  isFeatured: true,
  lastReviewed: "2026-04-22",
  mainImageUrl: "https://example.com/hero.jpg",
  mainImageLqip: null,
  mainImageAlt: "Hero image",
}

describe("GuideGrid", () => {
  it("renders the empty state when no guides are passed", () => {
    render(<GuideGrid guides={[]} locale="en" />)
    expect(screen.getByText("Guides coming soon")).toBeInTheDocument()
  })

  it("renders a card with title + excerpt + link for each guide", () => {
    render(<GuideGrid guides={[SAMPLE]} locale="en" />)
    expect(screen.getByText("How to book a Vietnam tour")).toBeInTheDocument()
    expect(screen.getByText("Honest comparison of booking paths.")).toBeInTheDocument()
    const link = screen.getByRole("link", { name: /how to book a vietnam tour/i })
    expect(link).toHaveAttribute("href", "/guides/how-to-book-a-vietnam-tour")
  })

  it("renders the Featured badge when isFeatured is true", () => {
    render(<GuideGrid guides={[SAMPLE]} locale="en" />)
    expect(screen.getByText("Featured")).toBeInTheDocument()
  })

  it("does not render the Featured badge when isFeatured is false", () => {
    render(<GuideGrid guides={[{ ...SAMPLE, isFeatured: false }]} locale="en" />)
    expect(screen.queryByText("Featured")).not.toBeInTheDocument()
  })
})
