// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    if (key === "notSureCta") return "Not sure where to book?"
    if (key === "hubLinkText") return "Read our honest guide"
    return key
  },
}))

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

import { RelatedGuidesSection } from "./related-guides-section"

describe("RelatedGuidesSection", () => {
  it("renders the CTA copy and links to the default hub guide", () => {
    render(<RelatedGuidesSection />)
    expect(screen.getByText("Not sure where to book?")).toBeInTheDocument()
    const link = screen.getByRole("link", { name: /read our honest guide/i })
    expect(link).toHaveAttribute("href", "/guides/how-to-book-a-vietnam-tour")
  })

  it("supports overriding the default hub slug", () => {
    render(<RelatedGuidesSection defaultHubSlug="some-other-guide" />)
    const link = screen.getByRole("link", { name: /read our honest guide/i })
    expect(link).toHaveAttribute("href", "/guides/some-other-guide")
  })

  it("ignores the relatedGuides prop in v1 (defaults to hub link)", () => {
    render(
      <RelatedGuidesSection
        relatedGuides={[{ _id: "g1", slug: "different-guide", title: "Different guide" }]}
      />,
    )
    // v1 always renders the hub link, even when curated relatedGuides are passed.
    // This test pins the v1 behaviour so the v1.1 cards render is a deliberate change.
    const link = screen.getByRole("link", { name: /read our honest guide/i })
    expect(link).toHaveAttribute("href", "/guides/how-to-book-a-vietnam-tour")
    expect(screen.queryByText("Different guide")).not.toBeInTheDocument()
  })
})
