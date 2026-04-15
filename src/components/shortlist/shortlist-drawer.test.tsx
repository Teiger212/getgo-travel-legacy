// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: (ns?: string) => (key: string, _vars?: Record<string, unknown>) => {
    if (ns === "shortlist.drawer") {
      const map: Record<string, string> = {
        title: "Your shortlist",
        empty: "Nothing saved yet.",
        removeLabel: "Remove",
        emailMe: "Email me my shortlist",
        close: "Close",
      }
      return map[key] ?? key
    }
    if (ns === "shortlist.saveButton") {
      const map: Record<string, string> = {
        aria: "Save to your shortlist",
        ariaRemove: "Remove from your shortlist",
        labelSave: "Save",
        labelSaved: "Saved",
      }
      return map[key] ?? key
    }
    if (ns === "shortlist.emailForm") {
      const map: Record<string, string> = {
        heading: "Email heading",
        emailLabel: "Email",
        emailPlaceholder: "you@example.com",
        consent: "I agree",
        privacyLink: "Privacy",
        submit: "Send",
        sending: "Sending",
        success: "Sent",
        errorGeneric: "Error",
        errorInvalidEmail: "Bad email",
      }
      return map[key] ?? key
    }
    return key
  },
}))

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    ...rest
  }: {
    href: string
    children: React.ReactNode
    onClick?: () => void
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  usePathname: () => "/",
}))

vi.mock("@/lib/analytics/events", () => ({
  trackShortlistCapture: vi.fn(),
}))

import { KEY } from "@/lib/shortlist/storage"
import { ShortlistDrawer } from "./shortlist-drawer"

const RESOLVED_FIXTURE = {
  items: [
    {
      _id: "c-1",
      _type: "cruise",
      slug: { current: "halong-lux" },
      name: "Halong Lux",
      price: 199,
      imageUrl: "https://example.com/img.jpg",
    },
    {
      _id: "t-1",
      _type: "tour",
      slug: { current: "sapa-trek" },
      name: "Sapa Trek",
      price: 99,
      imageUrl: "https://example.com/sapa.jpg",
    },
  ],
}

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(RESOLVED_FIXTURE),
    }),
  )
})

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

function seedShortlist(ids: string[]) {
  const state = {
    items: ids.map((id) => ({
      id,
      slug: id,
      productType: id.startsWith("c") ? "cruise" : "tour",
      savedAt: Date.now(),
    })),
    locale: "en",
    version: 1,
  }
  localStorage.setItem(KEY, JSON.stringify(state))
}

describe("ShortlistDrawer", () => {
  it("renders empty state when no items saved", async () => {
    render(<ShortlistDrawer open={true} onOpenChange={vi.fn()} />)
    await waitFor(() => {
      expect(screen.getByText(/Nothing saved yet/i)).toBeInTheDocument()
    })
  })

  it("renders one row per saved item with name and link", async () => {
    seedShortlist(["c-1", "t-1"])
    render(<ShortlistDrawer open={true} onOpenChange={vi.fn()} />)
    await waitFor(() => {
      expect(screen.getByText("Halong Lux")).toBeInTheDocument()
      expect(screen.getByText("Sapa Trek")).toBeInTheDocument()
    })
    const cruiseLink = screen.getByRole("link", { name: "Halong Lux" })
    expect(cruiseLink).toHaveAttribute("href", "/cruises/halong-lux")
    const tourLink = screen.getByRole("link", { name: "Sapa Trek" })
    expect(tourLink).toHaveAttribute("href", "/tours/sapa-trek")
  })

  it("clicking remove updates state and persists via writeShortlist", async () => {
    seedShortlist(["c-1", "t-1"])
    render(<ShortlistDrawer open={true} onOpenChange={vi.fn()} />)
    await waitFor(() => expect(screen.getByText("Halong Lux")).toBeInTheDocument())

    const removeButtons = screen.getAllByRole("button", { name: /Remove/i })
    const user = userEvent.setup()
    await act(async () => {
      await user.click(removeButtons[0]!)
    })

    const stored = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    expect(stored.items.map((i: { id: string }) => i.id)).not.toContain("c-1")
  })

  it("renders the email-me CTA when items exist", async () => {
    seedShortlist(["c-1"])
    render(<ShortlistDrawer open={true} onOpenChange={vi.fn()} />)
    await waitFor(() => expect(screen.getByText("Halong Lux")).toBeInTheDocument())
    expect(screen.getByRole("button", { name: /Email me my shortlist/i })).toBeEnabled()
  })

  it("clicking email-me reveals the email form", async () => {
    seedShortlist(["c-1"])
    render(<ShortlistDrawer open={true} onOpenChange={vi.fn()} />)
    await waitFor(() => expect(screen.getByText("Halong Lux")).toBeInTheDocument())

    const user = userEvent.setup()
    await user.click(screen.getByRole("button", { name: /Email me my shortlist/i }))

    expect(screen.getByText(/Email heading/i)).toBeInTheDocument()
  })

  it("respects the open prop and onOpenChange callback", async () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(<ShortlistDrawer open={false} onOpenChange={onOpenChange} />)
    expect(screen.queryByText(/Your shortlist/i)).toBeNull()
    rerender(<ShortlistDrawer open={true} onOpenChange={onOpenChange} />)
    await waitFor(() => expect(screen.getByText(/Your shortlist/i)).toBeInTheDocument())
  })
})
