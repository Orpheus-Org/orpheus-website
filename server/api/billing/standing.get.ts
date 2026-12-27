import { z } from 'zod'

import { addDays, CANCEL_AFTER_NOTICE_DAYS, toDay } from '../../../app/utils/collections'
import { useDatabase } from '../../database'
import { defineApiHandler, Errors } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { loadStanding } from '../../utils/collections'
import { validateQuery } from '../../utils/validation'

const querySchema = z.object({ clienteId: z.string().uuid().optional() })

/**
 * Where one client's account stands, for the notice at the top of its portal
 * (prototype `avisoCliente`): an overdue payment, a suspension with the day the
 * service would be canceled, or a cancellation with the day access closes.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const { clienteId: queryClienteId } = validateQuery(event, querySchema)
  const clienteId = queryClienteId ?? profile.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')
  requireClienteAccess(profile, clienteId)

  const { status, overdue, standing } = await loadStanding(useDatabase(), clienteId)
  const oldest = overdue[0]?.invoice
  return {
    stage: standing.stage,
    overdue: oldest
      ? { folio: oldest.folio, concept: oldest.concept, dueDate: oldest.dueDate }
      : null,
    suspendedSince: status?.suspendedAt ? toDay(status.suspendedAt) : null,
    /** The day the service is canceled if a suspended client still has not paid. */
    cancelOn: status?.firstNoticeAt
      ? addDays(toDay(status.firstNoticeAt), CANCEL_AFTER_NOTICE_DAYS)
      : null,
    canceled: status?.canceledAt
      ? {
          at: toDay(status.canceledAt),
          reason: status.cancelReason,
          accessUntil: status.accessUntil ? toDay(status.accessUntil) : null,
          offboarded: !!status.offboardedAt,
        }
      : null,
  }
})
