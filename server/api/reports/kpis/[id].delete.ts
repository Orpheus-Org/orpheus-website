import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { CLIENT_RESULTS_ROLES } from '../../../../app/config/workspaceNav'
import { useDatabase } from '../../../database'
import { clientKpis } from '../../../database/schema'
import { defineApiHandler, Errors } from '../../../lib'
import { requireProfile, requireTeamRole } from '../../../utils/auth'
import { loadReport } from '../../../utils/reports'

const paramsSchema = z.object({ id: z.string().uuid() })

/** Removes an indicator. Answers with the whole report. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...CLIENT_RESULTS_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be an indicator id')

  const db = useDatabase()
  const [removed] = await db
    .delete(clientKpis)
    .where(eq(clientKpis.id, params.data.id))
    .returning({ clienteId: clientKpis.clienteId })
  if (!removed) throw Errors.notFound('Indicator not found')
  return loadReport(db, removed.clienteId)
})
