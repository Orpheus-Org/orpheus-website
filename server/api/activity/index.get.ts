import { desc, eq } from 'drizzle-orm'

import { useDatabase } from '../../database'
import { activityLog, clientes } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'

/** Admin console's cross-client feed ("Clientes y proyectos" screen) — most
 * recent events across every client, newest first. */
const RECENT_LIMIT = 20

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)

  const db = useDatabase()
  return db
    .select({
      id: activityLog.id,
      clienteId: activityLog.clienteId,
      empresa: clientes.empresa,
      eventType: activityLog.eventType,
      payload: activityLog.payload,
      createdAt: activityLog.createdAt,
    })
    .from(activityLog)
    .innerJoin(clientes, eq(activityLog.clienteId, clientes.id))
    .orderBy(desc(activityLog.createdAt))
    .limit(RECENT_LIMIT)
})
