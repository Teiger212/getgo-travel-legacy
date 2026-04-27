/**
 * Thin GraphQL client for Twenty CRM.
 *
 * Surface intentionally narrow: one `twentyGraphQL` helper that POSTs a
 * query/mutation to Twenty's `/graphql` endpoint, throws on transport or
 * GraphQL errors, and exposes the conflicting-record UUID embedded in
 * Twenty's BAD_USER_INPUT response so callers can resolve email-collision
 * races without a follow-up search.
 */

const DEFAULT_TIMEOUT_MS = 8000

export class TwentyError extends Error {
  readonly status: number
  readonly graphqlErrors: TwentyGraphQLError[]
  /**
   * Twenty embeds the existing record's UUID in BAD_USER_INPUT errors when a
   * unique-constraint conflict occurs (e.g. duplicate email on createPerson).
   * Surface it so callers don't need a redundant search round-trip.
   */
  readonly conflictingRecordId: string | null

  constructor(args: {
    message: string
    status: number
    graphqlErrors?: TwentyGraphQLError[]
    conflictingRecordId?: string | null
  }) {
    super(args.message)
    this.name = "TwentyError"
    this.status = args.status
    this.graphqlErrors = args.graphqlErrors ?? []
    this.conflictingRecordId = args.conflictingRecordId ?? null
  }
}

export interface TwentyGraphQLError {
  message: string
  extensions?: {
    code?: string
    conflictingRecordId?: string
    conflictingObjectNameSingular?: string
    userFriendlyMessage?: string
    [k: string]: unknown
  }
}

interface TwentyGraphQLResponse<T> {
  data?: T | null
  errors?: TwentyGraphQLError[]
}

function getEndpoint(): string {
  const url = process.env.TWENTY_API_URL?.trim()
  if (!url) throw new TwentyError({ message: "TWENTY_API_URL not set", status: 0 })
  return `${url.replace(/\/+$/, "")}/graphql`
}

function getToken(): string {
  const token = process.env.TWENTY_API_TOKEN?.trim()
  if (!token) throw new TwentyError({ message: "TWENTY_API_TOKEN not set", status: 0 })
  return token
}

function extractConflictId(errors: TwentyGraphQLError[]): string | null {
  for (const e of errors) {
    const id = e.extensions?.conflictingRecordId
    if (typeof id === "string" && id.length > 0) return id
  }
  return null
}

export async function twentyGraphQL<T>(
  query: string,
  variables?: Record<string, unknown>,
  options?: { timeoutMs?: number },
): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? DEFAULT_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetch(getEndpoint(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "fetch_failed"
    throw new TwentyError({ message: `twenty_fetch_failed:${message}`, status: 0 })
  } finally {
    clearTimeout(timeout)
  }

  let payload: TwentyGraphQLResponse<T>
  try {
    payload = (await response.json()) as TwentyGraphQLResponse<T>
  } catch {
    throw new TwentyError({
      message: `twenty_invalid_json:${response.status}`,
      status: response.status,
    })
  }

  if (payload.errors && payload.errors.length > 0) {
    throw new TwentyError({
      message: payload.errors[0]?.message ?? "twenty_graphql_error",
      status: response.status,
      graphqlErrors: payload.errors,
      conflictingRecordId: extractConflictId(payload.errors),
    })
  }

  if (!response.ok) {
    throw new TwentyError({
      message: `twenty_http_${response.status}`,
      status: response.status,
    })
  }

  if (payload.data == null) {
    throw new TwentyError({
      message: "twenty_empty_data",
      status: response.status,
    })
  }

  return payload.data
}
