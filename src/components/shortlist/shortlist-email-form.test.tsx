// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mockAction = vi.fn()

vi.mock("@/app/actions/shortlist", () => ({
  sendShortlistEmailAction: (input: unknown) => mockAction(input),
}))

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: (_ns?: string) => (key: string, vars?: Record<string, unknown>) => {
    const map: Record<string, string> = {
      heading: "Email me my shortlist",
      emailLabel: "Email address",
      emailPlaceholder: "you@example.com",
      consent: "I agree to receive occasional travel inspiration emails.",
      privacyLink: "Privacy policy",
      submit: "Send shortlist",
      sending: "Sending…",
      success: "Check your inbox — we just sent your shortlist.",
      errorInvalidEmail: "That email address looks invalid. Try again?",
      errorGeneric: `Something went wrong. Email {email} and we'll help.`,
    }
    const raw = map[key] ?? key
    if (vars && typeof raw === "string") {
      return raw.replace(/\{(\w+)\}/g, (_m, k) => String(vars[k] ?? ""))
    }
    return raw
  },
}))

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  usePathname: () => "/cruises",
}))

const trackShortlistCapture = vi.fn()
vi.mock("@/lib/analytics/events", () => ({
  trackShortlistCapture: (...args: unknown[]) => trackShortlistCapture(...args),
}))

vi.mock("@/hooks/use-shortlist", () => ({
  useShortlist: () => ({
    items: [
      {
        id: "c-1",
        slug: "halong-lux",
        productType: "cruise" as const,
        savedAt: 1,
      },
    ],
    count: 1,
    hydrated: true,
  }),
}))

import { ShortlistEmailForm } from "./shortlist-email-form"

beforeEach(() => {
  mockAction.mockReset()
  trackShortlistCapture.mockReset()
})

afterEach(() => {
  vi.clearAllMocks()
})

describe("ShortlistEmailForm", () => {
  it("renders email input, consent checkbox, and submit button", () => {
    render(<ShortlistEmailForm />)
    expect(screen.getByLabelText(/Email address/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/I agree/i)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Send shortlist/i })).toBeInTheDocument()
  })

  it("disables submit until consent is checked", async () => {
    render(<ShortlistEmailForm />)
    const submit = screen.getByRole("button", { name: /Send shortlist/i })
    expect(submit).toBeDisabled()

    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/Email address/i), "traveler@example.com")
    expect(submit).toBeDisabled()

    await user.click(screen.getByLabelText(/I agree/i))
    await waitFor(() => expect(submit).toBeEnabled())
  })

  it("keeps submit disabled when email is invalid even with consent", async () => {
    render(<ShortlistEmailForm />)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/Email address/i), "not-an-email")
    await user.click(screen.getByLabelText(/I agree/i))
    expect(screen.getByRole("button", { name: /Send shortlist/i })).toBeDisabled()
  })

  it("shows success message and calls onSuccess on successful submit", async () => {
    mockAction.mockResolvedValue({ success: true, delivered: true, jobId: "job-1" })
    const onSuccess = vi.fn()
    render(<ShortlistEmailForm onSuccess={onSuccess} />)

    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/Email address/i), "traveler@example.com")
    await user.click(screen.getByLabelText(/I agree/i))
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Send shortlist/i })).toBeEnabled(),
    )

    await act(async () => {
      await user.click(screen.getByRole("button", { name: /Send shortlist/i }))
    })

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/Check your inbox/i)
    })
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(mockAction).toHaveBeenCalledTimes(1)
  })

  it("renders invalid_email error when the action returns that code", async () => {
    mockAction.mockResolvedValue({
      success: false,
      error: "invalid",
      code: "invalid_email",
    })
    render(<ShortlistEmailForm />)

    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/Email address/i), "traveler@example.com")
    await user.click(screen.getByLabelText(/I agree/i))
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Send shortlist/i })).toBeEnabled(),
    )
    await act(async () => {
      await user.click(screen.getByRole("button", { name: /Send shortlist/i }))
    })

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/That email address looks invalid/i)
    })
  })

  it("renders generic error with fallback reply-to when action fails transiently", async () => {
    mockAction.mockResolvedValue({ success: false, error: "oops", code: "transient" })
    render(<ShortlistEmailForm replyToEmail="hello@getgo.travel" />)

    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/Email address/i), "traveler@example.com")
    await user.click(screen.getByLabelText(/I agree/i))
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Send shortlist/i })).toBeEnabled(),
    )
    await act(async () => {
      await user.click(screen.getByRole("button", { name: /Send shortlist/i }))
    })

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/hello@getgo\.travel/)
    })
  })

  it("sends submittedAt as a numeric timestamp to the action", async () => {
    mockAction.mockResolvedValue({ success: true, delivered: true })
    render(<ShortlistEmailForm />)

    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/Email address/i), "traveler@example.com")
    await user.click(screen.getByLabelText(/I agree/i))
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Send shortlist/i })).toBeEnabled(),
    )
    await act(async () => {
      await user.click(screen.getByRole("button", { name: /Send shortlist/i }))
    })

    await waitFor(() => expect(mockAction).toHaveBeenCalledTimes(1))
    const arg = mockAction.mock.calls[0]?.[0] as { submittedAt: number }
    expect(typeof arg.submittedAt).toBe("number")
    expect(arg.submittedAt).toBeGreaterThan(0)
  })

  it("visually hides the honeypot field with aria-hidden and tabIndex -1", () => {
    render(<ShortlistEmailForm />)
    const honeypot = screen.getByLabelText("Website") as HTMLInputElement
    expect(honeypot).toHaveAttribute("tabindex", "-1")
    expect(honeypot).toHaveAttribute("autocomplete", "off")
    // honeypot lives inside an aria-hidden wrapper positioned offscreen
    const wrapper = honeypot.closest('[aria-hidden="true"]')
    expect(wrapper).not.toBeNull()
    expect(wrapper?.className).toMatch(/-left-\[9999px\]/)
  })

  it("fires trackShortlistCapture on successful submit with product_count + product_types", async () => {
    mockAction.mockResolvedValue({ success: true, delivered: true, jobId: "job-1" })
    render(<ShortlistEmailForm />)

    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/Email address/i), "traveler@example.com")
    await user.click(screen.getByLabelText(/I agree/i))
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Send shortlist/i })).toBeEnabled(),
    )
    await act(async () => {
      await user.click(screen.getByRole("button", { name: /Send shortlist/i }))
    })

    await waitFor(() => expect(trackShortlistCapture).toHaveBeenCalledTimes(1))
    expect(trackShortlistCapture).toHaveBeenCalledWith({
      locale: "en",
      pagePath: "/cruises",
      productCount: 1,
      productTypes: "cruise",
    })
  })

  it("does not fire trackShortlistCapture on failed submit", async () => {
    mockAction.mockResolvedValue({
      success: false,
      error: "invalid",
      code: "invalid_email",
    })
    render(<ShortlistEmailForm />)

    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/Email address/i), "traveler@example.com")
    await user.click(screen.getByLabelText(/I agree/i))
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Send shortlist/i })).toBeEnabled(),
    )
    await act(async () => {
      await user.click(screen.getByRole("button", { name: /Send shortlist/i }))
    })

    await waitFor(() => expect(mockAction).toHaveBeenCalledTimes(1))
    expect(trackShortlistCapture).not.toHaveBeenCalled()
  })
})
