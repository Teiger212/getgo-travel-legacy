/**
 * Twenty CRM API client (server-side only).
 *
 * Gracefully degrades when TWENTY_CRM_URL or TWENTY_CRM_API_TOKEN are not set.
 * All errors are caught and returned as { ok: false } — never thrown.
 */

const CRM_TIMEOUT_MS = 5000

interface CrmName {
  firstName: string
  lastName: string
}

function parseName(fullName: string | undefined): CrmName {
  if (!fullName?.trim()) {
    return { firstName: "", lastName: "" }
  }
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "" }
  }
  const lastName = parts.pop() ?? ""
  return { firstName: parts.join(" "), lastName }
}

export interface CrmPersonInput {
  name?: string
  email?: string
  phone?: string
  source: "website_form" | "walk_in" | "whatsapp" | "zalo" | "phone" | "email"
  interest?: string
  travelDates?: string
  groupSize?: string
  note?: string
  // Attribution (website leads only)
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  landingPath?: string
  referrer?: string
}

export interface CrmResult {
  ok: boolean
  personId?: string
  error?: string
}

/**
 * Create a person record in Twenty CRM.
 *
 * Extra fields (source, interest, UTMs, etc.) are stored in the jobTitle field
 * as a structured key=value string until custom fields are configured in the
 * Twenty instance. Replace with actual custom field mapping once set up.
 *
 * TODO: migrate extra fields to Twenty custom fields once instance is configured.
 */
export async function createCrmPerson(input: CrmPersonInput): Promise<CrmResult> {
  const baseUrl = process.env.TWENTY_CRM_URL?.trim()
  const token = process.env.TWENTY_CRM_API_TOKEN?.trim()

  if (!baseUrl || !token) {
    return { ok: false, error: "crm_not_configured" }
  }

  const { firstName, lastName } = parseName(input.name)

  // Build a structured note string for extra fields until custom fields are set up
  const extraParts: string[] = [`source=${input.source}`]
  if (input.interest) extraParts.push(`interest=${input.interest}`)
  if (input.travelDates) extraParts.push(`travelDates=${input.travelDates}`)
  if (input.groupSize) extraParts.push(`groupSize=${input.groupSize}`)
  if (input.utmSource) extraParts.push(`utm_source=${input.utmSource}`)
  if (input.utmMedium) extraParts.push(`utm_medium=${input.utmMedium}`)
  if (input.utmCampaign) extraParts.push(`utm_campaign=${input.utmCampaign}`)
  if (input.landingPath) extraParts.push(`landingPath=${input.landingPath}`)
  if (input.referrer) extraParts.push(`referrer=${input.referrer}`)

  const body = {
    name: { firstName, lastName },
    emails: input.email ? { primaryEmail: input.email.trim() } : undefined,
    phones: input.phone ? { primaryPhone: input.phone.trim() } : undefined,
    city: "",
    // Temporary: store structured lead metadata in jobTitle until custom fields are configured
    jobTitle: extraParts.join(" | "),
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), CRM_TIMEOUT_MS)

  try {
    const response = await fetch(`${baseUrl}/api/objects/people`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    clearTimeout(timeout)

    if (!response.ok) {
      const text = await response.text().catch(() => "")
      console.error("[twenty-crm] person creation failed", {
        status: response.status,
        body: text.slice(0, 300),
      })
      return { ok: false, error: `http_${response.status}` }
    }

    const json = (await response.json()) as { id?: string }
    return { ok: true, personId: json.id }
  } catch (err) {
    clearTimeout(timeout)
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[twenty-crm] fetch error", { message: message.slice(0, 300) })
    return { ok: false, error: message }
  }
}
