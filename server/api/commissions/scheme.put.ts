import { z } from 'zod'

import { COMMISSION_ADMIN_ROLES } from '../../../app/config/sales'
import { useDatabase } from '../../database'
import { commissionScheme } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { loadSales } from '../../utils/sales'
import { validateBody } from '../../utils/validation'

/** Half-point steps between 0 and 50, as the form offers. */
const pct = z
  .number()
  .min(0)
  .max(50)
  .refine((n) => Number.isInteger(n * 2), { message: 'Use steps of 0.5' })
const bodySchema = z.object({ mensual: pct, anual: pct })

/** Sets the seller's commission percentages. Dirección only; sales sees them. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...COMMISSION_ADMIN_ROLES)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const values = { ...body, updatedBy: profile.userId, updatedAt: new Date() }
  await db
    .insert(commissionScheme)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: commissionScheme.id, set: values })
  return loadSales(db)
})
