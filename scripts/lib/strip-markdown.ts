/**
 * Pure markdown-stripping utility — no side effects, safe to import in tests.
 */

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
  // Italic: *text* → text (exclude newlines to avoid matching across list items)
  cleaned = cleaned.replace(/\*([^*\n]+)\*/g, "$1")
  // Italic: _text_ → text
  cleaned = cleaned.replace(/_([^_]+)_/g, "$1")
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
  // Collapse 3+ blank lines to 2
  cleaned = cleaned.replace(/\n{3,}/g, "\n\n")
  return cleaned.trim()
}
