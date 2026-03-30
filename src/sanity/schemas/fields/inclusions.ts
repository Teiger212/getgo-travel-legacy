import { defineArrayMember, defineField } from "sanity"

export const inclusionFields = [
  defineField({
    name: "includes",
    title: "What's Included",
    type: "array",
    group: "content",
    of: [defineArrayMember({ type: "string" })],
  }),
  defineField({
    name: "excludes",
    title: "What's Not Included",
    type: "array",
    group: "content",
    of: [defineArrayMember({ type: "string" })],
  }),
]
