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
  // Internal-only team tasks (tareas.visible === false in the mock) never reach a client.
  return profile.role === 'equipo' ? rows : rows.filter((task) => !task.internalOnly)
})
