/**
 * Prints a JSON Schema for an n8n webhook payload to stdout. Use the output
 * to wire runtime validation in an n8n Code node (or any JSON-Schema-aware
 * validator) on the VPS side, so the BE catches drift before Twenty does.
 *
 * Usage:
 *   pnpm exec tsx scripts/print-n8n-schema.ts walk-in
 *   pnpm exec tsx scripts/print-n8n-schema.ts walk-in > /tmp/walkin.schema.json
 *
 * Add a new schema:
 *   1. Define it as a zod schema in `src/lib/n8n-contracts.ts`
 *   2. Add it to the SCHEMAS map below
 */

import { z } from "zod"
import { walkinWebhookPayloadSchema } from "@/lib/n8n-contracts"

const SCHEMAS = {
  "walk-in": walkinWebhookPayloadSchema,
} as const

type SchemaKey = keyof typeof SCHEMAS

function main() {
  const which = process.argv[2] as SchemaKey | undefined
  if (!which || !(which in SCHEMAS)) {
    console.error(
      `Usage: pnpm exec tsx scripts/print-n8n-schema.ts <${Object.keys(SCHEMAS).join("|")}>`,
    )
    process.exit(1)
  }
  // zod v4 ships native JSON Schema export — no third-party dep needed.
  const json = z.toJSONSchema(SCHEMAS[which])
  console.log(JSON.stringify(json, null, 2))
}

main()
