---
phase: 15-page-polish-contact
plan: "01"
subsystem: contact-form
tags: [form-ux, validation, email-verification, i18n]
dependency_graph:
  requires: []
  provides: [onBlur-form-validation, email-mx-check, error-rings, accessible-error-banner]
  affects: [contact-form, server-action-contact]
tech_stack:
  added: ["@emailcheck/email-validator-js@3.4.3"]
  patterns: [fail-open-validation, react-hook-form-setError, role-alert]
key_files:
  created: []
  modified:
    - src/app/[locale]/(site)/contact/contact-form.tsx
    - src/app/actions/contact.ts
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
    - package.json
    - pnpm-lock.yaml
decisions:
  - "verifyEmail with verifyMx + checkDisposable only — no SMTP check (unreliable per research)"
  - "validMx null treated as pass — null means check not completed, not failed"
  - "Fail open pattern: entire email check in try/catch, network errors allow submission"
metrics:
  duration_minutes: 12
  completed_date: "2026-04-03"
  tasks_completed: 2
  tasks_total: 2
  files_changed: 9
---

# Phase 15 Plan 01: Contact Form UX Polish Summary

**One-liner:** onBlur validation with error rings, accessible error banner, and server-side MX + disposable email check with fail-open DNS handling.

## What Was Built

### Task 1: Form validation mode + error rings + accessible error banner

- `mode: "onBlur"` and `reValidateMode: "onChange"` added to `useForm` config
- Red border + red focus ring on name, email, and message inputs when invalid (`border-destructive focus-visible:ring-destructive`)
- Error banner replaced: now has `role="alert"` + `AlertCircle` icon from lucide-react
- `cn()` imported from `@/lib/utils`; `AlertCircle` added to lucide-react import
- `setError` destructured from `useForm` for Task 2 inline email error

### Task 2: Server-side email verification with fail-open

- Installed `@emailcheck/email-validator-js@3.4.3`
- `verifyEmail({ emailAddress, verifyMx: true, checkDisposable: true, verifySmtp: false })` called after zod parse succeeds
- Returns `{ success: false, error: "invalid_email" }` when MX fails (`validMx === false`) or domain is disposable (`isDisposable === true`)
- Entire check wrapped in try/catch — DNS failures allow submission (fail open)
- `contact-form.tsx` checks `result.error === "invalid_email"` → calls `setError("email", { message: t("invalidEmailDomain") })` for inline field error
- `invalidEmailDomain` translation key added to all 5 locale files under `contact` namespace

## Acceptance Criteria — All Met

- `mode: "onBlur"` present in contact-form.tsx
- `reValidateMode: "onChange"` present in contact-form.tsx
- `border-destructive` on all 3 validated inputs
- `role="alert"` on error banner
- `AlertCircle` imported and used
- `emailcheck` imported in contact.ts
- `invalid_email` returned from server action
- `catch` block in server action (fail-open)
- `invalidEmailDomain` key in all 5 locale files
- `setError` destructured in contact-form.tsx

## Test Results

All 7 existing E2E contact tests passed:
- Shows validation errors on empty submission
- Shows invalid email error
- Shows message length error
- Displays product context banner
- All form fields are accessible
- Form has proper labels
- Submit button is present and enabled

## Deviations from Plan

None — plan executed exactly as written.

`validMx` is `boolean | null` per package types. When null (check didn't complete), we allow submission — only `false` (explicitly no MX records) triggers rejection.

## Known Stubs

None introduced by this plan. The server action contact logging stub (existing) is unchanged — email transport is intentionally deferred per STATE.md decisions.

## Self-Check: PASSED
