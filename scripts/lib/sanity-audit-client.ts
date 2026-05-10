/**
 * Shared Sanity client setup and GROQ queries for audit scripts.
 *
 * Extracts the duplicated pattern from audit-content-quality.ts,
 * audit-content-openai.ts, and apply-content-fixes.ts.
 */

import { createClient, type SanityClient } from "next-sanity"

// --- Types ---

export interface TranslationDoc {
  _id: string
  parentId: string
  parentSlug: string
  parentName: string
  parentDurationDays: number | null
  parentDurationNights: number | null
  name: string
  description: string | null
  hasFullDescription: boolean
  highlights: string[] | null
  includes: string[] | null
  excludes: string[] | null
  bookingFeatures: string[] | null
  cabinTypes: Array<{
    _key: string
    name: string
    amenities: string[] | null
    description: string | null
  }> | null
  itinerary: Array<{
    _key: string
    title: string | null
    description: string | null
  }> | null
}

// --- Client ---

export function createAuditClient(opts: { dataset?: string } = {}): SanityClient {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const token = process.env.SANITY_API_TOKEN
  if (!projectId) {
    console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID")
    process.exit(1)
  }
  return createClient({
    projectId,
    dataset: opts.dataset || process.env.NEXT_PUBLIC_SANITY_DATASET || "staging",
    apiVersion: "2024-01-01",
    token,
    useCdn: !token, // Direct API when write token is present
  })
}

// --- GROQ queries ---

const CRUISE_TRANSLATION_QUERY = `
  *[_type == "cruiseTranslation" && language == "en" && !(_id in path("drafts.**"))] {
    _id,
    "parentId": cruise->_id,
    "parentSlug": cruise->slug.current,
    "parentName": cruise->internalName,
    "parentDurationDays": cruise->durationDays,
    "parentDurationNights": cruise->durationNights,
    name,
    description,
    "hasFullDescription": defined(fullDescription) && length(fullDescription) > 0,
    highlights,
    includes,
    excludes,
    bookingFeatures,
    cabinTypes[]{ _key, name, amenities, description },
    itinerary[]{ _key, title, description, "activitiesCount": length(activities) }
  }
`

const TOUR_TRANSLATION_QUERY = `
  *[_type == "tourTranslation" && language == "en" && !(_id in path("drafts.**"))] {
    _id,
    "parentId": tour->_id,
    "parentSlug": tour->slug.current,
    "parentName": tour->internalName,
    "parentDurationDays": tour->durationDays,
    "parentDurationNights": tour->durationNights,
    name,
    description,
    "hasFullDescription": defined(fullDescription) && length(fullDescription) > 0,
    highlights,
    includes,
    excludes,
    "bookingFeatures": null,
    "cabinTypes": null,
    itinerary[]{ _key, title, description, "activitiesCount": length(activities) }
  }
`

export async function fetchCruiseTranslations(client: SanityClient): Promise<TranslationDoc[]> {
  return (await client.fetch<TranslationDoc[]>(CRUISE_TRANSLATION_QUERY)) ?? []
}

export async function fetchTourTranslations(client: SanityClient): Promise<TranslationDoc[]> {
  return (await client.fetch<TranslationDoc[]>(TOUR_TRANSLATION_QUERY)) ?? []
}

// --- Helpers ---

export function detectSource(id: string): string {
  if (id.includes("vietnamescape")) return "vietnamescape"
  if (id.includes("indochina")) return "indochina"
  if (id.startsWith("imported-")) return "imported"
  return "manual"
}
