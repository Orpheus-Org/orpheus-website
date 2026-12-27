import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { moduleItems } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { parseModuleItem } from '../../utils/modules'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z
  .object({
    title: z.unknown().optional(),
    estado: z.unknown().optional(),
    payload: z.record(z.unknown()).optional(),
  })
  .strict()

/**
 * Changes a module row: a test's result, an automation's state or steps. The
 * change is laid over the stored row and the result must be a valid row of its
 * module, so a partial update cannot leave one half-formed.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a module row id')
  const body = bodySchema.safeParse(await readBody(event))
  if (!body.success) throw Errors.validation('Only title, estado and payload can change')

  const db = useDatabase()
  const [stored] = await db
    .select()
    .from(moduleItems)
    .where(eq(moduleItems.id, params.data.id))
    .limit(1)
  if (!stored) throw Errors.notFound('Module row not found')

  const next = parseModuleItem(stored.modulo, {
    title: body.data.title ?? stored.title,
    estado: body.data.estado ?? stored.estado,
    payload: { ...stored.payload, ...body.data.payload },
  })
  const [updated] = await db
    .update(moduleItems)
    .set(next)
    .where(eq(moduleItems.id, stored.id))
    .returning({
      id: moduleItems.id,
      title: moduleItems.title,
      estado: moduleItems.estado,
      payload: moduleItems.payload,
    })
  return updated
})
