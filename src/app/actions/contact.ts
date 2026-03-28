"use server"

import { Resend } from "resend"
import { type ContactFormData, contactSchema } from "@/lib/schemas/contact"

export type { ContactFormData }
export { contactSchema }

const resend = new Resend(process.env.RESEND_API_KEY)

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export async function sendContactEmail(data: ContactFormData) {
  const parsed = contactSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false as const, error: "Invalid form data" }
  }

  if (!process.env.RESEND_API_KEY) {
    console.error("RESEND_API_KEY is not configured")
    return { success: false as const, error: "Email service is not configured" }
  }

  const name = escapeHtml(parsed.data.name)
  const email = escapeHtml(parsed.data.email)
  const phone = escapeHtml(parsed.data.phone || "Not provided")
  const product = escapeHtml(parsed.data.product || "General inquiry")
  const type = escapeHtml(parsed.data.type || "")
  const message = escapeHtml(parsed.data.message)

  try {
    await resend.emails.send({
      from: "GetGo Travel <onboarding@resend.dev>",
      to: ["info.getgotravel@gmail.com"],
      subject: parsed.data.product
        ? `Inquiry about ${escapeHtml(parsed.data.product)} — GetGo Travel`
        : "New Contact Inquiry — GetGo Travel",
      html: `<h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Phone:</strong> ${phone}</p>
        <p><strong>Product:</strong> ${product} (${type})</p>
        <hr />
        <p>${message}</p>`,
    })
    return { success: true as const }
  } catch (error) {
    console.error("Resend error:", error)
    return { success: false as const, error: "Failed to send email" }
  }
}
