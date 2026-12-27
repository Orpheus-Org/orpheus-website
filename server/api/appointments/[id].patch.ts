import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { appointments } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { loadSales, requireSales } from '../../utils/sales'
import { validateBody } from '../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z.object({ hecha: z.boolean() })

/** Marks an appointment as held (or not). Answers with the whole workspace. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireSales(profile)
  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be an appointment id')
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [updated] = await db
    .update(appointments)
    .set({ hecha: body.hecha })
    .where(eq(appointments.id, params.data.id))
    .returning({ id: appointments.id })
  if (!updated) throw Errors.notFound('Appointment not found')
  return loadSales(db)
})
