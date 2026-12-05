import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { approvals } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { logActivity } from '../../utils/activity'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const bodySchema = z
  .object({
    status: z.enum(['approved', 'changes_requested']),
    comment: z.string().optional(),
  })
  .refine((data) => data.status !== 'changes_requested' || Boolean(data.comment), {
    message: 'comment is required when requesting changes',
  })

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw Errors.badRequest('Missing id')
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [approval] = await db.select().from(approvals).where(eq(approvals.id, id)).limit(1)
  if (!approval) throw Errors.notFound('Approval not found')
  requireClienteAccess(profile, approval.clienteId)
  if (approval.status !== 'pending') throw Errors.conflict('Approval already resolved')

  const [updated] = await db
    .update(approvals)
    .set({ status: body.status, comment: body.comment })
    .where(eq(approvals.id, id))
    .returning()
  if (!updated) throw Errors.notFound('Approval not found')

  await logActivity(db, {
    clienteId: updated.clienteId,
    actorId: profile.userId,
    eventType: 'approval.resolved',
    payload: { title: updated.title, status: body.status },
  })

  return updated
})
