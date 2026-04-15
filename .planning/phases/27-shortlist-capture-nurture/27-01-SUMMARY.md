---
phase: 27-shortlist-capture-nurture
plan: "01"
subsystem: shortlist-foundation
tags: [shortlist, storage, i18n, sanity, zod, resend]
dependency_graph:
  requires: []
  provides:
    - src/lib/shortlist/storage.ts (readShortlist, writeShortlist, clearShortlist)
    - src/lib/schemas/shortlist.ts (shortlistEmailSchema, shortlistStateSchema, shortlistItemSchema)
    - src/app/actions/shortlist.ts (sendShortlistEmailAction stub)
    - src/sanity/schemas/nurtureJob.ts (nurtureJob document type)
    - src/sanity/lib/client.ts (sanityWriteClient)
    - messages/*/shortlist.* namespace
    - tests/i18n-parity.test.ts
  affects:
    - src/sanity/schemas/index.ts
    - vitest.config.ts
tech_stack:
  added:
    - resend@6.10.0
    - "@react-email/components@0.5.7"
    - "@react-email/render@2.0.6"
    - react-email@4.3.2 (devDep)
  patterns:
    - localStorage + first-party cookie dual-write for shortlist state
    - zod safeParse with DEFAULT_STATE fallback for tamper-resistant reads
    - Sanity write client (token auth, useCdn false) alongside read-only client
    - jsdom vitest environment for browser storage tests
key_files:
  created:
    - src/lib/shortlist/storage.ts
    - src/lib/shortlist/storage.test.ts
    - src/lib/schemas/shortlist.ts
    - src/app/actions/shortlist.ts
    - src/sanity/schemas/nurtureJob.ts
    - tests/i18n-parity.test.ts
  modified:
    - src/sanity/lib/client.ts
    - src/sanity/schemas/index.ts
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
    - vitest.config.ts
    - package.json
    - pnpm-lock.yaml
decisions:
  - "Used isSanityConfigured guard for sanityWriteClient (consistent with existing pattern)"
  - "Added @vitest-environment jsdom directive to storage.test.ts (vitest config is node by default)"
  - "Extended vitest include pattern to cover tests/ directory for i18n parity tests"
  - "locationHalong pre-existing key name not modified (out of scope — predates this plan)"
metrics:
  duration: "~25 minutes"
  completed: "2026-04-13"
  tasks_completed: 3
  tasks_total: 3
  files_created: 6
  files_modified: 10
---

# Phase 27 Plan 01: Shortlist Foundation Summary

Established the full data/storage/i18n foundation that all downstream Phase 27 plans build on. Installed email sending dependencies, created the nurtureJob Sanity schema, added a write-capable Sanity client, implemented the client-side shortlist storage module with localStorage + cookie dual-write, defined all zod schemas, and seeded the `shortlist.*` translation namespace across 5 locales.

## Commits

| Hash | Message |
|------|---------|
| a1c36e0 | feat(27-01): install resend + react-email deps; add sanityWriteClient; register nurtureJob schema |
| 634b38e | feat(27-01): add shortlist storage module, zod schemas, and Wave-0 storage tests |
| 6fe330d | feat(27-01): seed shortlist.* translation namespace in all 5 locales + parity test |

## Actual Dependency Versions (lockfile-pinned)

| Package | Specifier | Resolved |
|---------|-----------|----------|
| resend | ^6.10.0 | 6.10.0 |
| @react-email/components | ^0.5.0 | 0.5.7 |
| @react-email/render | ^2.0.0 | 2.0.6 |
| react-email (dev) | ^4.0.0 | 4.3.2 |

## nurtureJob Field Set

All 14 fields confirmed present and aligned with Plan 03 consumer needs:

| Field | Type | Notes |
|-------|------|-------|
| email | string | required |
| productType | string | enum: cruise/tour/mixed, required |
| productIds | array(string) | Sanity _ids |
| productSlugs | array(string) | URL slugs |
| locale | string | enum: en/vi/zh/ko/ja, required |
| itemCount | number | |
| status | string | enum with 7 values, initialValue: "pending", required |
| resendEmail1Id | string | Resend message ID for email 1 |
| resendEmail2Id | string | Resend message ID for email 2 |
| scheduledAt | datetime | |
| cancelReason | string | |
| cancelledAt | datetime | |
| createdAt | datetime | required |
| idempotencyKey | string | dedup key for Plan 03 |

## Translation Namespace

38 leaf keys across 8 groups: `saveButton`, `badge`, `drawer`, `emailForm`, `email1`, `email2`, `unsubscribe`, `unsubscribe.metadata`.

Key consent copy (en, locked per D-07/D-11):
> "I agree to receive my saved shortlist and a follow-up email. Unsubscribe anytime."

Locale-specific place names used:
- vi: "Vịnh Hạ Long" / zh: "下龙湾" / ko: "하롱베이" / ja: "ハロン湾"

## Wave-0 Test Scaffold

Canonical test file: `src/lib/shortlist/storage.test.ts`

- 12 tests covering: default state, round-trip, localStorage+cookie write, Secure flag behavior, MAX_ITEMS clamp, clearShortlist, malformed JSON fallback, zod shape failure fallback
- 4 i18n parity tests in `tests/i18n-parity.test.ts` verifying identical key shapes across all 5 locales
- All 16 tests GREEN

## Threat Mitigations Applied

| Threat | Mitigation |
|--------|-----------|
| T-27-01 Tampering via localStorage | `shortlistStateSchema.safeParse` on every read — falls back to DEFAULT_STATE |
| T-27-02 SANITY_API_TOKEN in client bundle | Write client in server-only module; `process.env.SANITY_API_TOKEN` (not NEXT_PUBLIC_) |
| T-27-03 Unbounded shortlist growth | MAX_ITEMS=50 clamp in writeShortlist, tested |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing functionality] Added jsdom environment directive to storage test**
- **Found during:** Task 2 — vitest.config.ts uses `environment: "node"` globally
- **Issue:** localStorage and document.cookie unavailable in node environment
- **Fix:** Added `// @vitest-environment jsdom` as first line of storage.test.ts
- **Files modified:** src/lib/shortlist/storage.test.ts

**2. [Rule 2 - Missing functionality] Extended vitest include to cover tests/ directory**
- **Found during:** Task 2 setup — i18n-parity.test.ts destination `tests/` was outside include pattern
- **Fix:** Added `"tests/**/*.test.ts"` to vitest.config.ts include array
- **Files modified:** vitest.config.ts

**3. [Rule 1 - Bug] Used isSanityConfigured instead of raw projectId check**
- **Found during:** Task 1 — existing client.ts exports `isSanityConfigured = !!projectId`
- **Fix:** Used `isSanityConfigured && process.env.SANITY_API_TOKEN` for write client guard (consistent with existing pattern)
- **Files modified:** src/sanity/lib/client.ts

**4. [Rule 1 - Bug] Existing export is `client`, not `sanityClient`**
- **Found during:** Task 1 — plan text references `sanityClient` but actual export is `client`
- **Fix:** Added `sanityWriteClient` alongside existing `client` export (no rename)
- **Files modified:** src/sanity/lib/client.ts

## Known Stubs

| Stub | File | Line | Reason |
|------|------|------|--------|
| sendShortlistEmailAction returns not_implemented | src/app/actions/shortlist.ts | 17 | Intentional — Plan 03 replaces with Resend + Sanity persistence |

## Self-Check: PASSED

All 6 created files verified on disk. All 3 task commits verified in git history.
