import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'

import { PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { projectPhases } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { logActivity } from '../../utils/activity'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { loadRoute, settleRoute } from '../../utils/phases'
import { validateBody } from '../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z
  .object({
    nombre: z.string().trim().min(1).max(80).optional(),
    /**
     * `actual`: the project is now at this phase (earlier ones finished, later
     * ones ahead). `hecha`: this phase and the earlier ones are finished, and the
     * next one, if any, becomes current.
     */
    estado: z.enum(['actual', 'hecha']).optional(),
  })
  .refine((b) => b.nombre !== undefined || b.estado !== undefined, 'Nothing to change')

/** Renames a phase or moves the project along its route. Returns the whole route. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a phase id')
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [phase] = await db
    .select()
    .from(projectPhases)
    .where(eq(projectPhases.id, params.data.id))
    .limit(1)
  if (!phase) throw Errors.notFound('Phase not found')

  const reached = await db.transaction(async (tx) => {
    if (body.nombre !== undefined)
      await tx
        .update(projectPhases)
        .set({ nombre: body.nombre })
        .where(eq(projectPhases.id, phase.id))
    if (!body.estado) return null

    const ordered = await tx
      .select({ id: projectPhases.id })
      .from(projectPhases)
      .where(eq(projectPhases.clienteId, phase.clienteId))
      .orderBy(asc(projectPhases.orden), asc(projectPhases.createdAt))
    const index = ordered.findIndex((p) => p.id === phase.id)
    return settleRoute(tx, phase.clienteId, body.estado === 'actual' ? index : index + 1)
  })

  if (reached)
    await logActivity(db, {
      clienteId: phase.clienteId,
      actorId: profile.userId,
      eventType: 'phase.reached',
      payload: {
        nombre: reached.id === phase.id ? (body.nombre ?? reached.nombre) : reached.nombre,
      },
    })

  return loadRoute(db, phase.clienteId)
})
