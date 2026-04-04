import { describe, expect, it } from "vitest"
import { stripMarkdown } from "./cleanup-markdown-artifacts"

describe("stripMarkdown", () => {
  it("removes bold markers", () => {
    expect(stripMarkdown("**Hello** world")).toBe("Hello world")
  })

  it("removes markdown links, keeping anchor text", () => {
    expect(stripMarkdown("[anchor text](https://example.com)")).toBe("anchor text")
  })

  it("removes header markers", () => {
    expect(stripMarkdown("## Overview\n\nSome text")).toBe("Overview\n\nSome text")
  })

  it("removes list prefixes", () => {
    expect(stripMarkdown("- Item one\n- Item two")).toBe("Item one\nItem two")
  })

  it("removes code fences", () => {
    expect(stripMarkdown("text\n```code```\nmore")).toBe("text\nmore")
  })

  it("handles mixed artifacts", () => {
    expect(stripMarkdown("**Bold** [link](url) and - list")).toBe("Bold link and - list")
  })

  it("leaves already-clean text unchanged", () => {
    expect(stripMarkdown("Plain text here")).toBe("Plain text here")
  })

  it("handles empty string", () => {
    expect(stripMarkdown("")).toBe("")
  })

  it("is idempotent — running twice produces same result as once", () => {
    const input = "**Bold** [link](https://example.com) ## Header\n- item"
    const once = stripMarkdown(input)
    const twice = stripMarkdown(once)
    expect(twice).toBe(once)
  })

  it("removes h1 headers", () => {
    expect(stripMarkdown("# Title\n\nContent")).toBe("Title\n\nContent")
  })

  it("preserves mid-sentence dashes in prose", () => {
    expect(stripMarkdown("5-star service - all meals included")).toBe("5-star service - all meals included")
  })

  it("preserves underscores inside words", () => {
    expect(stripMarkdown("check_in and check_out times")).toBe("check_in and check_out times")
  })

  it("preserves bare brackets (not markdown links)", () => {
    expect(stripMarkdown("Price [USD] per person")).toBe("Price [USD] per person")
  })

  it("preserves hash not at line start", () => {
    expect(stripMarkdown("Ha Long Bay - Vietnam's #1 destination")).toBe(
      "Ha Long Bay - Vietnam's #1 destination",
    )
  })

  it("removes blockquotes", () => {
    expect(stripMarkdown("> Some quoted text")).toBe("Some quoted text")
  })

  it("collapses multiple blank lines", () => {
    expect(stripMarkdown("Line one\n\n\n\nLine two")).toBe("Line one\n\nLine two")
  })

  it("removes inline code", () => {
    expect(stripMarkdown("`code`")).toBe("code")
  })

  it("removes list prefixes with asterisk", () => {
    expect(stripMarkdown("* Item one\n* Item two")).toBe("Item one\nItem two")
  })
})
