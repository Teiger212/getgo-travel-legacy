/**
 * Unit tests for stripMarkdown function
 * Tests run with: pnpm exec vitest run scripts/cleanup-markdown-artifacts.test.ts
 */
import { describe, expect, it } from "vitest"
import { stripMarkdown } from "./lib/strip-markdown"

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

  it("preserves single-asterisk patterns in prose (e.g. '3* hotel')", () => {
    // Phase 29: italic stripping removed because it corrupts legitimate prose.
    expect(stripMarkdown("3* hotel with great views")).toBe("3* hotel with great views")
  })

  it("preserves underscored identifiers in prose (e.g. 'check_in')", () => {
    expect(stripMarkdown("Tour begins with check_in at the hotel")).toBe(
      "Tour begins with check_in at the hotel",
    )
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

  // Phase 29: literal escape sequences from JSON-stringified pasted content

  it("converts \\\\n escape sequences to real newlines", () => {
    expect(stripMarkdown("Day 1: Hanoi\\nDay 2: Sapa")).toBe("Day 1: Hanoi\nDay 2: Sapa")
  })

  it("converts \\\\t to tab", () => {
    expect(stripMarkdown("Time:\\t10am")).toBe("Time:\t10am")
  })

  it("strips \\\\r carriage returns entirely", () => {
    expect(stripMarkdown("line one\\rline two")).toBe("line oneline two")
  })

  it("unescapes forward slashes (\\\\/ → /)", () => {
    expect(stripMarkdown("departures Tue\\/Thu\\/Sat")).toBe("departures Tue/Thu/Sat")
  })

  it("unescapes asterisks (\\\\* → *)", () => {
    expect(stripMarkdown("rated 5\\* by guests")).toBe("rated 5* by guests")
  })

  it("unescapes quotes (\\\\\" → \" and \\\\' → ')", () => {
    expect(stripMarkdown("the \\\"luxury\\\" cabin and the captain\\'s table")).toBe(
      'the "luxury" cabin and the captain\'s table',
    )
  })

  // Phase 29: many-slash collapse

  it("collapses 3+ consecutive slashes to one", () => {
    expect(stripMarkdown("see ////docs/itinerary")).toBe("see /docs/itinerary")
  })

  it("preserves https:// URLs (only 2 slashes — not many)", () => {
    expect(stripMarkdown("Visit https://www.lanternroute.com/cruises today")).toBe(
      "Visit https://www.lanternroute.com/cruises today",
    )
  })

  it("preserves single slashes in dates and paths", () => {
    expect(stripMarkdown("Tour runs 12/25 to 1/5 in /halong-bay region")).toBe(
      "Tour runs 12/25 to 1/5 in /halong-bay region",
    )
  })

  // Phase 29: HTML entities

  it("decodes &amp; to ampersand", () => {
    expect(stripMarkdown("food &amp; drink included")).toBe("food & drink included")
  })

  it("decodes &quot; and &apos; to quotes", () => {
    expect(stripMarkdown("the &quot;deluxe&quot; suite, captain&apos;s favorite")).toBe(
      "the \"deluxe\" suite, captain's favorite",
    )
  })

  it("decodes &#39; numeric entity to apostrophe", () => {
    expect(stripMarkdown("guest&#39;s choice")).toBe("guest's choice")
  })

  it("decodes &nbsp; to space", () => {
    expect(stripMarkdown("includes&nbsp;all meals")).toBe("includes all meals")
  })

  it("decodes &lt; and &gt; to angle brackets", () => {
    expect(stripMarkdown("groups &lt;10 guests &gt;5 years")).toBe("groups <10 guests >5 years")
  })

  it("idempotent on already-clean prose with single-asterisk and underscores", () => {
    const input = "3* hotel with check_in at 2pm. Visit https://example.com for 5/10 dates."
    expect(stripMarkdown(input)).toBe(input)
  })
})
