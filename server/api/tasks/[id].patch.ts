import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { taskStatus, tasks } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { logActivity } from '../../utils/activity'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({ status: z.enum(taskStatus.enumValues) })

/** Mirrors the mock: client-owned tasks only ever toggle done/not-done — the
 * richer in-progress/in-review/blocked states are team-only. */
const CLIENT_ALLOWED_STATUSES = new Set(['todo', 'done'])

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw Errors.badRequest('Missing id')
  const { status } = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [task] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1)
  if (!task) throw Errors.notFound('Task not found')
  requireClienteAccess(profile, task.clienteId)

  if (profile.role === 'cliente' && !CLIENT_ALLOWED_STATUSES.has(status)) {
    throw Errors.forbidden('Clients can only mark a task done or reopen it')
  }

  const [updated] = await db.update(tasks).set({ status }).where(eq(tasks.id, id)).returning()
  if (!updated) throw Errors.notFound('Task not found')

  if (updated.status === 'done' && task.status !== 'done') {
    await logActivity(db, {
      clienteId: updated.clienteId,
      actorId: profile.userId,
      eventType: 'task.completed',
      // Only the client's own tasks show in its feed; team work stays in the team console.
      payload: { title: updated.title, visibleToClient: updated.owner === 'cliente' },
    })
  }

  return updated
})
