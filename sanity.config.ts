"use client"

import { visionTool } from "@sanity/vision"
import { defineConfig } from "sanity"
import { structureTool } from "sanity/structure"
import { dataset, projectId } from "./src/sanity/env"
import { schemaTypes } from "./src/sanity/schemas/index"

const LANGUAGES = [
  { id: "en", title: "🇬🇧 English" },
  { id: "vi", title: "🇻🇳 Tiếng Việt" },
  { id: "zh", title: "🇨🇳 中文" },
  { id: "ko", title: "🇰🇷 한국어" },
  { id: "ja", title: "🇯🇵 日本語" },
]

// (All content types now use parent+child pattern — no more per-locale document types)

// Helper: create a parent+child drill-down structure for a given type
function parentChildStructure(
  S: any,
  {
    parentType,
    parentTitle,
    icon,
    childType,
    childRefField,
  }: {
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
                      .apiVersion("2024-01-01")
                      .filter(
                        `_type == "${childType}" && ${childRefField}._ref == $docId && language == $language`,
                      )
                      .params({ docId, language: lang.id }),
                  ),
              ),
            ]),
        ),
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
                            .documentId(`siteSettings-${lang.id}`),
                        ),
                    ),
                  ),
              ),
            S.divider(),
            // Parent+child types
            S.listItem()
              .title("✍️ Authors")
              .id("blogAuthor")
              .child(S.documentTypeList("blogAuthor").title("Authors")),
            parentChildStructure(S, {
              parentType: "blogPost",
              parentTitle: "Blog Posts",
              icon: "📝",
              childType: "blogPostTranslation",
              childRefField: "blogPost",
            }),
            parentChildStructure(S, {
              parentType: "cruise",
              parentTitle: "Cruises",
              icon: "🚢",
              childType: "cruiseTranslation",
              childRefField: "cruise",
            }),
            parentChildStructure(S, {
              parentType: "tour",
              parentTitle: "Tours",
              icon: "🗺️",
              childType: "tourTranslation",
              childRefField: "tour",
            }),
            parentChildStructure(S, {
              parentType: "teamMember",
              parentTitle: "Team Members",
              icon: "👥",
              childType: "teamMemberTranslation",
              childRefField: "teamMember",
            }),
            S.listItem()
              .title("External Reviews")
              .icon(() => "\u2B50")
              .id("externalReview")
              .child(S.documentTypeList("externalReview").title("External Reviews")),
            parentChildStructure(S, {
              parentType: "testimonial",
              parentTitle: "Testimonials",
              icon: "⭐",
              childType: "testimonialTranslation",
              childRefField: "testimonial",
            }),
          ]),
    }),
    visionTool({ defaultApiVersion: "2024-01-01" }),
  ],
})
