import { eq } from 'drizzle-orm'
import { z } from 'zod'

import {
  CATALOG_CODES,
  LEAD_INTERESTS,
  LEAD_PAYMENTS,
  LEAD_STAGES,
} from '../../../app/config/sales'
import { useDatabase } from '../../database'
import { leads } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { loadLead, loadSales, requireSales } from '../../utils/sales'
import { validateBody } from '../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z
  .object({
    etapa: z.enum(LEAD_STAGES),
    interes: z.enum(LEAD_INTERESTS),
    items: z.array(z.enum(CATALOG_CODES)),
    accion: z.string().trim().max(200),
    fechaAccion: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    notas: z.string().trim().max(2000),
    /** MXN before IVA, whole pesos; `null` clears it. */
    cobrado: z.number().int().min(0).max(100_000_000).nullable(),
    pago: z.enum(LEAD_PAYMENTS),
  })
  .partial()
  .strict()
  .refine((body) => Object.keys(body).length > 0, { message: 'Nothing to change' })

/**
 * Moves a prospect to another stage, changes how warm it is, or records what
 * was collected and how a membership is paid. Answers with the whole workspace.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireSales(profile)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a prospect id')
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  await loadLead(db, params.data.id)
  await db
    .update(leads)
    .set({
      ...body,
      ...(body.items && { items: CATALOG_CODES.filter((code) => body.items!.includes(code)) }),
      // An amount of zero is no amount: the commission has nothing to count.
      ...(body.cobrado !== undefined && { cobrado: body.cobrado || null }),
      updatedAt: new Date(),
    })
    .where(eq(leads.id, params.data.id))
  return loadSales(db)
})
