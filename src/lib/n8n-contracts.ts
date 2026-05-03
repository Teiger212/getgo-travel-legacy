/**
 * n8n webhook contracts — single source of truth for what Vercel sends and
 * what n8n receives. Both ends agree on these zod schemas.
 *
 * Vercel side
 *   Imports the type via `z.infer<>` so the action's body construction is
 *   compile-time checked against the wire shape.
 *
 * n8n side
 *   n8n doesn't run TypeScript, so the zod schema is exported as JSON Schema:
 *
 *     pnpm gen:n8n-schemas      # regenerates n8n-schemas/*.schema.json
 *
 *   The artifact is committed to the repo so the n8n workflow can fetch it
 *   from a stable raw GitHub URL when adding/updating Code-node validation:
 *
 *     curl -fsSL https://raw.githubusercontent.com/Teiger212/getgo-travel/main/n8n-schemas/walk-in.schema.json
 *
 *   `prebuild` regenerates the JSON on every Vercel deploy — if zod changes
 *   are pushed without regenerating, the build catches the drift.
 *
 * When you add or rename a field here, **also update the n8n workflow on
 * the VPS** — both the validation schema (refetch JSON) and any nodes that
 * read the field.
 */

import { z } from "zod"

/** Channels the customer asked us to reach them on. */
export const CONTACT_CHANNELS = ["phone", "whatsapp", "zalo", "email", "messenger"] as const

/** Twenty's `Person.interest` enum values (uppercase). */
export const INTEREST_VALUES = ["CRUISE", "TOUR", "BOTH", "OTHER"] as const

/** Twenty's `Person.leadSource` enum values (uppercase, matches Twenty schema). */
export const LEAD_SOURCE_VALUES = ["WALK_IN", "CONTACT_FORM", "SHORTLIST"] as const

/**
 * Walk-in webhook payload — the body Vercel POSTs to n8n's
 * `/webhook/walk-in` endpoint after a staffer submits `/staff/walk-in`.
 *
 * Phone is sent as a single composed E.164 string. The form's UI splits
 * the calling-code combobox + national digits for UX, but Vercel composes
 * them into one field for the wire — Twenty's GraphQL parses E.164 itself
 * and populates its internal phone columns. n8n is a thin pass-through.
 */
export const walkinWebhookPayloadSchema = z.object({
  leadSource: z.literal("WALK_IN"),
  /** Email of the staffer who logged this lead — from the OAuth session. */
  actor: z.string().min(1),
  firstName: z.string().min(2).max(30),
  lastName: z.string().max(30).optional(),
  contactChannels: z.array(z.enum(CONTACT_CHANNELS)).min(1),
  /** Composed E.164 string — e.g. "+84528983439". Present iff a phone-family channel was selected. */
  phone: z
    .string()
    .regex(/^\+[1-9]\d{6,14}$/, "must be E.164 format with country code (e.g. +84528983439)")
    .optional(),
  email: z.string().email().optional(),
  messengerHandle: z.string().max(200).optional(),
  interest: z.enum(INTEREST_VALUES),
  /** ISO `yyyy-MM-dd` from the date picker. */
  travelDates: z.string().max(120).optional(),
  groupSize: z.number().int().min(1).max(50).optional(),
  note: z.string().max(2000).optional(),
  /** Channel marker — always "walk_in" for offline leads. */
  utmSource: z.string().max(100).optional(),
  utmMedium: z.string().max(100).optional(),
  utmCampaign: z.string().max(100).optional(),
})

export type WalkinWebhookPayload = z.infer<typeof walkinWebhookPayloadSchema>
