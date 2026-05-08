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

// Builds the details + translations pane for a single parent doc
function docDetailPane(
  S: any,
  parentType: string,
  singularTitle: string,
  childType: string,
  childRefField: string,
) {
  return (docId: string) =>
    S.list()
      .title(singularTitle)
      .items([
        S.listItem()
          .title(`${singularTitle} Details`)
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
      ])
}

// Flat parent+child list (blog, team, testimonials)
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
  const drillDown = docDetailPane(
    S,
    parentType,
    parentTitle.replace(/s$/, ""),
    childType,
    childRefField,
  )
  return S.listItem()
    .title(`${icon} ${parentTitle}`)
    .id(parentType)
    .child(S.documentTypeList(parentType).title(parentTitle).child(drillDown))
}

// Grouped product list — adds All + named buckets + Uncategorized
function groupedProductStructure(
  S: any,
  {
    parentType,
    parentTitle,
    icon,
    childType,
    childRefField,
    groupField,
    groups,
  }: {
    parentType: string
    parentTitle: string
    icon: string
    childType: string
    childRefField: string
    groupField: string
    groups: Array<{ title: string; value: string }>
  },
) {
  const singular = parentTitle.replace(/s$/, "")
  const drillDown = docDetailPane(S, parentType, singular, childType, childRefField)

  return S.listItem()
    .title(`${icon} ${parentTitle}`)
    .id(parentType)
    .child(
      S.list()
        .title(parentTitle)
        .items([
          S.listItem()
            .title(`All ${parentTitle}`)
            .id(`${parentType}-all`)
            .child(S.documentTypeList(parentType).title(`All ${parentTitle}`).child(drillDown)),
          S.divider(),
          ...groups.map(({ title, value }) =>
            S.listItem()
              .title(title)
              .id(`${parentType}-group-${value.replace(/\s+/g, "-").toLowerCase()}`)
              .child(
                S.documentList()
                  .title(title)
                  .schemaType(parentType)
                  .apiVersion("2024-01-01")
                  .filter(
                    `_type == "${parentType}" && ${groupField} == $groupValue && !(_id in path("drafts.**"))`,
                  )
                  .params({ groupValue: value })
                  .child(drillDown),
              ),
          ),
          S.listItem()
            .title("Uncategorized")
            .id(`${parentType}-group-uncategorized`)
            .child(
              S.documentList()
                .title("Uncategorized")
                .schemaType(parentType)
                .apiVersion("2024-01-01")
                .filter(
                  `_type == "${parentType}" && !defined(${groupField}) && !(_id in path("drafts.**"))`,
                )
                .child(drillDown),
            ),
        ]),
    )
}

const CRUISE_AREAS = [
  { title: "Ha Long Bay", value: "Ha Long Bay" },
  { title: "Lan Ha Bay", value: "Lan Ha Bay" },
  { title: "Bai Tu Long Bay", value: "Bai Tu Long Bay" },
  { title: "Mekong Delta", value: "Mekong Delta" },
]

const TOUR_TYPES = [
  { title: "Private", value: "private" },
  { title: "Group", value: "group" },
  { title: "Family", value: "family" },
  { title: "Luxury", value: "luxury" },
  { title: "Adventure", value: "adventure" },
  { title: "Cultural", value: "cultural" },
]

// Shared schema across workspaces
const sharedSchema = { types: schemaTypes }

// Shared structure used by both workspaces — each workspace gets its own
// instance of structureTool but they render identical sidebar trees.
// biome-ignore lint/suspicious/noExplicitAny: Sanity StructureBuilder types
const sharedStructure = (S: any) =>
  S.list()
    .title("Content")
    .items([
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
                    S.document().schemaType("siteSettings").documentId(`siteSettings-${lang.id}`),
                  ),
              ),
            ),
        ),
      S.divider(),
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
      groupedProductStructure(S, {
        parentType: "cruise",
        parentTitle: "Cruises",
        icon: "🚢",
        childType: "cruiseTranslation",
        childRefField: "cruise",
        groupField: "cruiseArea",
        groups: CRUISE_AREAS,
      }),
      groupedProductStructure(S, {
        parentType: "tour",
        parentTitle: "Tours",
        icon: "🗺️",
        childType: "tourTranslation",
        childRefField: "tour",
        groupField: "tourType",
        groups: TOUR_TYPES,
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
        .icon(() => "⭐")
        .id("externalReview")
        .child(S.documentTypeList("externalReview").title("External Reviews")),
      parentChildStructure(S, {
        parentType: "testimonial",
        parentTitle: "Testimonials",
        icon: "⭐",
        childType: "testimonialTranslation",
        childRefField: "testimonial",
      }),
    ])

const sharedPlugins = [
  structureTool({ structure: sharedStructure }),
  visionTool({ defaultApiVersion: "2024-01-01" }),
]

// Two-workspace setup so non-technical editors can pick which dataset to edit
// from the studio sidebar without redeploying. The runtime app still reads
// `NEXT_PUBLIC_SANITY_DATASET` (via src/sanity/env.ts) for what it serves
// publicly — workspaces only affect the Studio editor UI.
//
// Sanity requires unique `basePath`s per workspace, so we nest them under
// /studio. Visiting /studio renders a workspace picker; editors then land on
// either /studio/production (default for live editors) or /studio/staging.
// The Next.js route at src/app/studio/[[...tool]]/page.tsx already catches
// both via its catch-all segment.
//
// `dataset` import from env.ts is intentionally unused here: the studio
// always exposes both datasets regardless of build env.
void dataset

export default defineConfig([
  {
    name: "production",
    title: "🟢 Production (live site)",
    basePath: "/studio/production",
    projectId,
    dataset: "production",
    schema: sharedSchema,
    plugins: sharedPlugins,
  },
  {
    name: "staging",
    title: "🟡 Staging (QA / enrichment)",
    basePath: "/studio/staging",
    projectId,
    dataset: "staging",
    schema: sharedSchema,
    plugins: sharedPlugins,
  },
])
