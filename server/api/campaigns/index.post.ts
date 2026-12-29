import { z } from 'zod'

import { CAMPAIGN_STATES } from '../../../app/config/production'
import { useDatabase } from '../../database'
import { campaigns } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { daySchema, loadProduction, requireClient, requireProduction } from '../../utils/production'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  nombre: z.string().trim().min(1).max(120),
  canal: z.string().trim().min(1).max(40),
  estado: z.enum(CAMPAIGN_STATES).default('planeada'),
  inicio: daySchema.nullable().default(null),
  resultado: z.string().trim().max(120).default(''),
})

/** Adds a campaign to a client. The client sees it once Campañas is turned on
 * for its project. Answers with the whole workspace. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireProduction(profile)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  await requireClient(db, body.clienteId)
  await db.insert(campaigns).values(body)
  setResponseStatus(event, 201)
  return loadProduction(db)
})
