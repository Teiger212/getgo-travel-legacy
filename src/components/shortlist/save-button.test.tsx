// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string, vars?: Record<string, string>) => {
    if (key === "aria") return `Save ${vars?.name ?? ""} to your shortlist`
    if (key === "ariaRemove") return `Remove ${vars?.name ?? ""} from your shortlist`
    if (key === "labelSave") return "Save"
    if (key === "labelSaved") return "Saved"
    return key
  },
}))

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/cruises",
}))

const trackShortlistSave = vi.fn()
vi.mock("@/lib/analytics/events", () => ({
  trackShortlistSave: (...args: unknown[]) => trackShortlistSave(...args),
}))

import { KEY } from "@/lib/shortlist/storage"
import { SaveButton } from "./save-button"

const PRODUCT = {
  id: "p-1",
  slug: "halong-lux",
  productType: "cruise" as const,
  name: "Halong Lux",
}

beforeEach(() => {
  localStorage.clear()
  trackShortlistSave.mockReset()
})

afterEach(() => {
  localStorage.clear()
})

describe("SaveButton", () => {
  it("renders a button (not an anchor) so it's safe inside <Link>", () => {
    const { container } = render(<SaveButton product={PRODUCT} surface="card" />)
    const btn = container.querySelector("button")
    expect(btn).not.toBeNull()
    expect(btn?.getAttribute("type")).toBe("button")
    expect(container.querySelector("a")).toBeNull()
  })

  it("calls preventDefault and stopPropagation on click", async () => {
    const parentClick = vi.fn()
    render(
      // biome-ignore lint/a11y/useKeyWithClickEvents: test scaffold
      <div onClick={parentClick}>
        <SaveButton product={PRODUCT} surface="card" />
      </div>,
    )
    const user = userEvent.setup()
    await user.click(screen.getByRole("button"))
    expect(parentClick).not.toHaveBeenCalled()
    expect(localStorage.getItem(KEY)).not.toBeNull()
  })

  it("flips aria-pressed when toggled", async () => {
    render(<SaveButton product={PRODUCT} surface="card" />)
    const user = userEvent.setup()
    const btn = screen.getByRole("button")
    expect(btn.getAttribute("aria-pressed")).toBe("false")
    await user.click(btn)
    expect(btn.getAttribute("aria-pressed")).toBe("true")
  })

  it("uses localized aria-label that includes the product name", () => {
    render(<SaveButton product={PRODUCT} surface="card" />)
    const btn = screen.getByRole("button")
    expect(btn.getAttribute("aria-label")).toContain("Halong Lux")
  })

  it("renders different markup for surface=card vs surface=detail", () => {
    const cardR = render(<SaveButton product={PRODUCT} surface="card" />)
    expect(cardR.container.querySelector("button")?.className).toMatch(/absolute/)
    cardR.unmount()

    const detailR = render(<SaveButton product={PRODUCT} surface="detail" />)
    expect(detailR.container.querySelector("button")?.className).not.toMatch(/absolute/)
    // detail variant shows a text label
    expect(detailR.container.textContent).toMatch(/Save|Saved/)
  })

  it("fires trackShortlistSave with action='add' on first click", async () => {
    render(<SaveButton product={PRODUCT} surface="card" />)
    const user = userEvent.setup()
    await user.click(screen.getByRole("button"))

    expect(trackShortlistSave).toHaveBeenCalledTimes(1)
    expect(trackShortlistSave).toHaveBeenCalledWith({
      locale: "en",
      pagePath: "/cruises",
      action: "add",
      productType: "cruise",
      productSlug: "halong-lux",
    })
  })

  it("fires trackShortlistSave with action='remove' when toggling a saved item", async () => {
    render(<SaveButton product={PRODUCT} surface="card" />)
    const user = userEvent.setup()
    const btn = screen.getByRole("button")
    await user.click(btn) // add
    await user.click(btn) // remove

    expect(trackShortlistSave).toHaveBeenCalledTimes(2)
    expect(trackShortlistSave.mock.calls[1][0].action).toBe("remove")
  })
})
