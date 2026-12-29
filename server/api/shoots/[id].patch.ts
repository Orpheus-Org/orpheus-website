import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { scripts, shoots, shootScripts } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile } from '../../utils/auth'
import {
  idParam,
  loadProduction,
  markPiecesRecorded,
  requireProduction,
} from '../../utils/production'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({ hecho: z.boolean() })

/**
 * Marks a date as done (or not). A recording or photo session that is done
 * turns its approved scripts into recorded ones, and their calendar
 * publications follow. Answers with the whole workspace.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireProduction(profile)
  const id = idParam(event)
  const { hecho } = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [shoot] = await db.select().from(shoots).where(eq(shoots.id, id))
  if (!shoot) throw Errors.notFound('Date not found')

  await db.transaction(async (tx) => {
    await tx.update(shoots).set({ hecho }).where(eq(shoots.id, id))
    if (!hecho || shoot.hecho || shoot.tipo === 'entrega') return
    const links = await tx
      .select({ scriptId: shootScripts.scriptId })
      .from(shootScripts)
      .where(eq(shootScripts.shootId, id))
    if (!links.length) return
    const recorded = await tx
      .update(scripts)
      .set({ estado: 'grabado', updatedAt: new Date() })
      .where(
        and(
          inArray(
            scripts.id,
            links.map((link) => link.scriptId)
          ),
          eq(scripts.estado, 'aprobado')
        )
      )
      .returning({ pieceId: scripts.pieceId })
    await markPiecesRecorded(
      tx,
      recorded.flatMap((row) => (row.pieceId ? [row.pieceId] : []))
    )
  })
  return loadProduction(db)
})
