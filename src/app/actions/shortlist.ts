"use server"
import type { ShortlistEmailInput } from "@/lib/schemas/shortlist"

export type ShortlistEmailResult =
  | { success: true; delivered: boolean; ignoredAsSpam?: true; jobId?: string }
  | { success: false; error: string; code?: "invalid_email" | "transient" | "persistent" | "empty_shortlist" }

/**
 * STUB — Phase 27 Plan 03 replaces this with the full implementation.
 * Plan 02's UI imports from here; keeping this export wired at Plan 01 time
 * prevents a Wave-2 file-write conflict between Plans 02 and 03.
 */
export async function sendShortlistEmailAction(
  _input: ShortlistEmailInput,
): Promise<ShortlistEmailResult> {
  return { success: false, error: "not_implemented", code: "persistent" }
}
