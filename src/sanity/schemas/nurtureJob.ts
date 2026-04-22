import { defineField, defineType } from "sanity"

export default defineType({
  name: "nurtureJob",
  title: "Shortlist Nurture Job",
  type: "document",
  description:
    "Tài liệu hệ thống — không chỉnh sửa thủ công. · System document — do not edit manually. Auto-created by the shortlist nurture flow.",
  // Hidden from studio nav — operational data only
  fields: [
    defineField({
      name: "email",
      type: "string",
      description: "Recipient email address (system-managed).",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "productType",
      type: "string",
      description: "Shortlist product type (system-managed).",
      options: { list: ["cruise", "tour", "mixed"] },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "productIds",
      type: "array",
      description: "IDs of shortlisted products (system-managed).",
      of: [{ type: "string" }],
    }),
    defineField({
      name: "productSlugs",
      type: "array",
      description: "Slugs of shortlisted products (system-managed).",
      of: [{ type: "string" }],
    }),
    defineField({
      name: "locale",
      type: "string",
      description: "Recipient locale (system-managed).",
      options: { list: ["en", "vi", "zh", "ko", "ja"] },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "itemCount",
      type: "number",
      description: "Number of shortlisted items (system-managed).",
    }),
    defineField({
      name: "status",
      type: "string",
      description: "Job lifecycle state (system-managed).",
      options: {
        list: [
          "pending",
          "scheduled",
          "scheduled_partial",
          "sent",
          "cancelled",
          "failed_email1",
          "skipped",
        ],
      },
      initialValue: "pending",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "resendEmail1Id",
      type: "string",
      description: "Resend ID for the first email (system-managed).",
    }),
    defineField({
      name: "resendEmail2Id",
      type: "string",
      description: "Resend ID for the second email (system-managed).",
    }),
    defineField({
      name: "scheduledAt",
      type: "datetime",
      description: "When the second email is scheduled (system-managed).",
    }),
    defineField({
      name: "cancelReason",
      type: "string",
      description: "Cancellation reason if status is cancelled (system-managed).",
    }),
    defineField({
      name: "cancelledAt",
      type: "datetime",
      description: "Cancellation timestamp (system-managed).",
    }),
    defineField({
      name: "createdAt",
      type: "datetime",
      description: "Job creation timestamp (system-managed).",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "idempotencyKey",
      type: "string",
      description: "Deduplication key for the nurture flow (system-managed).",
    }),
  ],
  preview: {
    select: { title: "email", subtitle: "status" },
  },
})
