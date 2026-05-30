/**
 * Idempotently create or update the Sanity → Next.js revalidation webhook.
 *
 * Why this exists: when the `production` dataset was deleted and recreated on
 * 2026-05-27 to swap in the cleaned content, the URL on the surviving webhook
 * was still pointing at the auth-walled Vercel preview domain. Publish events
 * never reached /api/revalidate, so live-publish latency was the 4-hour ISR
 * fallback instead of the intended ~seconds.
 *
 * What it does:
 *   - Lists project webhooks via the Sanity management API
 *   - Picks the existing /api/revalidate webhook by URL match, or creates one
 *   - Aligns URL, dataset, filter, projection, on, secret to the desired values
 *   - Re-runs are no-ops once the config matches
 *
 * Auth:
 *   Runs under `sanity exec --with-user-token`, which forwards your CLI login
 *   to the script. No admin API token to create or manage separately — your
 *   Sanity account's admin grant on the project does the work.
 *
 * Run:
 *   pnpm exec dotenvx run -f .env.production -- \
 *     pnpm exec sanity exec --with-user-token scripts/setup-sanity-revalidate-webhook.mjs
 *
 * Optional flags (pass after `--` to forward through):
 *   --dataset staging   target dataset (default: production)
 *   --dry-run           print intent without writing
 */

import { getCliClient } from "sanity/cli"

const client = getCliClient()
const config = client.config()
const projectId = config.projectId
const token = config.token
if (!projectId) throw new Error("getCliClient() returned no projectId — run with dotenvx so NEXT_PUBLIC_SANITY_PROJECT_ID is set")
if (!token) throw new Error("getCliClient() returned no token — run with `sanity exec --with-user-token`")

const secret = process.env.SANITY_REVALIDATE_SECRET
if (!secret) throw new Error("SANITY_REVALIDATE_SECRET not set — load it via dotenvx -f .env.production")

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.getgotravel.com.vn").replace(/\/$/, "")

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "production"

// Doc types the /api/revalidate route knows how to invalidate. Filtering at
// the source keeps unrelated edits (asset metadata, system docs) from waking
// up the route.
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

const desiredUrl = `${siteUrl}/api/revalidate`
// Sanity's management API for GROQ-powered webhooks nests on/filter/projection
// inside a `rule` object — the top-level filter/projection fields the LIST
// endpoint exposes are legacy and not accepted on PATCH/POST.
const desired = {
  name: `next-revalidate-${dataset}`,
  description: `GROQ webhook → Next.js revalidateTag for dataset ${dataset}`,
  type: "document",
  dataset,
  url: desiredUrl,
  rule: {
    on: ["create", "update", "delete"],
    filter,
    projection: "{ _type, _id, \"slug\": slug.current }",
  },
  httpMethod: "POST",
  apiVersion: "v2021-06-07",
  includeDrafts: false,
  secret,
}

const apiBase = `https://api.sanity.io/v2021-10-04/hooks/projects/${projectId}`

async function listHooks() {
  const res = await fetch(apiBase, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`list webhooks failed: HTTP ${res.status} ${body.slice(0, 200)}`)
  }
  return await res.json()
}

async function createHook(payload) {
  const res = await fetch(apiBase, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`create failed: HTTP ${res.status} ${body.slice(0, 300)}`)
  }
  return await res.json()
}

async function updateHook(id, payload) {
  // Sanity's management API uses PATCH for partial updates on webhook resources.
  // `type` is set at creation only and can't appear on PATCH bodies.
  const { type: _omitType, ...patchPayload } = payload
  void _omitType
  const res = await fetch(`${apiBase}/${id}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(patchPayload),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`update failed: HTTP ${res.status} ${body.slice(0, 300)}`)
  }
  return await res.json()
}

function configsMatch(existing, want) {
  if (existing.url !== want.url) return false
  if (existing.dataset !== want.dataset) return false
  if (existing.httpMethod !== want.httpMethod) return false
  if (existing.apiVersion !== want.apiVersion) return false
  if (existing.includeDrafts !== want.includeDrafts) return false
  const existingRule = existing.rule || {}
  if ((existingRule.filter || null) !== (want.rule.filter || null)) return false
  if ((existingRule.projection || null) !== (want.rule.projection || null)) return false
  const a = [...(existingRule.on || existing.on || [])].sort().join(",")
  const b = [...want.rule.on].sort().join(",")
  if (a !== b) return false
  return true
}

console.log(`=== Sanity revalidate webhook setup ===`)
console.log(`Project: ${projectId}`)
console.log(`Dataset: ${dataset}`)
console.log(`URL:     ${desiredUrl}`)
console.log(`Name:    ${desired.name}`)
console.log(`Mode:    ${dryRun ? "DRY-RUN" : "EXECUTE"}`)
console.log()

const hooks = await listHooks()
console.log(`Found ${hooks.length} existing webhook(s) on project`)
for (const h of hooks) console.log(`  - "${h.name}" → ${h.url} (dataset=${h.dataset})`)
console.log()

// Match by URL path — if any existing hook already targets /api/revalidate
// it's the one we own, regardless of the name it was given previously.
const existing = hooks.find((h) => h.url && h.url.includes("/api/revalidate"))

if (existing) {
  console.log(`Reusing existing webhook id=${existing.id} (name was "${existing.name}", url was ${existing.url})`)
  if (configsMatch(existing, desired)) {
    console.log("Config already matches — no changes needed.")
    process.exit(0)
  }
  console.log("Config has drifted — updating to:")
  console.log(`  name:    ${desired.name}`)
  console.log(`  url:     ${desired.url}`)
  console.log(`  dataset: ${desired.dataset}`)
  console.log(`  filter:  ${desired.rule.filter}`)
  console.log(`  on:      ${desired.rule.on.join(", ")}`)
  if (dryRun) process.exit(0)
  const updated = await updateHook(existing.id, desired)
  console.log(`\nUpdated webhook id=${updated.id}`)
  process.exit(0)
}

console.log("No existing /api/revalidate webhook — creating a new one.")
if (dryRun) process.exit(0)
const created = await createHook(desired)
console.log(`\nCreated webhook id=${created.id}`)
