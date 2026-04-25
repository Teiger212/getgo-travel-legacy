import type { ContactFormData } from "@/lib/schemas/contact"

const MIN_SUBMISSION_AGE_MS = 1500

export function isSpamSubmission(
  data: Pick<ContactFormData, "website" | "submittedAt">,
  now = Date.now(),
): boolean {
  if (data.website?.trim()) {
    return true
  }

  if (!data.submittedAt) {
    return false
  }

  return now - data.submittedAt < MIN_SUBMISSION_AGE_MS
}
