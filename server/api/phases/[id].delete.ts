import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { projectPhases } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { loadRoute, settleRoute } from '../../utils/phases'

const paramsSchema = z.object({ id: z.string().uuid() })

/** Removes a phase and its milestones. If it was the current one, the next
 * unfinished phase becomes current. Returns the whole route. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a phase id')

  const db = useDatabase()
  const [phase] = await db
    .select()
    .from(projectPhases)
    .where(eq(projectPhases.id, params.data.id))
    .limit(1)
  if (!phase) throw Errors.notFound('Phase not found')

  await db.transaction(async (tx) => {
    await tx.delete(projectPhases).where(eq(projectPhases.id, phase.id))
    await settleRoute(tx, phase.clienteId)
  })
  return loadRoute(db, phase.clienteId)
})
