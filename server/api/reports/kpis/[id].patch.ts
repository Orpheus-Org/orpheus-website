import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { CLIENT_RESULTS_ROLES } from '../../../../app/config/workspaceNav'
import { useDatabase } from '../../../database'
import { clientKpis } from '../../../database/schema'
import { defineApiHandler, Errors } from '../../../lib'
import { requireProfile, requireTeamRole } from '../../../utils/auth'
import { kpiSchema, loadReport } from '../../../utils/reports'
import { validateBody } from '../../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = kpiSchema
  .partial()
  .refine((b) => Object.values(b).some((v) => v !== undefined), { message: 'Nothing to change' })

/** Updates an indicator (this week's value, its trend). Answers with the whole report. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...CLIENT_RESULTS_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be an indicator id')
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [updated] = await db
    .update(clientKpis)
    .set({ ...body, ...(body.delta !== undefined ? { delta: body.delta || null } : {}) })
    .where(eq(clientKpis.id, params.data.id))
    .returning({ clienteId: clientKpis.clienteId })
  if (!updated) throw Errors.notFound('Indicator not found')
  return loadReport(db, updated.clienteId)
})
