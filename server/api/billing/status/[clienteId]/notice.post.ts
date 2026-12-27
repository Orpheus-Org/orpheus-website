import { z } from 'zod'

import { BILLING_ROLES } from '../../../../../app/config/workspaceNav'
import { useDatabase } from '../../../../database'
import { defineApiHandler, Errors } from '../../../../lib'
import { requireProfile, requireTeamRole } from '../../../../utils/auth'
import { cancelService, loadStanding, sendFirstNotice } from '../../../../utils/collections'
import { validateBody } from '../../../../utils/validation'

const paramsSchema = z.object({ clienteId: z.string().uuid() })
const bodySchema = z.object({
  /** `first`: overdue notice + suspension. `second`: notice of cancellation. */
  kind: z.enum(['first', 'second']),
})

/**
 * Sends a collections notice. Each one is only accepted at its own step — the
 * first when an invoice is more than a month overdue, the second three weeks
 * after the first — so a notice (and the suspension or cancellation that comes
 * with it) cannot be sent early or twice.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...BILLING_ROLES)
  const params = paramsSchema.safeParse({ clienteId: getRouterParam(event, 'clienteId') })
  if (!params.success) throw Errors.badRequest('clienteId must be a client id')
  const { kind } = await validateBody(event, bodySchema)

  const db = useDatabase()
  const { clienteId } = params.data
  const { standing } = await loadStanding(db, clienteId)
  const expected = kind === 'first' ? 'aviso1' : 'aviso2'
  if (standing.stage !== expected)
    throw Errors.conflict(`This notice is not due: the client is at "${standing.stage}"`)

  const { entregado } =
    kind === 'first'
      ? await sendFirstNotice(db, clienteId, profile.userId)
      : await cancelService(db, clienteId, profile.userId, 'falta de pago')
  return { clienteId, kind, entregado }
})
