import { and, asc, eq, ne } from 'drizzle-orm'

import { useDatabase } from '../../database'
import { tasks } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'

/**
 * Cross-client tasks assigned to the caller, not done — powers the admin
 * console's "Mis tareas abiertas"/"Atrasadas" KPIs. Unlike `GET /api/tasks`,
 * this never takes a `clienteId`: that cross-client view is the entire point
 * of this endpoint. Postgres's default ASC ordering already sorts NULL
 * `dueDate`s last, so no special null-handling is needed.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)

  return useDatabase()
    .select()
    .from(tasks)
    .where(and(eq(tasks.assignedTo, profile.userId), ne(tasks.status, 'done')))
    .orderBy(asc(tasks.dueDate))
})
