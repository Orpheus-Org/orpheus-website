import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { CONTENT_CHANNELS, CONTENT_FORMATS } from '../../../app/config/production'
import { useDatabase } from '../../database'
import { contentPieces, scripts } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { loadProduction, requireClient, requireProduction } from '../../utils/production'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  titulo: z.string().trim().min(1).max(120),
  formato: z.enum(CONTENT_FORMATS),
  canal: z.enum(CONTENT_CHANNELS),
  duracion: z.string().trim().max(30).default(''),
  /** The calendar publication this script is for. */
  pieceId: z.string().uuid().optional(),
})

/**
 * Starts a script as a draft with one empty scene. Tied to a calendar
 * publication, it moves that publication from idea to script. Answers with the
 * whole workspace plus the new script's id.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireProduction(profile)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  await requireClient(db, body.clienteId)
  if (body.pieceId) {
    const [piece] = await db
      .select({ id: contentPieces.id })
      .from(contentPieces)
      .where(and(eq(contentPieces.id, body.pieceId), eq(contentPieces.clienteId, body.clienteId)))
    if (!piece) throw Errors.validation('pieceId: not a publication of this client')
  }

  const scriptId = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(scripts)
      .values({
        ...body,
        escenas: [{ toma: '', accion: '', voz: '' }],
        createdBy: profile.userId,
      })
      .returning({ id: scripts.id })
    if (!created) throw Errors.internal('Failed to create the script')
    if (body.pieceId)
      await tx
        .update(contentPieces)
        .set({ etapa: 'guion' })
        .where(and(eq(contentPieces.id, body.pieceId), eq(contentPieces.etapa, 'idea')))
    return created.id
  })
  setResponseStatus(event, 201)
  return { ...(await loadProduction(db)), scriptId }
})
