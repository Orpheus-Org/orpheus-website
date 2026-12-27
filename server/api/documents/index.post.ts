import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { INTERNAL_MATERIAL_FOLDERS } from '../../../app/config/production'
import { useDatabase } from '../../database'
import { documentDirection, documents, scripts } from '../../database/schema'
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
    /** Team only: whether the client can see the file. Left out, a file in one
     * of production's internal folders is not shared, and any other is. */
    visibleToClient: z.boolean().optional(),
    /** Team only: the script this file is for. */
    scriptId: z.string().uuid().optional(),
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

  // Mirrors the bucket's own rules (storage-setup.sql). A client registers only
  // its own uploads, and a file's row must point inside that client's folder for
  // its direction: the bucket lets a client read whatever path a visible row
  // names, so a row a client could aim at a team-only file would hand it over.
  if (profile.role === 'cliente' && body.direction !== 'client_upload')
    throw Errors.forbidden('Clients can only register their own uploads')
  if (body.bucketPath && !body.bucketPath.startsWith(`${body.clienteId}/${body.direction}/`))
    throw Errors.badRequest('bucketPath must be inside the client folder for its direction')

  if (body.documentId) {
    if (!hasFile) throw Errors.badRequest('bucketPath is required to fulfil a document')

    const [existing] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.id, body.documentId), eq(documents.clienteId, body.clienteId)))
      .limit(1)
    if (!existing) throw Errors.notFound('Document not found')
    if (existing.status !== 'requested') throw Errors.conflict('Document is already fulfilled')
    if (existing.direction !== body.direction)
      throw Errors.badRequest('direction does not match the requested document')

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

  // What a client uploads is always its own to see. A team file follows what
  // was asked, and unasked stays inside the team when its folder is internal.
  const fromTeam = profile.role === 'equipo' && body.direction === 'team_upload'
  const visibleToClient = fromTeam
    ? (body.visibleToClient ?? !INTERNAL_MATERIAL_FOLDERS.includes(body.category))
    : true
  let scriptId: string | null = null
  if (fromTeam && body.scriptId) {
    const [script] = await db
      .select({ id: scripts.id })
      .from(scripts)
      .where(and(eq(scripts.id, body.scriptId), eq(scripts.clienteId, body.clienteId)))
    if (!script) throw Errors.validation('scriptId: not a script of this client')
    scriptId = script.id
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
      visibleToClient,
      scriptId,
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
