import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { BILLING_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { changeRequests } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { sendNotice } from '../../lib/make'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { cancelService, loadCliente } from '../../utils/collections'
import { validateBody } from '../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z.object({ decision: z.enum(['approve', 'reject']) })

/** What the client is told, by request type and decision (prototype `accCobranza`). */
const RESPONSES = {
  change: { approve: 'aprobado', reject: 'fuera de alcance, te enviamos cotización' },
  cancellation: {
    approve: 'cancelación confirmada',
    reject: 'te contactamos para platicarlo',
  },
} as const

/**
 * Dirección answers a change request, once. Approving a cancellation is what
 * ends the service (access stays open a month; the closing hand-over starts).
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...BILLING_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a change request id')
  const { decision } = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [request] = await db
    .select()
    .from(changeRequests)
    .where(eq(changeRequests.id, params.data.id))
    .limit(1)
  if (!request) throw Errors.notFound('Change request not found')
  if (request.status !== 'submitted') throw Errors.conflict('This request was already answered')

  const [updated] = await db
    .update(changeRequests)
    .set({
      status: decision === 'approve' ? 'approved' : 'rejected',
      response: RESPONSES[request.type][decision],
    })
    .where(eq(changeRequests.id, request.id))
    .returning()

  if (decision === 'approve' && request.type === 'cancellation') {
    await cancelService(
      db,
      request.clienteId,
      profile.userId,
      'solicitud del cliente',
      request.detail
    )
  } else {
    await sendNotice(db, {
      cliente: await loadCliente(db, request.clienteId),
      actorId: profile.userId,
      tipo: decision === 'approve' ? 'cambio.aprobado' : 'cambio.respuesta',
      asunto:
        decision === 'approve'
          ? `Tu solicitud de cambio fue aprobada: ${request.title}`
          : `Respuesta a tu solicitud: ${request.title}`,
    })
  }
  return updated
})
