# Phase 19: Translation Quality - Research

**Researched:** 2026-04-03
**Domain:** i18n UI filtering + Vietnamese translation rewrite via Gemini API
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** UI-only filter — remove ko/zh/ja from the `languages` array in `language-switcher.tsx`. Do NOT modify `config.ts`, `routing.ts`, sitemap, hreflang, or `generateStaticParams`. Pages at /ko/, /zh/, /ja/ continue to render (no 404s). Accept-Language auto-redirect to these locales remains active.
- **D-02:** No `VISIBLE_LOCALES` constant or env var abstraction. The switcher array is the only change point.
- **D-03:** Re-enabling ko/zh/ja = add entries back to the `languages` array in `language-switcher.tsx`. One file, zero abstractions.
- **D-04:** Full rewrite of all 439 lines in `messages/vi.json`. No partial/priority approach.
- **D-05:** Use Gemini API batch approach — script that sends vi.json (or namespace chunks) through Gemini with brand voice instructions. Iterate programmatically until quality is satisfactory.
- **D-06:** Standard Northern Vietnamese register. "Bạn" second-person address throughout. Active voice, present tense.
- **D-07:** Soft sentence-final particles ("nhé", "nha") used sparingly on CTAs for warmth. No regional Southern markers.
- **D-08:** Avoid "Quý khách" and passive constructions. Replace with direct "bạn" address.
- **D-09:** Brand voice alignment: conversational but professional, genuinely enthusiastic, grounded in specifics, never salesy.
- **D-10:** Content terminology: "Ha Long" (two words), "du khách/khách" — never "khách du lịch".

### Claude's Discretion
- Script structure (namespace chunking vs whole file, prompt engineering for brand voice)
- Review/diff workflow for comparing before/after translations

### Deferred Ideas (OUT OF SCOPE)
- None
</user_constraints>

---

## Summary

Phase 19 is a two-task phase with no architectural complexity. Task 1 is a single-file edit to `language-switcher.tsx` — remove three entries from a `const` array. Task 2 is a scripted translation rewrite using the Gemini API already integrated in the project.

The current `vi.json` has 389 translatable string keys across 21 namespaces (439 lines total). Approximately 12 strings are demonstrably untranslated (left in English or written without diacritics in raw ASCII), and several sections read as stiff machine translation. The Gemini API key (`GOOGLE_API_KEY`) is already configured in `.env.local` and the `@google/genai` SDK is already used across 6 existing scripts. The established script pattern — `tsx`, `dotenv`, output to `scripts/output/` — is well-defined and should be followed directly.

The whole-file approach fits well within Gemini 2.5 Flash context limits (~12k tokens for both en.json + vi.json together). Sending namespaces in a single request is preferred over chunking to preserve cross-namespace consistency in brand voice.

**Primary recommendation:** Single Gemini API call with both `en.json` (source of truth) and `vi.json` (current draft for context), instructing the model to return a complete rewritten `vi.json` with the specified brand voice rules. Save raw output to `scripts/output/vi-rewrite.json`, then diff against current and copy to `messages/vi.json` after human review.

## Standard Stack

### Core (already in project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@google/genai` | `^1.47.0` | Gemini API client | Already used in 6 scripts; newer SDK than `@google/generative-ai` |
| `tsx` | `v4.21.0` | TypeScript script runner | Established `pnpm exec tsx scripts/` pattern |
| `dotenv` | (transitive) | Load `.env.local` | All scripts use `dotenv.config({ path: ".env.local" })` |

**Note:** Both `@google/genai` and `@google/generative-ai` are in `package.json`. Existing scripts use `@google/genai` (the newer SDK) with `import { GoogleGenAI } from "@google/genai"`. Use the same import.

### No new dependencies needed
This phase requires zero new packages. The Gemini SDK, tsx runner, and dotenv are all present.

## Architecture Patterns

### Task 1: Language Switcher Filter

The `languages` array in `src/components/layout/language-switcher.tsx` is at lines 10–16:

```typescript
// Current (5 locales)
const languages = [
  { code: "en", label: "English" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "zh", label: "中文" },
  { code: "ko", label: "한국어" },
  { code: "ja", label: "日本語" },
] as const
```

Target state — remove zh/ko/ja entries only:

```typescript
// Phase 19 result (2 visible locales)
const languages = [
  { code: "en", label: "English" },
  { code: "vi", label: "Tiếng Việt" },
] as const
```

**TypeScript note:** The array is typed `as const`. The `currentLanguage` fallback `|| languages[0]` handles the case where a user arrives on a ko/zh/ja URL — they will still see the globe icon but the switcher only shows en/vi. No type errors result from this change.

The `flagIcons` record (`flag-icons.tsx`) still exports `en, vi, zh, ko, ja` keys — no change needed there. Flags for hidden locales are simply never looked up.

### Task 2: Gemini Translation Script

**Established script structure** (matches all 6 existing Gemini scripts):

```typescript
// scripts/rewrite-vi-translations.ts
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { resolve } from "node:path"
import { GoogleGenAI } from "@google/genai"

const OUT_DIR = resolve(process.cwd(), "scripts/output")
mkdirSync(OUT_DIR, { recursive: true })

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY! })

// Load source files
const enJson = JSON.parse(readFileSync("messages/en.json", "utf-8"))
const viJson = JSON.parse(readFileSync("messages/vi.json", "utf-8"))

const response = await ai.models.generateContent({
  model: "gemini-2.5-flash",
  contents: `...(prompt)...`,
  config: {
    systemInstruction: SYSTEM_PROMPT,
    temperature: 0.3,
    maxOutputTokens: 8000,
  },
})

// Strip markdown fences if model wraps response
const text = (response.text || "").trim()
  .replace(/^```json?\n?/i, "")
  .replace(/\n?```$/i, "")

const rewritten = JSON.parse(text)
writeFileSync(
  resolve(OUT_DIR, "vi-rewrite.json"),
  JSON.stringify(rewritten, null, 2),
  "utf-8"
)
```

**Run command:** `pnpm exec tsx scripts/rewrite-vi-translations.ts`

### Prompt Engineering Strategy

The prompt must provide:
1. The English source (structural reference + semantic meaning)
2. The current Vietnamese draft (context — model can see what already works)
3. Brand voice rules (from DESIGN.md + CONTEXT.md decisions)
4. Specific terminology rules
5. Instruction to preserve all JSON keys exactly (no additions, no deletions)
6. Instruction to preserve `{placeholder}` interpolation tokens unchanged

**Recommended system prompt structure:**

```
You are a professional Vietnamese translator specializing in travel copy.
Rewrite the Vietnamese translation file for GetGo Travel, a Vietnam travel agency based in Hanoi.

BRAND VOICE RULES:
- Register: Standard Northern Vietnamese (Hà Nội). No Southern markers.
- Address: Always "bạn" (never "quý khách", never passive impersonal forms).
- Tone: Conversational but professional. Genuinely warm, never salesy.
- Sentence finals: Use "nhé" or "nha" sparingly on CTAs only — 2-3 instances max.
- Voice: Active, present tense. Direct.
- CTAs: Low-pressure — "Tìm hiểu thêm", "Khám phá", not pushy imperatives.

TERMINOLOGY:
- "Ha Long" (always two words, never "Hạ Long bay" without space)
- "du khách" or "khách" for travelers/guests — NEVER "khách du lịch"
- "GetGo Travel" — brand name, do not translate
- Keep city names as standard Vietnamese: Hà Nội, TP. Hồ Chí Minh, etc.

TECHNICAL RULES:
- Preserve ALL JSON keys exactly as-is
- Preserve ALL {placeholder} tokens (e.g. {count}, {filtered}, {total}) unchanged
- Return ONLY valid JSON — no markdown, no explanation
- Do not add or remove any keys
- "legal.*" namespace: these are placeholder strings, translate them naturally

I will provide:
1. en.json — the English source of truth
2. vi.json — the current Vietnamese draft (rewrite where stiff or literal)
```

### Diff/Review Workflow

After script generates `scripts/output/vi-rewrite.json`, use a simple Node diff script or `diff` CLI to review before copying:

```bash
# Quick structural check — ensure all keys preserved
node -e "
const before = JSON.parse(require('fs').readFileSync('messages/vi.json','utf-8'));
const after = JSON.parse(require('fs').readFileSync('scripts/output/vi-rewrite.json','utf-8'));
const missingKeys = [];
function check(b,a,p) {
  for (const k of Object.keys(b)) {
    const path = p?p+'.'+k:k;
    if (!(k in a)) missingKeys.push('MISSING: '+path);
    else if (typeof b[k]==='object') check(b[k],a[k],path);
  }
}
check(before, after, '');
if (missingKeys.length) { console.error(missingKeys); process.exit(1); }
console.log('All keys preserved. Copy to messages/vi.json to apply.');
"
```

Then copy: `cp scripts/output/vi-rewrite.json messages/vi.json`

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Vietnamese translation quality | Manual re-translation of 389 keys | Gemini 2.5 Flash with brand voice prompt | ~12k tokens fits in single call; model trained on extensive Vietnamese corpus |
| JSON key validation | Custom deep-diff tool | Simple inline Node.js check (15 lines) | One-time validation; no library needed |
| Locale hiding | env vars, config abstraction, feature flags | Remove 3 array entries from one file | D-01/D-02 are explicit — zero abstraction |

## Common Pitfalls

### Pitfall 1: Gemini Returns JSON Wrapped in Markdown Fences
**What goes wrong:** Model wraps output in ` ```json ... ``` ` blocks, causing `JSON.parse()` to throw.
**Why it happens:** Models default to markdown-formatted responses.
**How to avoid:** Strip fences with regex before parsing — already established pattern in `audit-content-quality.ts`:
```typescript
const text = (response.text || "").trim()
  .replace(/^```json?\n?/i, "")
  .replace(/\n?```$/i, "")
```
**Warning signs:** `SyntaxError: Unexpected token` on parse.

### Pitfall 2: Placeholder Tokens Translated
**What goes wrong:** Model translates `{count}`, `{filtered}`, `{total}` as Vietnamese words ("số lượng").
**Why it happens:** Model doesn't recognize interpolation tokens without explicit instruction.
**How to avoid:** Explicit rule in system prompt: "Preserve ALL {placeholder} tokens unchanged."
**Warning signs:** Check output for lines where `{count}` becomes something else.

### Pitfall 3: Key Count Mismatch After Rewrite
**What goes wrong:** Model adds explanatory keys, removes "trivial" entries, or merges some keys.
**Why it happens:** LLMs are generative, not purely transformative.
**How to avoid:** Structural validation script (see diff/review workflow above) before copying to `messages/vi.json`. Run immediately after generation.
**Warning signs:** `vi.json` renders broken UI for some namespaces.

### Pitfall 4: `as const` TypeScript Narrowing on `languages` Array
**What goes wrong:** After removing entries, TypeScript narrows the type of `currentLanguage.code` to `"en" | "vi"`. If any downstream code passes a `ko`/`zh`/`ja` locale to `currentLanguage`, it will use the fallback `languages[0]`.
**Why it happens:** `as const` makes the array's element types literal.
**How to avoid:** The fallback `|| languages[0]` already handles this. No new type errors. Verify with `pnpm exec tsc --noEmit` after the edit.

### Pitfall 5: Untranslated English Strings Left in vi.json
**Current state:** 12 strings are confirmed untranslated (left in English or ASCII-transcribed Vietnamese):
- `common.emptyStateBody` — English
- `common.youMightAlsoLike` — English
- `common.inquireNow` — English
- `cruises.noResults` — English
- `tours.noResults` — English
- `blog.ctaTitle/ctaDescription/ctaCruises/ctaTours` — ASCII Vietnamese (no diacritics)
- `legal.privacyTitle/termsTitle/privacyBody/termsBody` — English
**How to avoid:** The Gemini rewrite will handle all of these, but verify them explicitly in the diff review.

## Code Examples

### Current Language Switcher (exact state, for reference)
```typescript
// src/components/layout/language-switcher.tsx — lines 10-16 (verified 2026-04-03)
const languages = [
  { code: "en", label: "English" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "zh", label: "中文" },
  { code: "ko", label: "한국어" },
  { code: "ja", label: "日本語" },
] as const
```

### Gemini API Call Pattern (from existing scripts)
```typescript
// Pattern from scripts/audit-content-quality.ts (verified)
const response = await ai.models.generateContent({
  model: "gemini-2.5-flash",
  contents: userMessage,
  config: {
    systemInstruction: SYSTEM_PROMPT,
    temperature: 0,
    thinkingConfig: { thinkingBudget: 0 },
    maxOutputTokens: 8000,
  },
})
const text = (response.text || "").trim()
  .replace(/^```json?\n?/i, "")
  .replace(/\n?```$/i, "")
```

**Note:** For translation (not auditing), use `temperature: 0.3` to allow natural phrasing variation while keeping determinism. Disable `thinkingConfig` — it's not needed for translation tasks.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| `GOOGLE_API_KEY` | Gemini translation script | Yes | Configured in `.env.local` | — |
| `@google/genai` | Gemini translation script | Yes | `^1.47.0` | — |
| `tsx` | Script runner | Yes | `v4.21.0` | — |
| Node.js | Script execution | Yes | Project runtime | — |

No missing dependencies. All tooling is present and verified.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.x |
| Config file | `vitest.config.ts` |
| Quick run command | `pnpm test` |
| Full suite command | `pnpm test:coverage` |

### Phase Requirements → Test Map

This phase has no formal requirement IDs (quality fix). Validation is structural + visual.

| Behavior | Test Type | Automated Command | Notes |
|----------|-----------|-------------------|-------|
| Language switcher shows en + vi only | manual visual | `pnpm dev` → inspect switcher | No unit test needed — trivial array change |
| ko/zh/ja routes still render (no 404s) | Playwright smoke | `pnpm exec playwright test` | Existing E2E baseline covers homepage + locale routing |
| vi.json keys match en.json structure | script validation | Node inline diff check (see workflow) | Run before copying rewrite output |
| vi.json valid JSON | parse check | `node -e "JSON.parse(...)"` | Implicit in diff validation |
| TypeScript compiles cleanly | type check | `pnpm exec tsc --noEmit` | After language-switcher.tsx edit |

### Wave 0 Gaps
None — existing test infrastructure covers locale routing. The `src/i18n/__tests__/config.test.ts` tests expect 5 locales in `config.ts` — no change to `config.ts` means this test continues to pass unchanged.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@google/generative-ai` import | `@google/genai` (GoogleGenAI) | 2025 | Newer SDK; both in package.json; use `@google/genai` to match existing scripts |
| Manual translation per-key | Batch LLM rewrite | This phase | 389 keys in single API call |

## Open Questions

1. **Temperature for translation**
   - What we know: existing scripts use `temperature: 0` for auditing/parsing tasks
   - What's unclear: optimal temperature for natural-sounding translation vs. literal accuracy
   - Recommendation: Start with `temperature: 0.3` — allows vocabulary variation without hallucination risk. If output is too creative, re-run at `0.1`.

2. **Legal namespace translation**
   - What we know: `legal.privacyBody` and `legal.termsBody` are English placeholder text referencing an email address
   - What's unclear: Should these be translated to Vietnamese or left in English?
   - Recommendation: Translate to Vietnamese — Vietnamese users should be able to read the privacy/terms notice. The email address stays as-is (it's a proper noun).

3. **`blog.ctaTitle` / `blog.ctaDescription`**
   - What we know: These are currently ASCII Vietnamese (no diacritics) — `"San sang kham pha Viet Nam?"` — likely a copy-paste failure
   - Recommendation: Gemini rewrite will correct these automatically. Flag in review to confirm diacritics are restored.

## Sources

### Primary (HIGH confidence)
- Direct file read: `src/components/layout/language-switcher.tsx` — verified exact change point
- Direct file read: `messages/vi.json` — verified 439 lines, 389 string keys, 21 namespaces, confirmed untranslated entries
- Direct file read: `messages/en.json` — verified structural parity (0 missing keys)
- Direct file read: `scripts/audit-content-quality.ts` — verified Gemini SDK usage pattern (`@google/genai`, `GoogleGenAI`, `ai.models.generateContent`)
- Direct file read: `.env.local` — confirmed `GOOGLE_API_KEY` is set
- Direct file read: `package.json` — confirmed `@google/genai: ^1.47.0` present

### Secondary (MEDIUM confidence)
- Gemini 2.5 Flash context window: verified sufficient for ~12k token combined payload based on project's existing usage of the same model for audit tasks

## Metadata

**Confidence breakdown:**
- Language switcher change: HIGH — single `const` array edit, verified exact location
- Gemini script pattern: HIGH — directly verified from 6 existing scripts in project
- Vietnamese translation quality: HIGH — directly audited vi.json, confirmed 12 untranslated strings
- Prompt engineering: MEDIUM — temperature/instruction tuning may require one iteration

**Research date:** 2026-04-03
**Valid until:** 2026-05-03

## Project Constraints (from CLAUDE.md)

- Import `Link`, `useRouter`, `usePathname` from `@/i18n/navigation` — NOT from `next/link` or `next/navigation`
- Do NOT modify `config.ts`, `routing.ts`, or `proxy.ts` (i18n infrastructure)
- `biome check --write` (safe fixes only) — never `--unsafe`
- No dark mode styles
- "Ha Long" (two words) — never "Halong"
- Script runner: `pnpm exec tsx scripts/` pattern
- Run `pnpm exec tsc --noEmit` after code changes before committing
- Run QA (type check + build) before committing
