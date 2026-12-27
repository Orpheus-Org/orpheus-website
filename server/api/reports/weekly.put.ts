import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { CLIENT_RESULTS_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { clientes, clientWeeklySeries } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { loadReport } from '../../utils/reports'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  titulo: z.string().trim().min(1).max(80),
  unidad: z.string().trim().max(30).default(''),
  /** One bar per entry, oldest first. A bar cannot be negative. No bars removes the chart. */
  datos: z
    .array(
      z.object({ etiqueta: z.string().trim().min(1).max(8), valor: z.number().finite().min(0) })
    )
    .max(26),
})

/** Sets a client's week-by-week chart (it has one). Answers with the whole report. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...CLIENT_RESULTS_ROLES)
  const { clienteId, ...chart } = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [cliente] = await db
    .select({ id: clientes.id })
    .from(clientes)
    .where(eq(clientes.id, clienteId))
    .limit(1)
  if (!cliente) throw Errors.notFound('Client not found')

  if (!chart.datos.length) {
    await db.delete(clientWeeklySeries).where(eq(clientWeeklySeries.clienteId, clienteId))
  } else {
    const values = { ...chart, updatedAt: new Date() }
    await db
      .insert(clientWeeklySeries)
      .values({ clienteId, ...values })
      .onConflictDoUpdate({ target: clientWeeklySeries.clienteId, set: values })
  }
  return loadReport(db, clienteId)
})
