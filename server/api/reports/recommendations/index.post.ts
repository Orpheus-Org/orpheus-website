import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { CLIENT_RESULTS_ROLES } from '../../../../app/config/workspaceNav'
import { useDatabase } from '../../../database'
import { clientes, clientRecommendations } from '../../../database/schema'
import { defineApiHandler, Errors } from '../../../lib'
import { requireProfile, requireTeamRole } from '../../../utils/auth'
import { loadReport } from '../../../utils/reports'
import { validateBody } from '../../../utils/validation'

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  body: z.string().trim().min(1).max(400),
})

/** Adds a recommendation to a client's Reportes. Answers with the whole report. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...CLIENT_RESULTS_ROLES)
  const { clienteId, body } = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [cliente] = await db
    .select({ id: clientes.id })
    .from(clientes)
    .where(eq(clientes.id, clienteId))
    .limit(1)
  if (!cliente) throw Errors.notFound('Client not found')

  await db.insert(clientRecommendations).values({ clienteId, body })
  setResponseStatus(event, 201)
  return loadReport(db, clienteId)
})
