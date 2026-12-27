import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { CONTENT_OWNER_ROLES, CONTENT_STAGES } from '../../../app/config/production'
import { useDatabase } from '../../database'
import { contentPieces } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { daySchema, idParam, loadProduction, requireProduction } from '../../utils/production'
import { validateBody } from '../../utils/validation'

const bodySchema = z
  .object({
    titulo: z.string().trim().min(1).max(120),
    etapa: z.enum(CONTENT_STAGES),
    responsable: z.enum(CONTENT_OWNER_ROLES),
    fecha: daySchema,
  })
  .partial()
  .strict()
  .refine((body) => Object.keys(body).length > 0, { message: 'Nothing to change' })

/** Changes a publication: its stage, who has it, its date or its title. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireProduction(profile)
  const id = idParam(event)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [updated] = await db
    .update(contentPieces)
    .set(body)
    .where(eq(contentPieces.id, id))
    .returning({ id: contentPieces.id })
  if (!updated) throw Errors.notFound('Publication not found')
  return loadProduction(db)
})
