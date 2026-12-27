import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { CAMPAIGN_STATES } from '../../../app/config/production'
import { useDatabase } from '../../database'
import { campaigns } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { daySchema, idParam, loadProduction, requireProduction } from '../../utils/production'
import { validateBody } from '../../utils/validation'

const bodySchema = z
  .object({
    nombre: z.string().trim().min(1).max(120),
    canal: z.string().trim().min(1).max(40),
    estado: z.enum(CAMPAIGN_STATES),
    inicio: daySchema.nullable(),
    resultado: z.string().trim().max(120),
  })
  .partial()
  .strict()
  .refine((body) => Object.keys(body).length > 0, { message: 'Nothing to change' })

/** Changes a campaign: its state, its result so far, its start. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireProduction(profile)
  const id = idParam(event)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [updated] = await db
    .update(campaigns)
    .set(body)
    .where(eq(campaigns.id, id))
    .returning({ id: campaigns.id })
  if (!updated) throw Errors.notFound('Campaign not found')
  return loadProduction(db)
})
