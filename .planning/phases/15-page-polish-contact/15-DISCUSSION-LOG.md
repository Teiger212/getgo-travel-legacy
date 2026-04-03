# Phase 15: Page Polish — Contact - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-03
**Phase:** 15-page-polish-contact
**Areas discussed:** Form interactions, Mobile layout, Visual hierarchy, Success/error UX, Email validation

---

## Form Interactions

### Validation Timing

| Option | Description | Selected |
|--------|-------------|----------|
| On blur + on change after first error | Validates on field leave, re-validates on keystroke after first error | ✓ |
| On submit only | All errors appear at once after submit | |
| Real-time on change | Validates every keystroke from start | |

**User's choice:** On blur + on change after first error (recommended)

### Error Presentation

| Option | Description | Selected |
|--------|-------------|----------|
| Inline below field + red ring | Red text below, red border on input | ✓ |
| Shake animation + inline | Field shakes briefly, then shows message | |
| Toast notification | Errors pop up as toasts | |

**User's choice:** Inline below field + red ring (recommended)

---

## Mobile Layout

| Option | Description | Selected |
|--------|-------------|----------|
| Channels above form, details below | WhatsApp/Zalo/Call visible first, office + map below form | ✓ (hybrid) |
| Collapsible accordion below form | Channels, office, map each collapse | ✓ (hybrid) |
| Bottom sheet trigger | 'More ways to reach us' button opens sheet | |

**User's choice:** Hybrid — channels above form, office details collapsible, map always visible (not in accordion)

---

## Visual Hierarchy

| Option | Description | Selected |
|--------|-------------|----------|
| Remove outer card, keep form card only | Sidebar renders without card wrapper | ✓ |
| Keep cards as-is | Polish spacing/typography only | |
| No cards at all | Form also without card wrapper | |

**User's choice:** Remove outer card, keep form card only (recommended)

---

## Success/Error UX

### Success State

| Option | Description | Selected |
|--------|-------------|----------|
| Inline success + confetti burst | Checkmark + subtle particle animation | |
| Inline success only | Form replaces with checkmark + message | ✓ |
| Toast + form reset | Toast notification, form clears | |

**User's choice:** Inline success only — clean and simple

### Error State

| Option | Description | Selected |
|--------|-------------|----------|
| Inline banner + retry | Red banner above form, data preserved | ✓ |
| Banner + fallback channels | Error suggests WhatsApp/email alternatives | |
| Auto-retry then fallback | Silent retry once, then show error | |

**User's choice:** Inline banner + retry (recommended)

---

## Email Validation (user-initiated research)

User asked about FOSS email validation tools. Research found:
- Already using react-hook-form + zod (optimal stack)
- `z.string().email()` handles format validation
- Decision: Add MX record check via `dns.resolveMx()` in server action (free, no API key)
- No paid verification API needed for a contact form

---

## Claude's Discretion

- Submit button micro-interactions
- Focus ring styling and tab order
- Spacing/typography refinements
