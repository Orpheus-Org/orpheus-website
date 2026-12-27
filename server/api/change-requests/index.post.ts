import { and, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { changeRequests, clientBillingStatus, clientPlans } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { sendNotice } from '../../lib/make'
import { logActivity } from '../../utils/activity'
import { requireProfile } from '../../utils/auth'
import { loadCliente } from '../../utils/collections'
import { validateBody } from '../../utils/validation'

const bodySchema = z
  .object({
    type: z.enum(['change', 'cancellation']),
    title: z.string().trim().min(1).max(160),
    detail: z.string().trim().max(2000).optional(),
  })
  // A membership is only ended through a request that says why.
  .refine((b) => b.type !== 'cancellation' || (b.detail?.length ?? 0) >= 10, {
    message: 'A cancellation needs its reason',
    path: ['detail'],
  })

/**
 * A client asks for a change of scope, or to end its membership. The request is
 * only recorded here: nothing changes until Dirección answers it.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  if (profile.role !== 'cliente' || !profile.clienteId)
    throw Errors.forbidden('Only a client can send a change request')
  const body = await validateBody(event, bodySchema)
  const clienteId = profile.clienteId

  const db = useDatabase()
  const [status] = await db
    .select({ canceledAt: clientBillingStatus.canceledAt })
    .from(clientBillingStatus)
    .where(eq(clientBillingStatus.clienteId, clienteId))
    .limit(1)
  if (status?.canceledAt) throw Errors.conflict('This service has already ended')

  if (body.type === 'cancellation') {
    const [membership] = await db
      .select({ id: clientPlans.id })
      .from(clientPlans)
      .where(
        and(
          eq(clientPlans.clienteId, clienteId),
          eq(clientPlans.type, 'membership'),
          isNull(clientPlans.endedAt)
        )
      )
      .limit(1)
    if (!membership) throw Errors.conflict('There is no active membership to cancel')
  }

  const [created] = await db
    .insert(changeRequests)
    .values({ clienteId, type: body.type, title: body.title, detail: body.detail || null })
    .returning()

  await logActivity(db, {
    clienteId,
    actorId: profile.userId,
    eventType: 'change.requested',
    payload: { title: body.title },
  })
  await sendNotice(db, {
    cliente: await loadCliente(db, clienteId),
    actorId: profile.userId,
    tipo: 'cambio.recibido',
    asunto: `Recibimos tu solicitud de cambio: ${body.title}`,
    extra: { tipo: body.type },
  })

  setResponseStatus(event, 201)
  return created
})
