import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { documents } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({ status: z.enum(['approved', 'changes_requested']) })

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)

  const id = getRouterParam(event, 'id')
  if (!id) throw Errors.badRequest('Missing id')
  const { status } = await validateBody(event, bodySchema)

  const [updated] = await useDatabase()
    .update(documents)
    .set({ status })
    .where(eq(documents.id, id))
    .returning()
  if (!updated) throw Errors.notFound('Document not found')
  return updated
})
