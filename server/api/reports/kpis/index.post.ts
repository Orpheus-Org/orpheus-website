import { eq, max } from 'drizzle-orm'
import { z } from 'zod'

import { CLIENT_RESULTS_ROLES } from '../../../../app/config/workspaceNav'
import { useDatabase } from '../../../database'
import { clientes, clientKpis } from '../../../database/schema'
import { defineApiHandler, Errors } from '../../../lib'
import { requireProfile, requireTeamRole } from '../../../utils/auth'
import { kpiSchema, loadReport } from '../../../utils/reports'
import { validateBody } from '../../../utils/validation'

const bodySchema = kpiSchema.extend({ clienteId: z.string().uuid() })

/** Adds an indicator to a client's Reportes. Answers with the whole report. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...CLIENT_RESULTS_ROLES)
  const { clienteId, ...kpi } = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [cliente] = await db
    .select({ id: clientes.id })
    .from(clientes)
    .where(eq(clientes.id, clienteId))
    .limit(1)
  if (!cliente) throw Errors.notFound('Client not found')

  const [last] = await db
    .select({ orden: max(clientKpis.orden) })
    .from(clientKpis)
    .where(eq(clientKpis.clienteId, clienteId))
  await db
    .insert(clientKpis)
    .values({ clienteId, ...kpi, delta: kpi.delta || null, orden: (last?.orden ?? -1) + 1 })

  setResponseStatus(event, 201)
  return loadReport(db, clienteId)
})
