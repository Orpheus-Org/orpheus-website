import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { tasks } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { validateQuery } from '../../utils/validation'

const querySchema = z.object({ clienteId: z.string().uuid().optional() })

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const { clienteId: queryClienteId } = validateQuery(event, querySchema)

  const clienteId = queryClienteId ?? profile.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')
  requireClienteAccess(profile, clienteId)

  const rows = await useDatabase().select().from(tasks).where(eq(tasks.clienteId, clienteId))
  if (profile.role === 'equipo') return rows
  // A client sees its own tasks in full. Team tasks reach it only as an anonymous progress
  // signal (no title, detail, assignee, priority or internal workflow state), so the portal
  // can show overall progress without exposing how the team organizes its work.
  // Internal-only team tasks (tareas.visible === false in the mock) never reach a client.
  return rows
    .filter((task) => !task.internalOnly)
    .map((task) =>
      task.owner === 'cliente'
        ? task
        : {
            id: task.id,
            clienteId: task.clienteId,
            owner: task.owner,
            title: '',
            detail: null,
            reason: null,
            points: 0,
            dueDate: null,
            linea: null,
            assignedTo: null,
            status: task.status === 'done' ? ('done' as const) : ('in_progress' as const),
            priority: 'medium' as const,
            internalOnly: false,
            createdAt: task.createdAt,
          }
    )
})
