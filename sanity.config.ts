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

// Content types still using per-locale documents (not yet migrated to parent+child)
// TODO: blogPost deferred for parent+child migration (see 260322-h7m CONTEXT.md)
const LOCALIZED_TYPES = [
  { type: "blogPost", title: "Blog Posts", icon: "📝" },
]

// Helper: create a parent+child drill-down structure for a given type
function parentChildStructure(
  S: any,
  { parentType, parentTitle, icon, childType, childRefField }: {
    parentType: string
    parentTitle: string
    icon: string
    childType: string
    childRefField: string
  },
) {
  return S.listItem()
    .title(`${icon} ${parentTitle}`)
    .id(parentType)
    .child(
      S.documentTypeList(parentType)
        .title(parentTitle)
        .child((docId: string) =>
          S.list()
            .title(parentTitle.replace(/s$/, ""))
            .items([
              S.listItem()
                .title(`${parentTitle.replace(/s$/, "")} Details`)
                .id(`${parentType}-details`)
                .child(S.document().schemaType(parentType).documentId(docId)),
              S.divider(),
              ...LANGUAGES.map((lang) =>
                S.listItem()
                  .title(`${lang.title} Translation`)
                  .id(`translation-${lang.id}`)
                  .child(
                    S.documentList()
                      .title(`Translation — ${lang.title}`)
                      .schemaType(childType)
                      .filter(`_type == "${childType}" && ${childRefField}._ref == $docId && language == $language`)
                      .params({ docId, language: lang.id })
                  )
              ),
            ])
        )
    )
}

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
            // Localized types still using per-locale docs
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
            // Parent+child types
            parentChildStructure(S, { parentType: "cruise", parentTitle: "Cruises", icon: "🚢", childType: "cruiseTranslation", childRefField: "cruise" }),
            parentChildStructure(S, { parentType: "tour", parentTitle: "Tours", icon: "🗺️", childType: "tourTranslation", childRefField: "tour" }),
            parentChildStructure(S, { parentType: "teamMember", parentTitle: "Team Members", icon: "👥", childType: "teamMemberTranslation", childRefField: "teamMember" }),
            parentChildStructure(S, { parentType: "testimonial", parentTitle: "Testimonials", icon: "⭐", childType: "testimonialTranslation", childRefField: "testimonial" }),
          ]),
    }),
    visionTool({ defaultApiVersion: "2024-01-01" }),
    viVNLocale(),
  ],
})
