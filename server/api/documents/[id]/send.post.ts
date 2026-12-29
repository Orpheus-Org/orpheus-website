import { eq } from 'drizzle-orm'

import { useDatabase } from '../../../database'
import { approvals, documents } from '../../../database/schema'
import { defineApiHandler, Errors } from '../../../lib'
import { logActivity } from '../../../utils/activity'
import { requireProfile } from '../../../utils/auth'
import { idParam, loadProduction, requireProduction } from '../../../utils/production'

/**
 * Sends a piece that was in editing to the client for approval (prototype
 * "mandar a aprobación"): the file becomes one of the client's deliverables and
 * the client gets an approval to answer. Answers with the whole workspace.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireProduction(profile)
  const id = idParam(event)

  const db = useDatabase()
  const [doc] = await db.select().from(documents).where(eq(documents.id, id))
  if (!doc) throw Errors.notFound('File not found')
  if (doc.direction !== 'team_upload' || !doc.bucketPath)
    throw Errors.badRequest('Only a file the team uploaded can be sent')
  if (doc.visibleToClient) throw Errors.conflict('The client already has this file')

  await db.transaction(async (tx) => {
    await tx
      .update(documents)
      .set({ visibleToClient: true, category: 'externo', status: 'uploaded' })
      .where(eq(documents.id, id))
    await tx.insert(approvals).values({
      clienteId: doc.clienteId,
      title: doc.fileName ?? 'Pieza',
      detail: 'Revisa la pieza y apruébala o pide cambios',
      documentId: doc.id,
    })
    await logActivity(tx, {
      clienteId: doc.clienteId,
      actorId: profile.userId,
      eventType: 'document.uploaded',
      payload: { fileName: doc.fileName ?? '', visibleToClient: true },
    })
  })
  return loadProduction(db)
})
