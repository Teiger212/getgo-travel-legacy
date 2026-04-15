/**
 * Pure markdown-stripping utility — no side effects, safe to import in tests.
 *
 * Phase 29: italic-stripping (`*text*`, `_text_`) intentionally REMOVED.
 *   - It corrupts legitimate prose: "3* hotel" → "3 hotel", `check_in` → `checkin`.
 *   - Phase 24 fix branch 1a18846 identified this; never landed on main.
 *   - Bold (`**text**`) is still stripped — that pattern is unambiguous.
 *
 * Phase 29: new patterns added for residual import artifacts:
 *   - Literal escape sequences (`\\n`, `\\t`, `\\/`, `\\*`, `\\\\`)
 *   - Multi-slash collapse (`//+` → `/`) — URL-aware (preserves https://)
 *   - HTML entities (`&amp;`, `&quot;`, `&#39;`, `&nbsp;`)
 *   - Escaped quotes (`\"`, `\'`)
 */

const HTML_ENTITY_MAP: Record<string, string> = {
  "&amp;": "&",
  "&quot;": '"',
  "&apos;": "'",
  "&#39;": "'",
  "&nbsp;": " ",
  "&lt;": "<",
  "&gt;": ">",
}

export function stripMarkdown(text: string): string {
  if (!text) return text
  // Images first (must precede link regex): ![alt](url) → remove entirely
  let cleaned = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, "")
  // Links: [anchor text](url) → anchor text
  cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
  // Empty-URL links: [text]() → text
  cleaned = cleaned.replace(/\[([^\]]*)\]\(\s*\)/g, "$1")
  // Empty-anchor links: [](url) → remove
  cleaned = cleaned.replace(/\[\]\([^)]*\)/g, "")
  // Bold: **text** → text
  cleaned = cleaned.replace(/\*\*([^*]+)\*\*/g, "$1")
  // Headers: ## text → text
  cleaned = cleaned.replace(/^#{1,6}\s+/gm, "")
  // Table rows: lines that start and end with | → remove entire line
  cleaned = cleaned.replace(/^\|.*\|.*$/gm, "")
  // List prefixes: - item or * item → item
  cleaned = cleaned.replace(/^\s*[-*]\s+/gm, "")
  // HTML <br> tags → space (preserve word separation)
  cleaned = cleaned.replace(/<br\s*\/?>/gi, " ")
  // Fenced code blocks (consume surrounding newlines to avoid leaving blank lines)
  cleaned = cleaned.replace(/\n?```[\s\S]*?```\n?/g, "\n")
  // Inline code: `code` → code
  cleaned = cleaned.replace(/`([^`]+)`/g, "$1")
  // Blockquotes: > text → text
  cleaned = cleaned.replace(/^\s*>\s+/gm, "")

  // --- Phase 29 additions ---

  // HTML entities → decoded character
  cleaned = cleaned.replace(/&(amp|quot|apos|#39|nbsp|lt|gt);/g, (m) => HTML_ENTITY_MAP[m] ?? m)
  // Escaped backslash sequences from JSON-stringified-then-pasted content:
  //   \\n / \\t / \\r → real whitespace
  //   \\/  → /
  //   \\*  → *
  //   \\"  → "
  //   \\'  → '
  // Note: deliberately NOT collapsing `\\\\` (literal double-backslash) — it'd
  // race with these single-escape rules and risk corrupting content. Cruise/
  // tour text never legitimately contains Windows-style paths anyway.
  cleaned = cleaned.replace(/\\n/g, "\n")
  cleaned = cleaned.replace(/\\t/g, "\t")
  cleaned = cleaned.replace(/\\r/g, "")
  cleaned = cleaned.replace(/\\\//g, "/")
  cleaned = cleaned.replace(/\\\*/g, "*")
  cleaned = cleaned.replace(/\\"/g, '"')
  cleaned = cleaned.replace(/\\'/g, "'")
  // Many-slash collapse: 3+ consecutive slashes → single slash.
  // Preserves `https://` (exactly two) and `file:///` only collapses to `file:/`
  // which is acceptable for our content (no file:// URLs in tour/cruise text).
  cleaned = cleaned.replace(/\/{3,}/g, "/")

  // Collapse 3+ blank lines to 2
  cleaned = cleaned.replace(/\n{3,}/g, "\n\n")
  return cleaned.trim()
}
