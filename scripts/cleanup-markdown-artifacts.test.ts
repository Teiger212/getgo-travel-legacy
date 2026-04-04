/**
 * Unit tests for stripMarkdown function
 * Tests run with: pnpm exec vitest run scripts/cleanup-markdown-artifacts.test.ts
 */
import { describe, expect, it } from "vitest"
import { stripMarkdown } from "./cleanup-markdown-artifacts"

describe("stripMarkdown", () => {
  it("removes bold markers", () => {
    expect(stripMarkdown("**Hello** world")).toBe("Hello world")
  })

  it("removes bold markers in the middle of text", () => {
    expect(stripMarkdown("The **luxurious** cabin")).toBe("The luxurious cabin")
  })

  it("removes markdown links keeping anchor text", () => {
    expect(stripMarkdown("[anchor text](https://example.com)")).toBe("anchor text")
  })

  it("removes markdown links with http URLs", () => {
    expect(stripMarkdown("Visit [our website](https://indochinatoday.com) today")).toBe(
      "Visit our website today",
    )
  })

  it("removes header markers", () => {
    expect(stripMarkdown("## Overview")).toBe("Overview")
  })

  it("removes header markers of all levels", () => {
    expect(stripMarkdown("# H1\n## H2\n### H3")).toBe("H1\nH2\nH3")
  })

  it("removes list prefixes with dash", () => {
    expect(stripMarkdown("- Item one\n- Item two")).toBe("Item one\nItem two")
  })

  it("removes list prefixes with asterisk", () => {
    expect(stripMarkdown("* Item one\n* Item two")).toBe("Item one\nItem two")
  })

  it("removes italic with asterisks", () => {
    expect(stripMarkdown("*italic text*")).toBe("italic text")
  })

  it("removes italic with underscores", () => {
    expect(stripMarkdown("_italic text_")).toBe("italic text")
  })

  it("removes fenced code blocks", () => {
    expect(stripMarkdown("text\n```\nsome code\n```\nmore")).toBe("text\nmore")
  })

  it("removes inline code", () => {
    expect(stripMarkdown("Use `code` here")).toBe("Use code here")
  })

  it("removes blockquotes", () => {
    expect(stripMarkdown("> quoted text")).toBe("quoted text")
  })

  it("handles mixed markdown artifacts", () => {
    expect(stripMarkdown("**Bold** [link](https://example.com) and - list")).toBe(
      "Bold link and - list",
    )
  })

  it("leaves already-clean text unchanged", () => {
    expect(stripMarkdown("Plain text here")).toBe("Plain text here")
  })

  it("leaves text with numbers and special chars unchanged", () => {
    expect(stripMarkdown("Price: $299 per person (2 nights)")).toBe(
      "Price: $299 per person (2 nights)",
    )
  })

  it("handles empty string", () => {
    expect(stripMarkdown("")).toBe("")
  })

  it("is idempotent — running twice produces same result as once", () => {
    const input = "**Bold** [link](https://example.com)\n## Header\n- item"
    const once = stripMarkdown(input)
    const twice = stripMarkdown(once)
    expect(twice).toBe(once)
  })

  it("collapses excessive blank lines", () => {
    const input = "line one\n\n\n\nline two"
    expect(stripMarkdown(input)).toBe("line one\n\nline two")
  })

  it("handles a realistic cruise description with markdown", () => {
    const input =
      "## About This Cruise\n\n**Halong Princess** offers an unforgettable [3-day 2-night](https://example.com/pricing) journey.\n\n- Kayaking\n- Swimming\n- Cooking class"
    const result = stripMarkdown(input)
    expect(result).not.toContain("##")
    expect(result).not.toContain("**")
    expect(result).not.toContain("[")
    expect(result).not.toContain("- ")
    expect(result).toContain("About This Cruise")
    expect(result).toContain("Halong Princess")
    expect(result).toContain("Kayaking")
  })

  // New patterns: tables, images, <br>, empty links

  it("removes markdown table rows", () => {
    expect(stripMarkdown("| Day | Dest |\n| --- | --- |\n| Day 1 | Hanoi |")).toBe("")
  })

  it("removes table leaving surrounding text intact", () => {
    expect(stripMarkdown("Overview\n| Day | Dest |\n| --- | --- |\nEnd")).toBe("Overview\n\nEnd")
  })

  it("removes image markdown entirely", () => {
    expect(stripMarkdown("![Image: placeholder](https://example.com/img.gif)")).toBe("")
  })

  it("removes image markdown leaving surrounding text", () => {
    expect(stripMarkdown("Visit Ha Long Bay![Image](url) for kayaking")).toBe(
      "Visit Ha Long Bay for kayaking",
    )
  })

  it("replaces <br> with space", () => {
    expect(stripMarkdown("From<br>US$180/pax")).toBe("From US$180/pax")
  })

  it("replaces self-closing <br/> with space", () => {
    expect(stripMarkdown("Double<br/>Single")).toBe("Double Single")
  })

  it("removes empty-URL links keeping anchor text", () => {
    expect(stripMarkdown("[Include]()")).toBe("Include")
  })

  it("removes empty anchor links entirely", () => {
    expect(stripMarkdown("[](https://example.com)")).toBe("")
  })

  it("removes image markdown before processing links", () => {
    expect(stripMarkdown("![alt](img.gif) [link text](url)")).toBe("link text")
  })
})
