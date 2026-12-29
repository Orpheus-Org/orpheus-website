import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'

import { SHOOT_DURATION, SHOOT_TYPES } from '../../../app/config/production'
import { useDatabase } from '../../database'
import { scripts, shoots, shootScripts } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile } from '../../utils/auth'
import {
  daySchema,
  hourSchema,
  loadProduction,
  requireClient,
  requireProduction,
} from '../../utils/production'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  tipo: z.enum(SHOOT_TYPES),
  titulo: z.string().trim().min(1).max(120),
  fecha: daySchema,
  hora: hourSchema,
  lugar: z.string().trim().max(160).default(''),
  notas: z.string().trim().max(1000).default(''),
  /** The scripts this date covers; all of the same client. */
  guiones: z.array(z.string().uuid()).max(20).default([]),
})

/** Books a recording, a photo session or a delivery. Answers with the whole
 * workspace plus the new date's id. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireProduction(profile)
  const { guiones, ...body } = await validateBody(event, bodySchema)

  const db = useDatabase()
  await requireClient(db, body.clienteId)
  const scriptIds = [...new Set(guiones)]
  if (scriptIds.length) {
    const own = await db
      .select({ id: scripts.id })
      .from(scripts)
      .where(and(inArray(scripts.id, scriptIds), eq(scripts.clienteId, body.clienteId)))
    if (own.length !== scriptIds.length)
      throw Errors.validation('guiones: every script must be one of this client')
  }

  const shootId = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(shoots)
      .values({ ...body, duracion: SHOOT_DURATION[body.tipo], createdBy: profile.userId })
      .returning({ id: shoots.id })
    if (!created) throw Errors.internal('Failed to book the date')
    if (scriptIds.length)
      await tx
        .insert(shootScripts)
        .values(scriptIds.map((scriptId) => ({ shootId: created.id, scriptId })))
    return created.id
  })
  setResponseStatus(event, 201)
  return { ...(await loadProduction(db)), shootId }
})
