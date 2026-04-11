import { defineField, defineType } from "sanity"
import { sharedProductFields } from "./fields/product"

export default defineType({
  name: "cruise",
  title: "Cruise",
  type: "document",
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "media", title: "Media" },
  ],
  fields: [
    ...sharedProductFields("cruise"),
    defineField({
      name: "cruiseArea",
      title: "Cruise Area",
      type: "string",
      group: "details",
      description:
        "Specific embarkation area for the cruise. Covers bays (Ha Long / Lan Ha / Bai Tu Long) and the Mekong Delta. Neutral term avoids calling the Mekong a bay — it is a river delta. Used for display and the cruise-specific area filter.",
      options: {
        list: [
          { title: "Ha Long Bay", value: "Ha Long Bay" },
          { title: "Lan Ha Bay", value: "Lan Ha Bay" },
          { title: "Bai Tu Long Bay", value: "Bai Tu Long Bay" },
          { title: "Mekong Delta", value: "Mekong Delta" },
        ],
      },
    }),
    defineField({
      name: "launchYear",
      title: "Launch Year",
      type: "number",
      group: "details",
    }),
    defineField({
      name: "cabinCount",
      title: "Number of Cabins",
      type: "number",
      group: "details",
    }),
    defineField({
      name: "durationNights",
      title: "Duration (Nights)",
      type: "number",
      group: "details",
      description:
        "Number of overnight stays aboard the cruise. 0 = day trip. Used for cruise-specific display; filter/sort uses durationDays (shared).",
    }),
  ],
  preview: {
    select: {
      title: "internalName",
      subtitle: "slug.current",
      media: "mainImage",
    },
    prepare({ title, subtitle, media }) {
      return {
        title: title || "(untitled)",
        subtitle: subtitle ? `/${subtitle}` : "",
        media,
      }
    },
  },
})
