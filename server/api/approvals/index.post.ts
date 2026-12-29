import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { approvals, documents } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  title: z.string().min(1),
  detail: z.string().optional(),
  taskId: z.string().uuid().optional(),
  /** The deliverable the client is asked to approve. */
  documentId: z.string().uuid().optional(),
})

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  if (body.documentId) {
    // An approval can only point at a file the client can open: one of its own
    // deliverables, shared with it.
    const [doc] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, body.documentId))
      .limit(1)
    if (!doc || doc.clienteId !== body.clienteId || !doc.visibleToClient)
      throw Errors.badRequest('documentId must be a file shared with this client')
  }

  const [created] = await db.insert(approvals).values(body).returning()
  return created
})
