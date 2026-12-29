import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { projectMilestones, projectPhases } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { logActivity } from '../../utils/activity'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { loadRoute } from '../../utils/phases'
import { validateBody } from '../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z
  .object({
    nombre: z.string().trim().min(1).max(160).optional(),
    done: z.boolean().optional(),
    /** `YYYY-MM-DD`, or `null` to clear it. */
    fecha: z.string().date().nullable().optional(),
  })
  .refine((b) => Object.values(b).some((v) => v !== undefined), 'Nothing to change')

/** Renames, dates, or ticks a milestone. Returns the whole route. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a milestone id')
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [found] = await db
    .select({ milestone: projectMilestones, clienteId: projectPhases.clienteId })
    .from(projectMilestones)
    .innerJoin(projectPhases, eq(projectPhases.id, projectMilestones.phaseId))
    .where(eq(projectMilestones.id, params.data.id))
    .limit(1)
  if (!found) throw Errors.notFound('Milestone not found')

  const [updated] = await db
    .update(projectMilestones)
    .set(body)
    .where(eq(projectMilestones.id, found.milestone.id))
    .returning()

  if (body.done === true && !found.milestone.done)
    await logActivity(db, {
      clienteId: found.clienteId,
      actorId: profile.userId,
      eventType: 'milestone.completed',
      payload: { nombre: updated!.nombre },
    })

  return loadRoute(db, found.clienteId)
})
