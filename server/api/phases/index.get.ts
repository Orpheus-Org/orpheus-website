import { z } from 'zod'

import { useDatabase } from '../../database'
import { defineApiHandler, Errors } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { loadRoute } from '../../utils/phases'
import { validateQuery } from '../../utils/validation'

const querySchema = z.object({ clienteId: z.string().uuid().optional() })

/** A client's project route: its phases in order, each with its milestones. The
 * client reads its own; the team reads any. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const { clienteId: queryClienteId } = validateQuery(event, querySchema)
  const clienteId = queryClienteId ?? profile.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')
  requireClienteAccess(profile, clienteId)

  return loadRoute(useDatabase(), clienteId)
})
