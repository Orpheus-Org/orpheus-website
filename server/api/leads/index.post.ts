import { z } from 'zod'

import { CATALOG_CODES, LEAD_INTERESTS, LEAD_ORIGINS } from '../../../app/config/sales'
import { useDatabase } from '../../database'
import { leads } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { loadSales, requireSales } from '../../utils/sales'
import { validateBody } from '../../utils/validation'

const optionalText = (max: number) => z.string().trim().max(max).default('')
const leadDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')

const bodySchema = z.object({
  empresa: z.string().trim().min(1).max(120),
  contacto: optionalText(120),
  correo: z
    .union([z.literal(''), z.string().trim().email().max(200)])
    .nullish()
    .transform((v) => v || null),
  whatsapp: z
    .string()
    .trim()
    .max(40)
    .nullish()
    .transform((v) => v || null),
  origen: z.enum(LEAD_ORIGINS),
  interes: z.enum(LEAD_INTERESTS).default('tibio'),
  items: z.array(z.enum(CATALOG_CODES)).max(CATALOG_CODES.length).default([]),
  accion: optionalText(200),
  fechaAccion: z
    .union([z.literal(''), leadDay])
    .nullish()
    .transform((v) => v || null),
  notas: optionalText(2000),
})

/** Adds a prospect to the board, at the first stage. Answers with the whole
 * workspace. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireSales(profile)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  await db.insert(leads).values({
    ...body,
    // Catalog order, no repeats.
    items: CATALOG_CODES.filter((code) => body.items.includes(code)),
    ownerId: profile.userId,
  })
  setResponseStatus(event, 201)
  return loadSales(db)
})
