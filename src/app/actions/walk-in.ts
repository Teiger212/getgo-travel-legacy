"use server"

import { walkInSchema } from "@/lib/schemas/walk-in"
import { createCrmPerson } from "@/lib/twenty-crm"

export type WalkInResult = { success: true; personId?: string } | { success: false; error: string }

export async function createWalkInLead(data: unknown): Promise<WalkInResult> {
  const parsed = walkInSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: "Invalid form data" }
  }

  const { staffPassword, name, phone, interest, travelDates, pax, note } = parsed.data

  const expectedPassword = process.env.STAFF_AUTH_PASSWORD?.trim()
  if (!expectedPassword || staffPassword !== expectedPassword) {
    return { success: false, error: "unauthorized" }
  }

  const result = await createCrmPerson({
    name,
    phone,
    source: "walk_in",
    interest,
    travelDates,
    groupSize: pax != null ? String(pax) : undefined,
    note,
  })

  if (!result.ok) {
    return { success: false, error: result.error ?? "crm_error" }
  }

  return { success: true, personId: result.personId }
}
