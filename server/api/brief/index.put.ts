import { z } from 'zod'

import { BRIEF_STEP_FIELDS, BRIEF_STEP_ORDER } from '../../../app/config/briefFields'
import { useDatabase } from '../../database'
import { clientBriefs } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

/**
 * Built from the current `app/config/briefFields.ts` catalog, not hand-
 * maintained — adding, renaming, or removing a brief question only ever
 * means editing that file, never this route or the `clientBriefs.answers`
 * column (JSONB). Unknown keys are silently dropped by zod's default
 * behavior; every known field stays optional, matching the catalog's own
 * "save partial progress" leniency.
 */
function buildAnswersSchema() {
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const stepId of BRIEF_STEP_ORDER) {
    for (const field of BRIEF_STEP_FIELDS[stepId]) {
      shape[field.id] = field.type === 'pills-multi' ? z.array(z.string()) : z.string()
    }
  }
  return z.object(shape).partial()
}

const bodySchema = z.object({
  clienteId: z.string().uuid(),
  answers: buildAnswersSchema(),
  submit: z.boolean().optional(),
})

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const body = await validateBody(event, bodySchema)
  requireClienteAccess(profile, body.clienteId)

  const status = body.submit ? 'submitted' : 'pending'
  const submittedAt = body.submit ? new Date() : null

  const [upserted] = await useDatabase()
    .insert(clientBriefs)
    .values({ clienteId: body.clienteId, answers: body.answers, status, submittedAt })
    .onConflictDoUpdate({
      target: clientBriefs.clienteId,
      set: { answers: body.answers, status, submittedAt },
    })
    .returning()
  return upserted
})
