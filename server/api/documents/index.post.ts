import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { documentDirection, documents } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { logActivity } from '../../utils/activity'
import { requireClienteAccess, requireEquipo, requireProfile } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

/**
 * `bucketPath` absent = a team-only `requested` placeholder (asking the
 * client for a file that doesn't exist yet); present = registering a file
 * already uploaded straight to the `client-files` Supabase Storage bucket
 * from the browser — this route only ever stores metadata, never bytes.
 */
const bodySchema = z
  .object({
    documentId: z.string().uuid().optional(),
    clienteId: z.string().uuid(),
    direction: z.enum(documentDirection.enumValues),
    category: z.string().min(1),
    bucketPath: z.string().min(1).optional(),
    fileName: z.string().min(1).optional(),
    mimeType: z.string().min(1).optional(),
    sizeBytes: z.number().int().nonnegative().optional(),
    version: z.string().optional(),
  })
  .refine(
    (data) => !data.bucketPath || (data.fileName && data.mimeType && data.sizeBytes !== undefined),
    { message: 'fileName, mimeType, and sizeBytes are required when bucketPath is provided' }
  )

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const body = await validateBody(event, bodySchema)
  requireClienteAccess(profile, body.clienteId)

  const db = useDatabase()
  const hasFile = Boolean(body.bucketPath)
  if (!hasFile) requireEquipo(profile)

  if (body.documentId) {
    if (!hasFile) throw Errors.badRequest('bucketPath is required to fulfil a document')

    const [existing] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.id, body.documentId), eq(documents.clienteId, body.clienteId)))
      .limit(1)
    if (!existing) throw Errors.notFound('Document not found')
    if (existing.status !== 'requested') throw Errors.conflict('Document is already fulfilled')

    const [updated] = await db
      .update(documents)
      .set({
        bucketPath: body.bucketPath,
        fileName: body.fileName,
        mimeType: body.mimeType,
        sizeBytes: body.sizeBytes,
        status: 'uploaded',
        uploadedBy: profile.userId,
      })
      .where(eq(documents.id, body.documentId))
      .returning()
    if (!updated) throw Errors.notFound('Document not found')

    await logActivity(db, {
      clienteId: updated.clienteId,
      actorId: profile.userId,
      eventType: 'document.uploaded',
      payload: { fileName: updated.fileName ?? '', visibleToClient: updated.visibleToClient },
    })

    return updated
  }

  const [created] = await db
    .insert(documents)
    .values({
      clienteId: body.clienteId,
      direction: body.direction,
      category: body.category,
      bucketPath: body.bucketPath,
      fileName: body.fileName,
      mimeType: body.mimeType,
      sizeBytes: body.sizeBytes,
      version: body.version,
      status: hasFile ? 'uploaded' : 'requested',
      uploadedBy: hasFile ? profile.userId : null,
    })
    .returning()
  if (!created) throw Errors.internal('Failed to create document')

  if (hasFile) {
    await logActivity(db, {
      clienteId: created.clienteId,
      actorId: profile.userId,
      eventType: 'document.uploaded',
      payload: { fileName: created.fileName ?? '', visibleToClient: created.visibleToClient },
    })
  }

  return created
})
