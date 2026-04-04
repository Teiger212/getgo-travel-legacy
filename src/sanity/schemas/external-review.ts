import { defineField, defineType } from "sanity"

export default defineType({
  name: "externalReview",
  title: "External Review",
  type: "document",
  fields: [
    defineField({
      name: "platform",
      title: "Platform",
      type: "string",
      options: {
        list: [
          { title: "Google", value: "google" },
          { title: "TripAdvisor", value: "tripadvisor" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "reviewerName",
      title: "Reviewer Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "reviewerLocation",
      title: "Reviewer Location",
      type: "string",
      description: 'e.g. "Sydney, Australia" -- copy from platform if provided',
    }),
    defineField({
      name: "rating",
      title: "Rating",
      type: "number",
      description: "Must be 4 or 5 (only 4+ star reviews are imported)",
      validation: (rule) => rule.required().min(4).max(5),
    }),
    defineField({
      name: "text",
      title: "Review Text",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "reviewDate",
      title: "Review Date",
      type: "date",
      description: "Date the review was posted on the platform",
      options: { dateFormat: "YYYY-MM-DD" },
    }),
    defineField({
      name: "platformUrl",
      title: "Platform URL",
      type: "url",
      description: "Link to the original review on TripAdvisor or Google",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      initialValue: false,
      description: "Featured reviews appear in the homepage section",
    }),
    defineField({
      name: "order",
      title: "Display Order",
      type: "number",
      description: "Lower numbers appear first",
    }),
  ],
  preview: {
    select: { title: "reviewerName", subtitle: "platform", rating: "rating" },
    prepare({ title, subtitle, rating }) {
      const stars = "\u2605".repeat(rating ?? 0)
      return { title: title || "(untitled)", subtitle: `${subtitle?.toUpperCase() ?? ""} ${stars}` }
    },
  },
})
