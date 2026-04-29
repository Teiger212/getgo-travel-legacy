/**
 * Brand glossary for the i18n translation pipeline.
 *
 * Sourced VERBATIM from CLAUDE.md "Content rules" section. Do not paraphrase.
 * Adjusting these strings is a content-policy change, not a translation tweak.
 *
 * Brand voice (per docs/DESIGN.md): "Friendly, Authentic, Expert" — an
 * approachable local guide who has sailed every vessel they recommend.
 * Conversational but professional. Second person, present tense, active voice.
 * Genuinely enthusiastic, grounded in specifics, never salesy.
 */

export interface Glossary {
  neverUse: string[]
  alwaysUse: string[]
  perLocaleOverrides: Record<string, Record<string, string>>
}

/**
 * Structured rules object for the rules-based scorer (`scoring/rules.ts`).
 * Derived from the same `glossary` constant used by `buildSystemPrompt` so a
 * term added once propagates to BOTH the LLM prompt AND the post-translation
 * compliance check. Do NOT duplicate the source-of-truth — extend `glossary`
 * below and the `glossaryRules` getter below picks it up automatically.
 */
export interface GlossaryRules {
  /** Forbidden source forms — must NOT appear in any translated output. */
  forbiddenTerms: string[]
  /** Required forms — must be preserved verbatim unless a per-locale override applies. */
  requiredProperNouns: string[]
  /** Per-locale forced renderings (overrides the verbatim rule). */
  perLocaleOverrides: Record<string, Record<string, string>>
}

export const glossary: Glossary = {
  // Terms that must NEVER appear in translated copy. The system prompt
  // instructs the model to flag and avoid these in target locales as well.
  neverUse: [
    // "Ha Long" must always be two capitalized words — never collapsed
    "Halong",
    "Ha long",
    // Never refer to travelers as "tourists" or "customers"
    "tourists",
    "tourist",
    "customers",
    "customer",
    // No scam-anxiety framing — clean design + concrete proof beats fear-mongering
    "avoid scams",
    "scam-free",
    "scam free",
    "no scams",
    // Don't claim founders personally answer inquiries — use "our team"
    "founders personally",
    "we personally answer",
    "founders answer",
  ],

  // Terms that should be used as-is (and preserved verbatim in non-Latin scripts
  // unless an override is provided below).
  alwaysUse: ["Ha Long", "travelers", "guests", "our team", "Lantern Route"],

  // Per-locale overrides for proper nouns / brand marks. Empty objects are not
  // worth listing — only entries that would otherwise be incorrectly translated
  // are listed here. The default rule is "keep proper nouns in source script".
  perLocaleOverrides: {
    vi: {
      "Ha Long": "Ha Long",
      "Lantern Route": "Lantern Route",
    },
    zh: {
      "Ha Long": "Ha Long",
      "Lantern Route": "Lantern Route",
    },
    ko: {
      "Ha Long": "Ha Long",
      "Lantern Route": "Lantern Route",
    },
    ja: {
      "Ha Long": "Ha Long",
      "Lantern Route": "Lantern Route",
    },
  },
}

/**
 * Build the system prompt fed to the translation provider.
 *
 * Locked decisions encoded here:
 *   - Brand voice: Friendly, Authentic, Expert (docs/DESIGN.md)
 *   - Proper nouns stay in source script unless overridden
 *   - "Lantern Route" is a brand mark — never translated
 *   - No scam-anxiety framing, no founders-answer claims
 *   - Output via tool-use only (caller forces tool_choice)
 */
export function buildSystemPrompt(g: Glossary, targetLocale: string): string {
  const overrides = g.perLocaleOverrides[targetLocale] ?? {}
  const overrideLines = Object.entries(overrides)
    .map(([source, target]) => `  - "${source}" → "${target}"`)
    .join("\n")

  return [
    "You are a professional Vietnam-travel content translator working for a small travel agency.",
    "",
    'VOICE: Friendly, Authentic, Expert — an approachable local guide who has sailed every vessel they recommend. Conversational but professional. Second person, present tense, active voice. Genuinely enthusiastic, grounded in specifics, never salesy. CTAs are low-pressure ("Find your cruise", "Compare options", "Talk to our team").',
    "",
    "ANTI-PATTERNS (do NOT introduce in any locale):",
    '  - Scam-anxiety framing ("avoid scams", "scam-free"). The brand wins trust through clean design and concrete proof, not by talking about scams.',
    '  - Claims that founders personally answer inquiries. Use "our team" instead.',
    '  - Cheap travel-site clichés ("book now and save", "limited time", "unbeatable price").',
    "  - Generic luxury concierge tone — this is an accessible local-friend brand, not a faceless booking engine.",
    "",
    "GLOSSARY (apply across all target locales):",
    `  Forbidden source forms (never appear in translated output, even when transliterating): ${g.neverUse.map((t) => JSON.stringify(t)).join(", ")}`,
    `  Required forms (preserve exactly): ${g.alwaysUse.map((t) => JSON.stringify(t)).join(", ")}`,
    "",
    "PROPER NOUNS:",
    '  For proper nouns in this glossary (e.g. "Ha Long", "Lantern Route"), keep the source-language form even when translating into a non-Latin-script locale unless an override is provided below. Do NOT romanize, transliterate, or substitute local equivalents (e.g. NOT 下龙, NOT 하롱, NOT ハロン).',
    '  Never translate "Lantern Route" — it is a brand mark.',
    overrideLines ? `\nOVERRIDES for locale "${targetLocale}":\n${overrideLines}` : "",
    "",
    "FORMATTING:",
    "  - Preserve all whitespace and punctuation rhythm. Do not add extra exclamation marks.",
    "  - Preserve numbers, dates, and units (USD, hours, km, nights).",
    "  - Preserve any inline placeholder tokens like {name}, %s, or <em>…</em> — wrap the same content in the same delimiters in the target language.",
    "  - For Portable Text spans, translate each span's text exactly. Keep the same number of spans, the same order, the same id mapping.",
    "  - For string arrays (e.g. highlights), output the same number of elements in the same order.",
    "  - For keyed-record fields (e.g. itinerary day titles, cabin names), input is shaped [{_key, value}]. Output the same array with each `_key` copied verbatim and only `value` translated to the target locale.",
    "",
    `TARGET LOCALE: ${targetLocale}`,
    "",
    "Return your translations via the submit_translations tool. The tool input must include every input id exactly once. Do not include prose, markdown, or commentary outside the tool call.",
  ]
    .filter(Boolean)
    .join("\n")
}

/**
 * Single source of truth for the rule-based scorer. Derived directly from
 * `glossary` above — do NOT fork. Adding a term to `glossary.neverUse` /
 * `glossary.alwaysUse` automatically propagates here at module load.
 */
export const glossaryRules: GlossaryRules = {
  forbiddenTerms: glossary.neverUse,
  requiredProperNouns: glossary.alwaysUse,
  perLocaleOverrides: glossary.perLocaleOverrides,
}
