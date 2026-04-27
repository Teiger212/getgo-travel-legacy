/**
 * One-off migration: copy in-flight Sanity nurtureJob state into Twenty Person
 * fields before the Vercel deploy that flips writes to Twenty. Without this,
 * customers who unsubscribe or trigger a list-update cancel during the gap
 * would have their cancellation silently no-op (the new code reads
 * pendingResendEmail2Id from Twenty, but the only copy lives in Sanity until
 * we run this).
 *
 * Idempotent: skips Persons that already have lastShortlistIdempotencyKey
 * set (already migrated or have a newer write from the deploy).
 *
 * Usage:
 *   pnpm exec tsx scripts/migrate-nurturejobs-to-twenty.ts --dry-run
 *   pnpm exec tsx scripts/migrate-nurturejobs-to-twenty.ts
 *
 * Env required: SANITY_API_TOKEN, NEXT_PUBLIC_SANITY_PROJECT_ID,
 * NEXT_PUBLIC_SANITY_DATASET, TWENTY_API_URL, TWENTY_API_TOKEN.
 */

import { groq } from "next-sanity"
import { findPersonByEmail, updatePersonShortlistState } from "@/lib/twenty/person"
import { client } from "@/sanity/lib/client"

interface NurtureJobRow {
  _id: string
  email: string
  status: string
  resendEmail2Id?: string
  idempotencyKey: string
  createdAt: string
}

const ACTIVE_JOBS_QUERY = groq`*[
  _type == "nurtureJob"
  && status in ["pending", "scheduled", "scheduled_partial"]
  && dateTime(createdAt) > dateTime(now()) - 60*60*24*7
] | order(createdAt desc) {
  _id,
  email,
  status,
  resendEmail2Id,
  idempotencyKey,
  createdAt
}`

async function main() {
  const dryRun = process.argv.includes("--dry-run")
  if (!client) {
    console.error("Sanity client not configured (missing project ID).")
    process.exit(1)
  }

  console.log(`[migrate] mode=${dryRun ? "dry-run" : "apply"}`)
  const jobs = await client.fetch<NurtureJobRow[]>(ACTIVE_JOBS_QUERY)
  console.log(`[migrate] found ${jobs.length} active nurtureJob(s)`)

  let migrated = 0
  let skipped = 0
  let missing = 0
  let failed = 0

  for (const job of jobs) {
    const email = job.email.trim().toLowerCase()
    let person: Awaited<ReturnType<typeof findPersonByEmail>> = null
    try {
      person = await findPersonByEmail(email)
    } catch (err) {
      const message = err instanceof Error ? err.message : "unknown"
      console.error(`[migrate] twenty lookup failed`, {
        jobId: job._id,
        email,
        message: message.slice(0, 200),
      })
      failed += 1
      continue
    }

    if (!person) {
      console.log(`[migrate] no Twenty Person for ${email} (job ${job._id}) — skipping`)
      missing += 1
      continue
    }

    if (person.lastShortlistIdempotencyKey) {
      console.log(
        `[migrate] ${email} already has lastShortlistIdempotencyKey — skipping (job ${job._id})`,
      )
      skipped += 1
      continue
    }

    const update = {
      pendingResendEmail2Id: job.resendEmail2Id ?? null,
      lastShortlistIdempotencyKey: job.idempotencyKey,
      lastShortlistAt: job.createdAt,
    }

    console.log(`[migrate] ${dryRun ? "WOULD UPDATE" : "UPDATE"} ${email} (person ${person.id})`, {
      jobId: job._id,
      status: job.status,
      pendingResendEmail2Id: update.pendingResendEmail2Id,
    })

    if (!dryRun) {
      try {
        await updatePersonShortlistState(person.id, update)
        migrated += 1
      } catch (err) {
        const message = err instanceof Error ? err.message : "unknown"
        console.error(`[migrate] update failed`, {
          jobId: job._id,
          email,
          personId: person.id,
          message: message.slice(0, 200),
        })
        failed += 1
      }
    }
  }

  console.log(`[migrate] done`, {
    total: jobs.length,
    migrated,
    skipped,
    missing,
    failed,
    dryRun,
  })

  if (failed > 0) process.exit(1)
}

main().catch((err) => {
  console.error("[migrate] fatal", err)
  process.exit(1)
})
