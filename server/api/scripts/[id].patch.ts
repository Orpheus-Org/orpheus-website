import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { canMoveScript, SCRIPT_STATES } from '../../../app/config/production'
import { addDays, toDay } from '../../../app/utils/collections'
import { useDatabase } from '../../database'
import { scripts, tasks } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile } from '../../utils/auth'
import {
  idParam,
  loadProduction,
  loadScript,
  markPiecesRecorded,
  requireProduction,
} from '../../utils/production'
import { validateBody } from '../../utils/validation'

const line = z.string().trim().max(600)
const bodySchema = z
  .object({
    titulo: z.string().trim().min(1).max(120),
    duracion: z.string().trim().max(30),
    gancho: line,
    cta: line,
    notas: z.string().trim().max(2000),
    escenas: z.array(z.object({ toma: line, accion: line, voz: line }).strict()).max(40),
    estado: z.enum(SCRIPT_STATES),
  })
  .partial()
  .strict()
  .refine((body) => Object.keys(body).length > 0, { message: 'Nothing to change' })

/**
 * Saves a script's text, moves it to another state, or both. Who may make each
 * move is `canMoveScript`. Sent to approval, it leaves the approver a task on
 * the board; recorded, it moves its calendar publication along.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireProduction(profile)
  const id = idParam(event)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const script = await loadScript(db, id)
  const moving = body.estado !== undefined && body.estado !== script.estado
  if (moving && !canMoveScript(profile.teamRole, script.estado, body.estado!)) {
    // A move nobody can make is a conflict; one only the approver can, forbidden.
    if (!canMoveScript('direccion', script.estado, body.estado!))
      throw Errors.conflict(`A script cannot go from ${script.estado} to ${body.estado}`)
    throw Errors.forbidden('Only the approver can make this change')
  }

  await db.transaction(async (tx) => {
    await tx
      .update(scripts)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(scripts.id, id))
    if (!moving) return
    if (body.estado === 'por_aprobar')
      await tx.insert(tasks).values({
        clienteId: script.clienteId,
        owner: 'equipo',
        title: `Aprobar guion: ${body.titulo ?? script.titulo}`,
        detail: 'Revisarlo y pasarlo al cliente',
        dueDate: new Date(`${addDays(toDay(new Date()), 2)}T18:00:00Z`),
        linea: 2,
        priority: 'high',
        internalOnly: true,
      })
    if (body.estado === 'grabado' && script.pieceId) await markPiecesRecorded(tx, [script.pieceId])
  })
  return loadProduction(db)
})
