import { z } from 'zod'

import { BILLING_ROLES } from '../../../../../app/config/workspaceNav'
import { useDatabase } from '../../../../database'
import { defineApiHandler, Errors } from '../../../../lib'
import { requireProfile, requireTeamRole } from '../../../../utils/auth'
import { registerPayment } from '../../../../utils/collections'

const paramsSchema = z.object({ id: z.string().uuid() })

/**
 * Registers a payment received outside Stripe for an open invoice. If that
 * clears a suspended client's last overdue invoice, its activities resume.
 *
 * `invoices` mirrors Stripe: an invoice still open there is set back to open by
 * its next Stripe event, so a payment registered here should also be recorded
 * in Stripe ("paid out of band").
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...BILLING_ROLES)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be an invoice id')

  return registerPayment(useDatabase(), params.data.id, profile.userId)
})
