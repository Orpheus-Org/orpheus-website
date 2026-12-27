import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { profiles } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z.object({ teamRole: z.enum(TEAM_ROLES) })

/**
 * Changes what a team member can open. You cannot change your own role: that is
 * what keeps at least one person able to manage the team.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...TEAM_ADMIN_ROLES)

  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a team member id')
  if (params.data.id === profile.userId) throw Errors.forbidden('You cannot change your own role')
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [target] = await db.select().from(profiles).where(eq(profiles.id, params.data.id)).limit(1)
  if (!target || target.role !== 'equipo') throw Errors.notFound('Team member not found')

  const [updated] = await db
    .update(profiles)
    .set({ teamRole: body.teamRole })
    .where(eq(profiles.id, params.data.id))
    .returning({ id: profiles.id, teamRole: profiles.teamRole })
  return updated
})
