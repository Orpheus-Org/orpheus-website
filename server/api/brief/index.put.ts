import { z } from 'zod'

import { useDatabase } from '../../database'
import { clientBriefs } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { buildBriefAnswersSchema } from '../../utils/briefAnswers'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  answers: buildBriefAnswersSchema(),
  submit: z.boolean().optional(),
})

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const body = await validateBody(event, bodySchema)
  requireClienteAccess(profile, body.clienteId)

  const status = body.submit ? 'submitted' : 'pending'
  const submittedAt = body.submit ? new Date() : null

  // `source: 'client'` — distinguishes a brief the client filled in themselves
  // from one an admin entered on their behalf (see `POST /api/clientes`'s
  // `source: 'admin'`), without ever overwriting an existing 'admin' origin
  // just because the client later edits the same row.
  const [upserted] = await useDatabase()
    .insert(clientBriefs)
    .values({
      clienteId: body.clienteId,
      answers: body.answers,
      status,
      submittedAt,
      source: 'client',
    })
    .onConflictDoUpdate({
      target: clientBriefs.clienteId,
      set: { answers: body.answers, status, submittedAt },
    })
    .returning()
  return upserted
})
