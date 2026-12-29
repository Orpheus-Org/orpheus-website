import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { TASK_BOARD_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { profiles, taskPriority, taskStatus, tasks } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { logActivity } from '../../utils/activity'
import { requireClienteAccess, requireProfile, requireTeamRole } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z
  .object({
    status: z.enum(taskStatus.enumValues).optional(),
    /** The team member responsible, or `null` for nobody. */
    assignedTo: z.string().uuid().nullable().optional(),
    /** `YYYY-MM-DD` or a full timestamp; `null` clears it. */
    dueDate: z.coerce.date().nullable().optional(),
    priority: z.enum(taskPriority.enumValues).optional(),
    /** `true` hides a team task from the client. */
    internalOnly: z.boolean().optional(),
  })
  .refine((b) => Object.values(b).some((v) => v !== undefined), 'Nothing to change')

/** Mirrors the mock: client-owned tasks only ever toggle done/not-done — the
 * richer in-progress/in-review/blocked states are team-only. */
const CLIENT_TASK_STATUSES = new Set(['todo', 'done'])

/**
 * Changes a task.
 * - A client: only the status of its own tasks (done / not done).
 * - Any team member: a task's status.
 * - Team roles that work the task board: also who is responsible, the due date,
 *   the priority and whether the client sees it. On a client's own task only
 *   the due date and done / not done make sense, so only those are accepted.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a task id')
  const body = await validateBody(event, bodySchema)
  const { status, ...boardFields } = body
  const changesBoardFields = Object.values(boardFields).some((v) => v !== undefined)

  const db = useDatabase()
  const [task] = await db.select().from(tasks).where(eq(tasks.id, params.data.id)).limit(1)
  if (!task) throw Errors.notFound('Task not found')
  requireClienteAccess(profile, task.clienteId)

  if (profile.role === 'cliente') {
    // A client never sees an internal task, so it must not be able to tell one exists.
    if (task.internalOnly) throw Errors.notFound('Task not found')
    if (task.owner !== 'cliente') throw Errors.forbidden('Clients can only change their own tasks')
    if (changesBoardFields || !status || !CLIENT_TASK_STATUSES.has(status))
      throw Errors.forbidden('Clients can only mark a task done or reopen it')
  } else if (changesBoardFields) {
    requireTeamRole(profile, ...TASK_BOARD_ROLES)
  }

  if (task.owner === 'cliente') {
    if (status && !CLIENT_TASK_STATUSES.has(status))
      throw Errors.badRequest("A client's task is either done or not done")
    if (
      body.assignedTo !== undefined ||
      body.priority !== undefined ||
      body.internalOnly !== undefined
    )
      throw Errors.badRequest("Only the due date and status of a client's task can change")
  }

  if (body.assignedTo) {
    const [member] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(and(eq(profiles.id, body.assignedTo), eq(profiles.role, 'equipo')))
      .limit(1)
    if (!member) throw Errors.badRequest('assignedTo must be a team member')
  }

  const [updated] = await db.update(tasks).set(body).where(eq(tasks.id, task.id)).returning()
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
