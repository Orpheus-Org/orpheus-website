import { and, desc, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { changeRequests, clientBillingStatus, clientPlans } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { validateQuery } from '../../utils/validation'

const querySchema = z.object({ clienteId: z.string().uuid().optional() })

/**
 * One client's change requests, newest first, with what its form needs to know:
 * whether there is a membership to cancel, and whether the service has ended
 * (no further requests). The client reads its own.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const { clienteId: queryClienteId } = validateQuery(event, querySchema)
  const clienteId = queryClienteId ?? profile.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')
  requireClienteAccess(profile, clienteId)

  const db = useDatabase()
  const [requests, [membership], [status]] = await Promise.all([
    db
      .select()
      .from(changeRequests)
      .where(eq(changeRequests.clienteId, clienteId))
      .orderBy(desc(changeRequests.createdAt)),
    db
      .select({ id: clientPlans.id })
      .from(clientPlans)
      .where(
        and(
          eq(clientPlans.clienteId, clienteId),
          eq(clientPlans.type, 'membership'),
          isNull(clientPlans.endedAt)
        )
      )
      .limit(1),
    db
      .select({ canceledAt: clientBillingStatus.canceledAt })
      .from(clientBillingStatus)
      .where(eq(clientBillingStatus.clienteId, clienteId))
      .limit(1),
  ])
  return { requests, membership: !!membership, ended: !!status?.canceledAt }
})
