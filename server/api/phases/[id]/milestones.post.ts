import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'

import { PROJECT_MANAGER_ROLES } from '../../../../app/config/workspaceNav'
import { useDatabase } from '../../../database'
import { projectMilestones, projectPhases } from '../../../database/schema'
import { defineApiHandler, Errors } from '../../../lib'
import { requireProfile, requireTeamRole } from '../../../utils/auth'
import { loadRoute } from '../../../utils/phases'
import { validateBody } from '../../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z.object({
  nombre: z.string().trim().min(1).max(160),
  fecha: z.string().date().nullish(),
})

/** Adds a milestone to the end of a phase. Returns the whole route. */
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

  const [{ next } = { next: 0 }] = await db
    .select({ next: sql<number>`coalesce(max(${projectMilestones.orden}) + 1, 0)::int` })
    .from(projectMilestones)
    .where(eq(projectMilestones.phaseId, phase.id))
  await db
    .insert(projectMilestones)
    .values({ phaseId: phase.id, nombre: body.nombre, fecha: body.fecha ?? null, orden: next })

  setResponseStatus(event, 201)
  return loadRoute(db, phase.clienteId)
})
