/**
 * Idempotently create or update the Sanity → Next.js revalidation webhook.
 *
 * Why this exists: the webhook is attached to a specific dataset. When the
 * `production` dataset was deleted and recreated on 2026-05-27, the original
 * webhook (if any) was destroyed with it. This script reattaches one so
 * publishing in Sanity Studio invalidates the relevant Next.js cache tags
 * within seconds instead of waiting the 4-hour ISR fallback window.
 *
 * What it does:
 *   - Looks up project webhooks via the Sanity management API
 *   - If a webhook with name "next-revalidate-{dataset}" exists, updates it
 *   - Otherwise creates one
 *
 * Token permissions required:
 *   The SANITY_API_TOKEN used here must have admin or webhook-write grants
 *   (sanity.project.webhooks/{read,write}). The default content-write token
 *   that scripts use for patching docs does NOT have these grants — you'll
 *   need a separate Personal Access Token created with appropriate role at
 *   https://www.sanity.io/manage/project/{projectId}/api/tokens
 *
 * Configure via env:
 *   SANITY_WEBHOOK_TOKEN     personal access token with webhook write access
 *                            (falls back to SANITY_API_TOKEN, which usually
 *                            fails with 401 — kept as a convenience)
 *   NEXT_PUBLIC_SITE_URL     the base URL for the webhook target (defaults
 *                            to https://www.getgotravel.com.vn)
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/setup-sanity-revalidate-webhook.ts
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/setup-sanity-revalidate-webhook.ts --dataset staging
 *   pnpm exec dotenvx run -f .env.production -- pnpm exec tsx scripts/setup-sanity-revalidate-webhook.ts --dry-run
 *
 * If the API call fails with 401, the script prints the manual-setup details
 * so you can paste them into the Sanity dashboard:
 *   https://www.sanity.io/manage/project/{projectId}/api/webhooks
 */

const PROJECT_ID = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const SECRET = process.env.SANITY_REVALIDATE_SECRET
const TOKEN = process.env.SANITY_WEBHOOK_TOKEN || process.env.SANITY_API_TOKEN
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.getgotravel.com.vn"

if (!PROJECT_ID) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID")
  process.exit(1)
}
if (!SECRET) {
  console.error(
    "Missing SANITY_REVALIDATE_SECRET — this must match the secret your /api/revalidate route verifies",
  )
  process.exit(1)
}
if (!TOKEN) {
  console.error("Missing SANITY_WEBHOOK_TOKEN (or SANITY_API_TOKEN)")
  process.exit(1)
}

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "production"

const webhookName = `next-revalidate-${dataset}`
const webhookUrl = `${SITE_URL.replace(/\/$/, "")}/api/revalidate`

// Doc types the /api/revalidate route knows how to invalidate. Filtering here
// keeps the webhook from waking up the server on unrelated edits.
const TRACKED_TYPES = [
  "cruise",
  "cruiseTranslation",
  "tour",
  "tourTranslation",
  "blogPost",
  "blogPostTranslation",
  "guide",
  "guideTranslation",
  "teamMember",
  "teamMemberTranslation",
  "testimonial",
  "testimonialTranslation",
  "siteSettings",
  "faqEntry",
  "faqEntryTranslation",
]
const filter = `_type in [${TRACKED_TYPES.map((t) => `"${t}"`).join(", ")}]`

type Webhook = {
  id?: string
  name: string
  url: string
  type: "document"
  dataset: string
  filter: string
  apiVersion: string
  on: ("create" | "update" | "delete")[]
  httpMethod: "POST"
  headers?: Record<string, string>
  secret?: string
  projection?: string
  includeDrafts?: boolean
  isDisabledByUser?: boolean
}

const desiredConfig: Omit<Webhook, "id"> = {
  name: webhookName,
  url: webhookUrl,
  type: "document",
  dataset,
  filter,
  apiVersion: "v2021-06-07",
  on: ["create", "update", "delete"],
  httpMethod: "POST",
  // Project the document body the revalidate route expects — just the _type
  // (route only looks at _type to pick which tag to invalidate; full doc would
  // bloat payloads unnecessarily).
  projection: `{ _type, _id, "slug": slug.current }`,
  includeDrafts: false,
}

function manualSetupInstructions(reason: string): never {
  console.error()
  console.error(`Automated setup failed: ${reason}`)
  console.error()
  console.error("Set this up manually in the Sanity dashboard:")
  console.error(`  https://www.sanity.io/manage/project/${PROJECT_ID}/api/webhooks`)
  console.error()
  console.error("Webhook fields:")
  console.error(`  Name:        ${webhookName}`)
  console.error(`  Description: GROQ-powered webhook → Next.js revalidate (dataset ${dataset})`)
  console.error(`  URL:         ${webhookUrl}`)
  console.error(`  Dataset:     ${dataset}`)
  console.error(`  Trigger on:  Create, Update, Delete`)
  console.error(`  Filter:      ${filter}`)
  console.error(`  Projection:  ${desiredConfig.projection}`)
  console.error(`  HTTP method: POST`)
  console.error(`  API version: ${desiredConfig.apiVersion}`)
  console.error(`  Include drafts: no`)
  console.error()
  console.error("Secret (place in the dashboard's Secret field — matches SANITY_REVALIDATE_SECRET):")
  console.error(`  ${SECRET}`)
  console.error()
  console.error(
    "To get a token with webhook permissions: https://www.sanity.io/manage/project/" +
      PROJECT_ID +
      "/api/tokens → Add API token → Role: Administrator (or a custom role with sanity.project.webhooks/{read,write})",
  )
  process.exit(2)
}

const API_BASE = `https://api.sanity.io/v2021-10-04/hooks/projects/${PROJECT_ID}`

async function listWebhooks(): Promise<Webhook[]> {
  const res = await fetch(API_BASE, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  })
  if (res.status === 401 || res.status === 403) {
    const body = await res.text()
    manualSetupInstructions(`HTTP ${res.status} from list — token lacks webhook permissions. ${body.slice(0, 200)}`)
  }
  if (!res.ok) {
    manualSetupInstructions(`HTTP ${res.status} from list: ${await res.text()}`)
  }
  return (await res.json()) as Webhook[]
}

async function createWebhook(config: Omit<Webhook, "id">): Promise<Webhook> {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ ...config, secret: SECRET }),
  })
  if (!res.ok) {
    const body = await res.text()
    manualSetupInstructions(`HTTP ${res.status} from create: ${body.slice(0, 300)}`)
  }
  return (await res.json()) as Webhook
}

async function updateWebhook(id: string, config: Omit<Webhook, "id">): Promise<Webhook> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ ...config, secret: SECRET }),
  })
  if (!res.ok) {
    const body = await res.text()
    manualSetupInstructions(`HTTP ${res.status} from update: ${body.slice(0, 300)}`)
  }
  return (await res.json()) as Webhook
}

function configsMatch(existing: Webhook, desired: Omit<Webhook, "id">): boolean {
  if (existing.url !== desired.url) return false
  if (existing.dataset !== desired.dataset) return false
  if (existing.filter !== desired.filter) return false
  if (existing.projection !== desired.projection) return false
  if (existing.httpMethod !== desired.httpMethod) return false
  if (existing.apiVersion !== desired.apiVersion) return false
  const sortedExistingOn = [...(existing.on || [])].sort().join(",")
  const sortedDesiredOn = [...desired.on].sort().join(",")
  if (sortedExistingOn !== sortedDesiredOn) return false
  if (existing.includeDrafts !== desired.includeDrafts) return false
  return true
}

async function main() {
  console.log(`=== Sanity revalidate webhook setup ===`)
  console.log(`Project:  ${PROJECT_ID}`)
  console.log(`Dataset:  ${dataset}`)
  console.log(`URL:      ${webhookUrl}`)
  console.log(`Name:     ${webhookName}`)
  console.log(`Mode:     ${dryRun ? "DRY-RUN" : "EXECUTE"}`)
  console.log()

  const hooks = await listWebhooks()
  console.log(`Found ${hooks.length} existing webhook(s) on project`)
  const existing = hooks.find((h) => h.name === webhookName)

  if (existing) {
    console.log(`  → existing webhook with id ${existing.id} matches name`)
    if (configsMatch(existing, desiredConfig)) {
      console.log(`  → config already matches — nothing to do`)
      return
    }
    console.log(`  → config drifted — would update`)
    if (dryRun) return
    await updateWebhook(existing.id!, desiredConfig)
    console.log(`  → updated`)
    return
  }

  console.log(`  → no webhook named ${webhookName} — would create`)
  if (dryRun) return
  const created = await createWebhook(desiredConfig)
  console.log(`  → created with id ${created.id}`)
}

main().catch((err) => {
  console.error("FATAL:", err)
  process.exit(1)
})
