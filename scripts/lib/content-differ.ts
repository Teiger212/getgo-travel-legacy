/**
 * Content comparison utilities — pure functions for diffing
 * extracted source content against current CMS data.
 */

// --- Normalization ---

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/['']/g, "'")
    .replace(/[""]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\w\s'-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

// --- Fuzzy matching ---

function similarity(a: string, b: string): number {
  const na = normalize(a)
  const nb = normalize(b)
  if (na === nb) return 1.0

  // Word overlap (Jaccard-like)
  const wordsA = new Set(na.split(" ").filter((w) => w.length >= 3))
  const wordsB = new Set(nb.split(" ").filter((w) => w.length >= 3))
  if (wordsA.size === 0 || wordsB.size === 0) return 0

  let overlap = 0
  for (const w of wordsA) {
    if (wordsB.has(w)) overlap++
  }

  const union = new Set([...wordsA, ...wordsB]).size
  return overlap / union
}

const MATCH_THRESHOLD = 0.4

// --- Array diff ---

export interface ArrayDiff {
  /** Items extracted from source but missing from CMS — potential enrichment */
  missingFromCms: string[]
  /** Items in CMS but not found on source — needs review (could be manual adds or junk) */
  cmsOnlyNeedsReview: string[]
  /** Items that matched between source and CMS */
  matched: Array<{ source: string; cms: string; similarity: number }>
  overallSimilarity: number
}

export function diffStringArrays(
  source: string[] | null,
  cms: string[] | null,
): ArrayDiff | null {
  // null source = field not found on source page — skip comparison
  if (source === null) return null

  const cmsItems = cms ?? []

  if (source.length === 0 && cmsItems.length === 0) {
    return { missingFromCms: [], cmsOnlyNeedsReview: [], matched: [], overallSimilarity: 1.0 }
  }

  const matchedSourceIndices = new Set<number>()
  const matchedCmsIndices = new Set<number>()
  const matched: ArrayDiff["matched"] = []

  // Find best matches greedily (source → cms)
  for (let si = 0; si < source.length; si++) {
    let bestScore = 0
    let bestCi = -1
    for (let ci = 0; ci < cmsItems.length; ci++) {
      if (matchedCmsIndices.has(ci)) continue
      const score = similarity(source[si], cmsItems[ci])
      if (score > bestScore) {
        bestScore = score
        bestCi = ci
      }
    }
    if (bestScore >= MATCH_THRESHOLD && bestCi >= 0) {
      matchedSourceIndices.add(si)
      matchedCmsIndices.add(bestCi)
      matched.push({ source: source[si], cms: cmsItems[bestCi], similarity: bestScore })
    }
  }

  const missingFromCms = source.filter((_, i) => !matchedSourceIndices.has(i))
  const cmsOnlyNeedsReview = cmsItems.filter((_, i) => !matchedCmsIndices.has(i))

  const total = Math.max(source.length, cmsItems.length)
  const overallSimilarity = total > 0 ? matched.length / total : 1.0

  return { missingFromCms, cmsOnlyNeedsReview, matched, overallSimilarity }
}

// --- Scalar diff ---

export interface ScalarDiff {
  source: string | number | null
  cms: string | number | null
  match: boolean
}

export function diffScalar(
  source: string | number | null,
  cms: string | number | null,
): ScalarDiff | null {
  if (source === null) return null // Field not on source page

  if (typeof source === "string" && typeof cms === "string") {
    return { source, cms, match: similarity(source, cms) >= MATCH_THRESHOLD }
  }

  return { source, cms, match: source === cms }
}
