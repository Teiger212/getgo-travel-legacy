import { defineArrayMember, defineField } from "sanity"

export const mediaFields = [
  defineField({
    name: "mainImage",
    title: "Main Image",
    type: "image",
    group: "media",
    options: { hotspot: true },
    fields: [defineField({ name: "alt", type: "string", title: "Alternative Text" })],
  }),
  defineField({
    name: "gallery",
    title: "Gallery",
    type: "array",
    group: "media",
    of: [
      defineArrayMember({
        type: "image",
        options: { hotspot: true },
        fields: [defineField({ name: "alt", type: "string", title: "Alternative Text" })],
      }),
    ],
  }),
]
