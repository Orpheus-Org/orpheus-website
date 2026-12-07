import { desc, eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { activityLog } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { isClientVisibleEvent } from '../../utils/activity'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { validateQuery } from '../../utils/validation'

/** One client's own "Actividad reciente" feed (portal Inicio). Unlike `GET /api/activity`
 * (the team's cross-client feed), this only returns events the client is meant to see:
 * resolved approvals (always the client's own decision) and task/document events written
 * with `payload.visibleToClient === true`. Older rows without the flag stay team-only. */
const querySchema = z.object({ clienteId: z.string().uuid().optional() })
const SCAN_LIMIT = 100
const RESULT_LIMIT = 20

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const { clienteId: queryClienteId } = validateQuery(event, querySchema)

  const clienteId = queryClienteId ?? profile.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')
  requireClienteAccess(profile, clienteId)

  const rows = await useDatabase()
    .select({
      id: activityLog.id,
      eventType: activityLog.eventType,
      payload: activityLog.payload,
      createdAt: activityLog.createdAt,
    })
    .from(activityLog)
    .where(eq(activityLog.clienteId, clienteId))
    .orderBy(desc(activityLog.createdAt))
    .limit(SCAN_LIMIT)

  return rows.filter(isClientVisibleEvent).slice(0, RESULT_LIMIT)
})
