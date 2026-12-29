import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import {
  assignableRoles,
  canWriteDoc,
  DOC_KIND_IDS,
  DOC_STATES,
} from '../../../../app/config/docCatalog'
import { useDatabase } from '../../../database'
import { clientDocForms, profiles } from '../../../database/schema'
import { defineApiHandler, Errors } from '../../../lib'
import { requireProfile } from '../../../utils/auth'
import { loadClientDocs } from '../../../utils/docForms'
import { validateBody } from '../../../utils/validation'

const paramsSchema = z.object({ clienteId: z.string().uuid(), kind: z.enum(DOC_KIND_IDS) })
const bodySchema = z
  .object({
    estado: z.enum(DOC_STATES).optional(),
    /** A team member's id, or `null` to leave it with the role that prepares it. */
    assignedTo: z.string().uuid().nullable().optional(),
  })
  .refine((body) => body.estado !== undefined || body.assignedTo !== undefined, {
    message: 'Send estado or assignedTo',
  })

/**
 * Gives a client's document to someone or moves it to another state. Only the
 * roles that can be given that document may change it, and it can only be given
 * to one of them. Answers with the client's whole document list.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const params = paramsSchema.safeParse({
    clienteId: getRouterParam(event, 'clienteId'),
    kind: getRouterParam(event, 'kind'),
  })
  if (!params.success) throw Errors.badRequest('Unknown client id or document kind')
  const { clienteId, kind } = params.data
  if (!canWriteDoc(profile.teamRole, kind))
    throw Errors.forbidden('Your role does not prepare this document')
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const current = await loadClientDocs(db, clienteId)
  if (!current.docs.some((doc) => doc.kind === kind))
    throw Errors.notFound("This document is not part of the client's project")

  if (body.assignedTo) {
    const [assignee] = await db
      .select({ teamRole: profiles.teamRole })
      .from(profiles)
      .where(eq(profiles.id, body.assignedTo))
    if (!assignee?.teamRole || !assignableRoles(kind).includes(assignee.teamRole))
      throw Errors.validation('assignedTo: this person cannot be given this document')
  }

  const now = new Date()
  const changes = {
    ...(body.assignedTo !== undefined && { assignedTo: body.assignedTo }),
    ...(body.estado !== undefined && {
      estado: body.estado,
      stateAt: now,
      authorId: profile.userId,
    }),
    updatedAt: now,
  }
  const [existing] = await db
    .select({ id: clientDocForms.id })
    .from(clientDocForms)
    .where(and(eq(clientDocForms.clienteId, clienteId), eq(clientDocForms.kind, kind)))
  if (existing)
    await db.update(clientDocForms).set(changes).where(eq(clientDocForms.id, existing.id))
  else await db.insert(clientDocForms).values({ clienteId, kind, ...changes })

  return loadClientDocs(db, clienteId)
})
