import { createClient } from "next-sanity"
import { projectId, dataset, apiVersion } from "../env"

export const isSanityConfigured = !!projectId

export const client = isSanityConfigured
  ? createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: true,
    })
  : null
