import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { projectMilestones, projectPhases } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { loadRoute } from '../../utils/phases'

const paramsSchema = z.object({ id: z.string().uuid() })

/** Removes a milestone. Returns the whole route. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a milestone id')

  const db = useDatabase()
  const [found] = await db
    .select({ id: projectMilestones.id, clienteId: projectPhases.clienteId })
    .from(projectMilestones)
    .innerJoin(projectPhases, eq(projectPhases.id, projectMilestones.phaseId))
    .where(eq(projectMilestones.id, params.data.id))
    .limit(1)
  if (!found) throw Errors.notFound('Milestone not found')

  await db.delete(projectMilestones).where(eq(projectMilestones.id, found.id))
  return loadRoute(db, found.clienteId)
})
