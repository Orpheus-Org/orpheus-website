import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { moduleItems } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'

const paramsSchema = z.object({ id: z.string().uuid() })

/** Removes a module row. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a module row id')

  const [removed] = await useDatabase()
    .delete(moduleItems)
    .where(eq(moduleItems.id, params.data.id))
    .returning({ id: moduleItems.id })
  if (!removed) throw Errors.notFound('Module row not found')
  return removed
})
