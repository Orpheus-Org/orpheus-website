import { z } from 'zod'

import { useDatabase } from '../../database'
import { defineApiHandler, Errors } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { loadReport } from '../../utils/reports'
import { validateQuery } from '../../utils/validation'

const querySchema = z.object({ clienteId: z.string().uuid().optional() })

/** One client's Reportes: indicators, the weekly chart, recommendations
 * (prototype `VISTAS.reportes`). A client reads its own. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const { clienteId: queryClienteId } = validateQuery(event, querySchema)
  const clienteId = queryClienteId ?? profile.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')
  requireClienteAccess(profile, clienteId)

  return loadReport(useDatabase(), clienteId)
})
