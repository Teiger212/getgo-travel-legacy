import { parseAttributionSnapshot } from "@/lib/analytics/attribution"
import type { ContactFormData } from "@/lib/schemas/contact"

const DEFAULT_TO_EMAIL = "hello@lanternroute.com"
const DEFAULT_FROM_EMAIL = "hello@hello.lanternroute.com"
const DEFAULT_FROM_NAME = "Lantern Route"
const MIN_SUBMISSION_AGE_MS = 1500
type EnvMap = Record<string, string | undefined>

export interface InquiryEmailContent {
  html: string
  subject: string
  text: string
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function formatLine(label: string, value: string | null | undefined): string {
  return `${label}: ${value?.trim() ? value.trim() : "Not provided"}`
}

function buildInquirySummary(data: ContactFormData): string[] {
  return [
    formatLine("Name", data.name),
    formatLine("Email", data.email),
    formatLine("Phone / WhatsApp", data.phone),
    formatLine("Product", data.product),
    formatLine("Inquiry type", data.type),
    formatLine("Travel dates", data.travelDates),
    formatLine("Group size", data.groupSize),
  ]
}

function buildAttributionSummary(label: string, value: string | undefined): string[] {
  const snapshot = parseAttributionSnapshot(value)
  if (!snapshot) {
    return []
  }

  return [
    label,
    formatLine("Landing path", snapshot.landingPath),
    formatLine("Locale", snapshot.locale),
    formatLine("Referrer", snapshot.referrer),
    formatLine("UTM source", snapshot.utmSource),
    formatLine("UTM medium", snapshot.utmMedium),
    formatLine("UTM campaign", snapshot.utmCampaign),
    formatLine("UTM term", snapshot.utmTerm),
    formatLine("UTM content", snapshot.utmContent),
    formatLine("GCLID", snapshot.gclid),
    formatLine("FBCLID", snapshot.fbclid),
    formatLine("Product", snapshot.product),
    formatLine("Inquiry type", snapshot.inquiryType),
    formatLine("Cabin", snapshot.cabin),
    formatLine("Guests", snapshot.guests),
    formatLine("Check-in", snapshot.checkin),
  ]
}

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

export function buildInquiryEmail(data: ContactFormData): InquiryEmailContent {
  const subjectContext = data.product?.trim() ? ` about ${data.product.trim()}` : ""
  const summaryLines = buildInquirySummary(data)
  const attributionLines = [
    ...buildAttributionSummary("First touch attribution", data.attributionFirstTouch),
    ...buildAttributionSummary("Last touch attribution", data.attributionLastTouch),
  ]
  const escapedMessage = escapeHtml(data.message.trim()).replaceAll("\n", "<br />")

  return {
    subject: `New Lantern Route inquiry from ${data.name.trim()}${subjectContext}`,
    text: [
      "New contact inquiry from lanternroute.com",
      "",
      ...summaryLines,
      ...(attributionLines.length ? ["", ...attributionLines] : []),
      "",
      "Message:",
      data.message.trim(),
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827">
        <h2 style="margin-bottom:16px">New Lantern Route inquiry</h2>
        <p style="margin:0 0 16px">A traveler submitted the contact form.</p>
        <ul style="padding-left:20px;margin:0 0 16px">
          ${summaryLines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
        </ul>
        ${
          attributionLines.length
            ? `
        <p style="margin:0 0 8px"><strong>Attribution</strong></p>
        <ul style="padding-left:20px;margin:0 0 16px">
          ${attributionLines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
        </ul>
        `
            : ""
        }
        <p style="margin:0 0 8px"><strong>Message</strong></p>
        <p style="margin:0">${escapedMessage}</p>
      </div>
    `.trim(),
  }
}

export function getInquiryRecipients(env: EnvMap = process.env) {
  const toEmail = env.CONTACT_TO_EMAIL?.trim() || DEFAULT_TO_EMAIL
  const fromEmail = env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL
  const fromName = env.RESEND_FROM_NAME?.trim() || DEFAULT_FROM_NAME

  return {
    from: `${fromName} <${fromEmail}>`,
    to: toEmail,
  }
}
