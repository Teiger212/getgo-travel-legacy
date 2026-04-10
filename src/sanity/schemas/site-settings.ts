import { defineArrayMember, defineField, defineType } from "sanity"
import { languageField } from "./fields/language"

export default defineType({
  name: "siteSettings",
  title: "Site Settings",
  type: "document",
  fields: [
    languageField,
    defineField({
      name: "heroHeadline",
      title: "Hero Headline",
      type: "string",
    }),
    defineField({
      name: "heroSubheadline",
      title: "Hero Subheadline",
      type: "text",
    }),
    defineField({
      name: "heroImage",
      title: "Hero Background Image",
      type: "image",
      description:
        "Full-screen background image for the homepage hero section. Recommended: 1920×1080 or larger, landscape orientation.",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", type: "string", title: "Alternative Text" })],
    }),
    defineField({
      name: "ogImage",
      title: "Default OG Image",
      type: "image",
      description: "Default social sharing image (1200×630). Used when pages don't have their own.",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", type: "string", title: "Alternative Text" })],
    }),
    defineField({
      name: "aboutImage",
      title: "About Page Story Image",
      type: "image",
      description: "Image for the 'Our Story' section on the About page.",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", type: "string", title: "Alternative Text" })],
    }),
    defineField({
      name: "cruisePlaceholderImage",
      title: "Cruise Placeholder Image",
      type: "image",
      description: "Fallback image shown when a cruise doesn't have its own photo.",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", type: "string", title: "Alternative Text" })],
    }),
    defineField({
      name: "stats",
      title: "Stats",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "stat",
          title: "Stat",
          fields: [
            defineField({
              name: "value",
              title: "Value",
              type: "string",
            }),
            defineField({
              name: "label",
              title: "Label",
              type: "string",
            }),
          ],
          preview: {
            select: { title: "value", subtitle: "label" },
          },
        }),
      ],
    }),
    defineField({
      name: "usps",
      title: "Unique Selling Points",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "usp",
          title: "USP",
          fields: [
            defineField({
              name: "icon",
              title: "Icon",
              type: "string",
              description: "Enter the Lucide icon name, e.g. ShieldCheck, BadgeDollarSign",
            }),
            defineField({
              name: "title",
              title: "Title",
              type: "string",
            }),
            defineField({
              name: "description",
              title: "Description",
              type: "text",
            }),
          ],
          preview: {
            select: { title: "title", subtitle: "icon" },
          },
        }),
      ],
    }),
    defineField({
      name: "contactEmail",
      title: "Contact Email",
      type: "string",
    }),
    defineField({
      name: "contactPhone",
      title: "Contact Phone",
      type: "string",
    }),
    defineField({
      name: "officeAddress",
      title: "Office Address",
      type: "text",
    }),
    defineField({
      name: "operatingHours",
      title: "Operating Hours",
      type: "string",
    }),
    defineField({
      name: "socialLinks",
      title: "Social Links",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "socialLink",
          title: "Social Link",
          fields: [
            defineField({
              name: "platform",
              title: "Platform",
              type: "string",
              options: {
                list: [
                  { title: "Facebook", value: "Facebook" },
                  { title: "Instagram", value: "Instagram" },
                  { title: "YouTube", value: "YouTube" },
                  { title: "TripAdvisor", value: "TripAdvisor" },
                ],
              },
            }),
            defineField({
              name: "url",
              title: "URL",
              type: "url",
            }),
          ],
          preview: {
            select: { title: "platform", subtitle: "url" },
          },
        }),
      ],
    }),
    defineField({
      name: "ratingValue",
      title: "Rating Value",
      type: "number",
      description:
        "Average rating (e.g. 5.0). From TripAdvisor or Google Reviews. Leave empty to hide rating from search results.",
      validation: (Rule) => Rule.min(1).max(5).precision(1),
    }),
    defineField({
      name: "ratingCount",
      title: "Rating Count",
      type: "number",
      description: "Total number of ratings/reviews. Update when new reviews come in.",
      validation: (Rule) => Rule.min(0).integer(),
    }),
    defineField({
      name: "bestRating",
      title: "Best Rating",
      type: "number",
      description: "Maximum possible rating. Usually 5.",
      initialValue: 5,
      validation: (Rule) => Rule.min(1).max(10).integer(),
    }),
    defineField({
      name: "decisionShortcuts",
      title: "Decision Shortcuts",
      type: "array",
      description: "Shortcuts to help users make quick decisions on the homepage or landing pages.",
      of: [
        defineArrayMember({
          type: "object",
          name: "shortcut",
          title: "Shortcut",
          fields: [
            defineField({ name: "title", title: "Title", type: "string" }),
            defineField({ name: "subtitle", title: "Subtitle", type: "string" }),
            defineField({
              name: "targetLink",
              title: "Target Link",
              type: "string",
              description: "Internal path or external URL",
            }),
          ],
          preview: {
            select: { title: "title", subtitle: "subtitle" },
          },
        }),
      ],
    }),
  ],
  preview: {
    select: {
      language: "language",
    },
    prepare({ language }) {
      return {
        title: `Site Settings — ${language?.toUpperCase() || "EN"}`,
      }
    },
  },
})
