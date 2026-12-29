import { z } from 'zod'

import { SUPPORT_KINDS } from '../../../app/config/clientModules'
import { CLIENT_RESULTS_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { supportMessages } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { notifyTeam, sendNotice } from '../../lib/make'
import { logActivity } from '../../utils/activity'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { loadCliente } from '../../utils/collections'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  /** Which client's thread — required from the team, ignored from a client. */
  clienteId: z.string().uuid().optional(),
  body: z.string().trim().min(1).max(4000),
  /** A client's message says what it is; a team reply does not. */
  kind: z.enum(SUPPORT_KINDS).default('duda'),
})

/**
 * Writes one message to a client's Soporte thread: a client to its own, the
 * team to any. The other side is told through Make — the team that a client
 * wrote, the client that it has an answer — without the text of the message.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const body = await validateBody(event, bodySchema)

  const fromClient = profile.role === 'cliente'
  if (!fromClient) requireTeamRole(profile, ...CLIENT_RESULTS_ROLES)
  const clienteId = fromClient ? profile.clienteId : body.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')

  const db = useDatabase()
  const cliente = await loadCliente(db, clienteId)

  const [message] = await db
    .insert(supportMessages)
    .values({
      clienteId,
      author: fromClient ? 'cliente' : 'equipo',
      authorId: profile.userId,
      kind: fromClient ? body.kind : null,
      body: body.body,
    })
    .returning()

  await logActivity(db, {
    clienteId,
    actorId: profile.userId,
    eventType: 'support.message',
    payload: { from: fromClient ? 'cliente' : 'equipo', visibleToClient: !fromClient },
  })
  if (fromClient) {
    await notifyTeam('soporte.mensaje', cliente, { tipo: body.kind })
  } else {
    await sendNotice(db, {
      cliente,
      actorId: profile.userId,
      tipo: 'soporte.respuesta',
      asunto: 'Tienes una respuesta del equipo en Soporte',
    })
  }

  setResponseStatus(event, 201)
  return message
})
