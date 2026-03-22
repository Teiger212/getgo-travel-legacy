"use client"

import { defineConfig } from "sanity"
import { structureTool } from "sanity/structure"
import { visionTool } from "@sanity/vision"
import { viVNLocale } from "@sanity/locale-vi-vn"
import { schemaTypes } from "./src/sanity/schemas/index"
import { projectId, dataset } from "./src/sanity/env"

const LANGUAGES = [
  { id: "en", title: "🇬🇧 English" },
  { id: "vi", title: "🇻🇳 Tiếng Việt" },
  { id: "zh", title: "🇨🇳 中文" },
  { id: "ko", title: "🇰🇷 한국어" },
  { id: "ja", title: "🇯🇵 日本語" },
]

// Content types that have the language field
const LOCALIZED_TYPES = [
  { type: "cruise", title: "Cruises", icon: "🚢" },
  { type: "blogPost", title: "Blog Posts", icon: "📝" },
  { type: "teamMember", title: "Team Members", icon: "👥" },
  { type: "testimonial", title: "Testimonials", icon: "⭐" },
  { type: "destinationHighlight", title: "Destination Highlights", icon: "🏔️" },
  { type: "seasonalCard", title: "Seasonal Cards", icon: "🗓️" },
]

export default defineConfig({
  basePath: "/studio",
  projectId,
  dataset,
  schema: {
    types: schemaTypes,
  },
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Content")
          .items([
            // Site Settings — one document per language
            S.listItem()
              .title("⚙️ Site Settings")
              .id("siteSettings")
              .child(
                S.list()
                  .title("Site Settings by Language")
                  .items(
                    LANGUAGES.map((lang) =>
                      S.listItem()
                        .title(lang.title)
                        .id(`siteSettings-${lang.id}`)
                        .child(
                          S.document()
                            .schemaType("siteSettings")
                            .documentId(`siteSettings-${lang.id}`)
                        )
                    )
                  )
              ),
            S.divider(),
            // Each content type → subfolders by language
            ...LOCALIZED_TYPES.map(({ type, title, icon }) =>
              S.listItem()
                .title(`${icon} ${title}`)
                .id(type)
                .child(
                  S.list()
                    .title(`${title} by Language`)
                    .items(
                      LANGUAGES.map((lang) =>
                        S.listItem()
                          .title(lang.title)
                          .id(`${type}-${lang.id}`)
                          .child(
                            S.documentList()
                              .title(`${title} — ${lang.title}`)
                              .schemaType(type)
                              .filter('_type == $type && language == $language')
                              .params({ type, language: lang.id })
                          )
                      )
                    )
                )
            ),
            // Tours — parent/child structure (structural fields on parent, translations as children)
            S.listItem()
              .title("🗺️ Tours")
              .id("tours")
              .child(
                S.documentTypeList("tour")
                  .title("Tours")
                  .child((tourId) =>
                    S.list()
                      .title("Tour")
                      .items([
                        S.listItem()
                          .title("Tour Details")
                          .id("tour-details")
                          .child(S.document().schemaType("tour").documentId(tourId)),
                        S.divider(),
                        ...LANGUAGES.map((lang) =>
                          S.listItem()
                            .title(`${lang.title} Translation`)
                            .id(`translation-${lang.id}`)
                            .child(
                              S.documentList()
                                .title(`Translation — ${lang.title}`)
                                .schemaType("tourTranslation")
                                .filter('_type == "tourTranslation" && tour._ref == $tourId && language == $language')
                                .params({ tourId, language: lang.id })
                            )
                        ),
                      ])
                  )
              ),
          ]),
    }),
    visionTool({ defaultApiVersion: "2024-01-01" }),
    viVNLocale(),
  ],
})
