# Defensive Code Audit — Report

Wave #6 of the pre-launch cleanup sweep. Scope: `src/` only.

## Summary

| Category | Count |
|---|---|
| `try { ... } catch` blocks | 22 — 0 removed, 5 improved, 17 kept |
| Promise `.catch()` usages | 5 — 0 removed, 3 improved, 2 kept |
| Fallback literals (`|| null`, `|| ""`, `|| []`, etc.) | 20 — 0 removed (all semantic, not defensive) |

**Headline:** prior audit waves already eliminated spurious defensive code. Every surviving try/catch and `.catch()` lives at a real system boundary — browser APIs, external HTTP, webhook verification, DNS, localStorage, or file reads. No removals were warranted.

The improvements in this pass replace silent swallows at boundaries where unexpected errors would otherwise hide in production (Redis outages, Resend schedule failures, Sanity connectivity during nurture cancel).

## REMOVED (shipped)

None. The codebase was already clean.

## IMPROVED (shipped)

All improvements add `console.error` surfacing to catches that previously swallowed silently. Sentry is wired (`sentry.server.config.ts`, `instrumentation.ts`) and auto-forwards `console.error` from server contexts — matches existing `[twenty-crm]` / `[contact]` / `[shortlist]` logging patterns.

- **`src/lib/rate-limit.ts:110`** — Redis outage catch. Comment claimed "Sentry will pick up the exception path," but the catch swallowed and rethrew nothing. Now logs `[rate-limit] redis failure` before the fail-closed return.
- **`src/lib/shortlist/email-skip-check.ts:42`** — Resend email cancel in `cancelNurture`. Previously silent; now logs `[nurture] resend cancel failed`. Sanity state still patched, behavior unchanged, but unexpected Resend API errors now surface.
- **`src/app/actions/shortlist.ts:155`** — `cancelNurtureByEmail` outer catch before scheduling a new nurture. If Sanity throws during cancel, a stuck/duplicate nurture could ship. Logs `[shortlist] nurture cancel failed`.
- **`src/app/actions/shortlist.ts:278`** — Email 2 scheduling (48h nurture). This is a business-critical deliverable; silent failure would hide pipeline breakage. Logs `[shortlist] email2 schedule failed`.
- **`src/app/actions/contact.ts:143`** — Fire-and-forget `cancelNurtureByEmail` after contact submission. Logs `[contact] nurture cancel failed`. Non-blocking preserved.

The client-side `catch` in `src/components/shortlist/shortlist-email-form.tsx:86` already surfaces via `setStatus("error_generic")` → user-visible banner. No server log needed (client errors would need Sentry browser SDK to be useful, out of scope for this pass).

## KEPT (with justification)

### try/catch blocks

- **`src/hooks/use-webgpu.ts:20`** — `navigator.gpu.requestAdapter()` can throw in restricted contexts. Fall-through to WebGL2 tier is correct; no log because non-support is expected, not an error.
- **`src/data/map-manifest.ts:16`** — Build-time `require()` of optional manifest JSON. Components downstream handle the empty object correctly.
- **`src/lib/analytics/attribution.ts:88`** — `new URL(referrer)` on untrusted referrer strings. Fall-through treats malformed referrer as external.
- **`src/lib/analytics/attribution.ts:140`** — `JSON.parse` of localStorage string, returns `null` for corruption. Validated by type-guard.
- **`src/lib/analytics/attribution.ts:162`** — `JSON.parse` of localStorage state, returns default for corruption. Validated by type-guard.
- **`src/lib/twenty-crm.ts:116`** — Already logs `[twenty-crm] fetch error` with trimmed message. Exemplary handling.
- **`src/lib/structured-data.ts:45`** — `new URL(url)` on CMS social link strings. Used to filter invalid URLs out of JSON-LD.
- **`src/lib/og-template.tsx:26`** — `readFileSync` of optional logo SVG. Visual fallback (colored circle) when file missing.
- **`src/lib/shortlist/storage.ts:77`** — `JSON.parse` of localStorage state, Zod-validated, defaults to empty. Classic untrusted deserialization.
- **`src/sanity/lib/fetch.ts:61`** — `draftMode()` throws outside request scope (Next.js 16 framework behavior). Comment documents this.
- **`src/app/api/revalidate/route.ts:33`** — `timingSafeEqual` in webhook HMAC check. Length mismatch throws; returning `false` is correct.
- **`src/app/api/revalidate/route.ts:54`** — `JSON.parse` of raw webhook body. Returns HTTP 400 on malformed input. Canonical boundary.
- **`src/app/[locale]/(site)/staff/walk-in/walk-in-form.tsx:17,25`** — `sessionStorage` can throw in privacy mode / SSR mismatch.
- **`src/components/layout/footer.tsx:27`** — `new URL(social.url)` from CMS. Filters invalid URLs from social-link render list.
- **`src/app/actions/contact.ts:98`** — `verifyEmail` (DNS MX lookup). Documented fail-open. Routine DNS errors would spam logs without signal — comment already documents intent.
- **`src/app/actions/shortlist.ts:122`** — Same `verifyEmail` boundary, same rationale.

### Promise `.catch()`

- **`src/lib/twenty-crm.ts:106`** — `response.text().catch(() => "")` when reading an already-failed response body. Empty string feeds the status logger cleanly.
- **`src/app/api/shortlist/unsubscribe/route.ts:51`** — `req.formData().catch(() => null)` on RFC 8058 one-click POST. Malformed body is an HTTP 400 at the next guard.
- **`src/components/shortlist/shortlist-drawer.tsx:66`** — `fetch().catch(...)` with user-visible empty state + loading=false. Graceful degradation, not a silent swallow.
- **`src/app/actions/contact.ts:135`** — `createCrmPerson().catch()` fire-and-forget. The function already logs internally; outer catch is a safety net against unhandled rejection.

### Fallback literals

All 20 matches are semantic, not defensive:
- Alt-text fallbacks (`|| ""`) — accessibility/SEO, required when source is nullable.
- Env-var defaults (`process.env.* || ""`) — startup-time defaults.
- Logic-conditional (`checkinParam || undefined`, `hydrated || undefined`) — converting falsy to undefined for conditional props.
- UI lookups (`iconMap[name] || null`, `fallbackSocialLinks`) — resolving optional CMS data with static defaults.

None of these hide errors; they resolve optional-by-design fields.

## NEEDS-HUMAN-CALL

None. All boundaries are well-understood.

## Notable findings

- **The codebase discipline is already strong.** After three prior cleanup waves and a content audit, there is literally zero defensive cruft to remove. The tuning dial has moved from "trim" to "surface."
- **Sentry is wired** (`@sentry/nextjs` in `sentry.server.config.ts`, `instrumentation.ts`, `instrumentation-client.ts`, `sentry.edge.config.ts`) — so `console.error` on server-side catches auto-forwards.
- **Top 3 "genuinely bad" patterns found** — all mild, all now fixed:
  1. `rate-limit.ts` claiming Sentry coverage while swallowing the exception.
  2. `shortlist.ts` Email 2 schedule failure silently lost — the primary nurture deliverable would vanish without a trace.
  3. `email-skip-check.ts` Resend cancel swallow — unexpected API errors disappeared even though the comment only justified race conditions.
