/**
 * Word-level inline diff renderer using ANSI escape codes.
 *
 * Used by i18n-import.ts to show before/after for each translated field in
 * dry-run mode. Long Portable Text bodies stay readable because we diff at the
 * word level rather than dumping the whole JSON blob.
 */
import { diffWordsWithSpace } from "diff"

const RED = "\x1b[31m"
const GREEN = "\x1b[32m"
const DIM = "\x1b[2m"
const RESET = "\x1b[0m"

export function renderInline(before: string, after: string): string {
  const parts = diffWordsWithSpace(before, after)
  return parts
    .map((p) => {
      if (p.added) return `${GREEN}${p.value}${RESET}`
      if (p.removed) return `${RED}${p.value}${RESET}`
      return `${DIM}${p.value}${RESET}`
    })
    .join("")
}
