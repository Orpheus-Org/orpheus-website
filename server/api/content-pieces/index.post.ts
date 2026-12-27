import { z } from 'zod'

import {
  CONTENT_CHANNELS,
  CONTENT_FORMATS,
  CONTENT_OWNER_ROLES,
  type ContentOwner,
} from '../../../app/config/production'
import { useDatabase } from '../../database'
import { contentPieces } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { daySchema, loadProduction, requireClient, requireProduction } from '../../utils/production'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  titulo: z.string().trim().min(1).max(120),
  fecha: daySchema,
  formato: z.enum(CONTENT_FORMATS),
  canal: z.enum(CONTENT_CHANNELS),
  responsable: z.enum(CONTENT_OWNER_ROLES).optional(),
})

/** Adds a publication to a client's content calendar, as an idea. Without a
 * `responsable` it is whoever adds it. Answers with the whole workspace. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireProduction(profile)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  await requireClient(db, body.clienteId)
  await db.insert(contentPieces).values({
    ...body,
    responsable: body.responsable ?? (profile.teamRole as ContentOwner),
  })
  setResponseStatus(event, 201)
  return loadProduction(db)
})
