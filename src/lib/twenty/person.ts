/**
 * Twenty Person + Note operations used by the shortlist nurture flow.
 *
 * Public surface:
 *  - findPersonByEmail
 *  - getOrCreatePersonForShortlist  (race-safe via conflictingRecordId)
 *  - updatePersonShortlistState
 *  - clearPersonPendingResendEmail2Id
 *  - createShortlistNote
 *
 * leadSource / interest / contactChannels / name are set on CREATE only.
 * The shortlist nurture state fields (pendingResendEmail2Id,
 * lastShortlistIdempotencyKey, lastShortlistAt) are the only fields touched
 * on update — never clobber CRM history written by other flows.
 */

import { TwentyError, twentyGraphQL } from "./client"

export interface ShortlistPerson {
  id: string
  leadSource: string | null
  lastShortlistIdempotencyKey: string | null
  lastShortlistAt: string | null
  pendingResendEmail2Id: string | null
}

interface PeopleResponse {
  people: {
    edges: Array<{ node: ShortlistPerson }>
  }
}

const PERSON_FIELDS = `
  id
  leadSource
  lastShortlistIdempotencyKey
  lastShortlistAt
  pendingResendEmail2Id
`

const FIND_BY_EMAIL = `
  query FindPersonByEmail($email: String!) {
    people(filter: { emails: { primaryEmail: { eq: $email } } }, first: 1) {
      edges { node {${PERSON_FIELDS}} }
    }
  }
`

// Use the plural Relay-style query for both find variants — the singular
// `person()` form's exact shape varies across Twenty versions, but `people()`
// with a filter is verified by introspection and works for both lookups.
const FIND_BY_ID = `
  query FindPersonById($id: UUID!) {
    people(filter: { id: { eq: $id } }, first: 1) {
      edges { node {${PERSON_FIELDS}} }
    }
  }
`

const CREATE_PERSON = `
  mutation CreatePerson($data: PersonCreateInput!) {
    createPerson(data: $data, upsert: false) { id }
  }
`

const UPDATE_PERSON = `
  mutation UpdatePerson($id: UUID!, $data: PersonUpdateInput!) {
    updatePerson(id: $id, data: $data) { id }
  }
`

const CREATE_NOTE = `
  mutation CreateNote($data: NoteCreateInput!) {
    createNote(data: $data) { id }
  }
`

const CREATE_NOTE_TARGET = `
  mutation CreateNoteTarget($data: NoteTargetCreateInput!) {
    createNoteTarget(data: $data) { id }
  }
`

export async function findPersonByEmail(email: string): Promise<ShortlistPerson | null> {
  const data = await twentyGraphQL<PeopleResponse>(FIND_BY_EMAIL, {
    email: email.trim().toLowerCase(),
  })
  return data.people.edges[0]?.node ?? null
}

export async function findPersonById(id: string): Promise<ShortlistPerson | null> {
  const data = await twentyGraphQL<PeopleResponse>(FIND_BY_ID, { id })
  return data.people.edges[0]?.node ?? null
}

export interface ShortlistCreatePayload {
  email: string
  firstName?: string
  lastName?: string
}

/**
 * Race-safe upsert. Search by email first; if absent, attempt create. If the
 * create loses the race against a concurrent submission, Twenty surfaces the
 * winner's UUID in the BAD_USER_INPUT error — we resolve the prior Person
 * from that ID without a redundant query.
 */
export async function getOrCreatePersonForShortlist(
  payload: ShortlistCreatePayload,
): Promise<{ person: ShortlistPerson; isNew: boolean }> {
  const existing = await findPersonByEmail(payload.email)
  if (existing) return { person: existing, isNew: false }

  const data = {
    name: {
      firstName: payload.firstName ?? "",
      lastName: payload.lastName ?? "",
    },
    emails: { primaryEmail: payload.email.trim().toLowerCase() },
    leadSource: "SHORTLIST",
  }

  try {
    const result = await twentyGraphQL<{ createPerson: { id: string } }>(CREATE_PERSON, {
      data,
    })
    return {
      person: {
        id: result.createPerson.id,
        leadSource: "SHORTLIST",
        lastShortlistIdempotencyKey: null,
        lastShortlistAt: null,
        pendingResendEmail2Id: null,
      },
      isNew: true,
    }
  } catch (err) {
    if (err instanceof TwentyError && err.conflictingRecordId) {
      const prior = await findPersonById(err.conflictingRecordId)
      if (prior) return { person: prior, isNew: false }
    }
    throw err
  }
}

export interface ShortlistStateUpdate {
  pendingResendEmail2Id?: string | null
  lastShortlistIdempotencyKey?: string | null
  lastShortlistAt?: string | null
}

export async function updatePersonShortlistState(
  personId: string,
  state: ShortlistStateUpdate,
): Promise<void> {
  await twentyGraphQL<{ updatePerson: { id: string } }>(UPDATE_PERSON, {
    id: personId,
    data: state,
  })
}

/**
 * Clear the cancellation-relevant shortlist state. Mirrors the legacy "job
 * cancelled" semantics: pendingResendEmail2Id stops the in-flight Email 2,
 * and clearing lastShortlistIdempotencyKey lets a re-submission of the same
 * shortlist within the dedupe window go through (cancelled jobs used to be
 * excluded from the idempotency replay query). lastShortlistAt is preserved
 * for CRM analytics — it tracks when the user last engaged, regardless of
 * whether that engagement was later cancelled.
 */
export async function clearPersonShortlistCancellation(personId: string): Promise<void> {
  await updatePersonShortlistState(personId, {
    pendingResendEmail2Id: null,
    lastShortlistIdempotencyKey: null,
  })
}

export async function createShortlistNote(args: {
  personId: string
  title: string
  markdown: string
}): Promise<{ noteId: string }> {
  const note = await twentyGraphQL<{ createNote: { id: string } }>(CREATE_NOTE, {
    data: {
      title: args.title,
      bodyV2: { markdown: args.markdown },
    },
  })
  await twentyGraphQL<{ createNoteTarget: { id: string } }>(CREATE_NOTE_TARGET, {
    data: {
      noteId: note.createNote.id,
      targetPersonId: args.personId,
    },
  })
  return { noteId: note.createNote.id }
}
