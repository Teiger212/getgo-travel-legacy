import { defineField, defineType } from "sanity"

export default defineType({
  name: "nurtureJob",
  title: "Shortlist Nurture Job",
  type: "document",
  // Hidden from studio nav — operational data only
  fields: [
    defineField({ name: "email", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "productType",
      type: "string",
      options: { list: ["cruise", "tour", "mixed"] },
      validation: (r) => r.required(),
    }),
    defineField({ name: "productIds", type: "array", of: [{ type: "string" }] }),
    defineField({ name: "productSlugs", type: "array", of: [{ type: "string" }] }),
    defineField({
      name: "locale",
      type: "string",
      options: { list: ["en", "vi", "zh", "ko", "ja"] },
      validation: (r) => r.required(),
    }),
    defineField({ name: "itemCount", type: "number" }),
    defineField({
      name: "status",
      type: "string",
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
    defineField({ name: "resendEmail1Id", type: "string" }),
    defineField({ name: "resendEmail2Id", type: "string" }),
    defineField({ name: "scheduledAt", type: "datetime" }),
    defineField({ name: "cancelReason", type: "string" }),
    defineField({ name: "cancelledAt", type: "datetime" }),
    defineField({ name: "createdAt", type: "datetime", validation: (r) => r.required() }),
    defineField({ name: "idempotencyKey", type: "string" }),
  ],
  preview: {
    select: { title: "email", subtitle: "status" },
  },
})
