"use server"

import { Resend } from "resend"
import { z } from "zod"

const contactSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  message: z.string().min(20, "Message must be at least 20 characters"),
  product: z.string().optional(),
  type: z.string().optional(),
})

export type ContactFormData = z.infer<typeof contactSchema>
export { contactSchema }

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendContactEmail(data: ContactFormData) {
  const parsed = contactSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false as const, error: "Invalid form data" }
  }

  try {
    await resend.emails.send({
      from: "GetGo Travel <onboarding@resend.dev>",
      to: ["info.getgotravel@gmail.com"],
      subject: parsed.data.product
        ? `Inquiry about ${parsed.data.product} — GetGo Travel`
        : "New Contact Inquiry — GetGo Travel",
      html: `<h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${parsed.data.name}</p>
        <p><strong>Email:</strong> ${parsed.data.email}</p>
        <p><strong>Phone:</strong> ${parsed.data.phone || "Not provided"}</p>
        <p><strong>Product:</strong> ${parsed.data.product || "General inquiry"} (${parsed.data.type || ""})</p>
        <hr />
        <p>${parsed.data.message}</p>`,
    })
    return { success: true as const }
  } catch (error) {
    console.error("Resend error:", error)
    return { success: false as const, error: "Failed to send email" }
  }
}
