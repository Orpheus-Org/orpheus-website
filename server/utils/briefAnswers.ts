import { z } from 'zod'

import { BRIEF_STEP_FIELDS, BRIEF_STEP_ORDER } from '../../app/config/briefFields'

/**
 * Built from the current `app/config/briefFields.ts` catalog, not hand-
 * maintained — adding, renaming, or removing a brief question only ever
 * means editing that file, never a route or the `clientBriefs.answers`
 * column (JSONB). Unknown keys are silently dropped by zod's default
 * behavior; every known field stays optional, matching the catalog's own
 * "save partial progress" leniency. Shared by `PUT /api/brief` (the client's
 * own save) and `POST /api/clientes` (an admin filling it in on a client's
 * behalf at creation time) so both validate against the exact same shape.
 */
export function buildBriefAnswersSchema(caps?: { text: number; options: number }) {
  // `caps` bounds what an anonymous visitor can store (the public brief); the
  // signed-in routes keep the catalog's own leniency.
  const text = caps ? z.string().max(caps.text) : z.string()
  const many = caps ? z.array(z.string().max(200)).max(caps.options) : z.array(z.string())
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const stepId of BRIEF_STEP_ORDER) {
    for (const field of BRIEF_STEP_FIELDS[stepId]) {
      shape[field.id] = field.type === 'pills-multi' ? many : text
    }
  }
  return z.object(shape).partial()
}

export type BriefAnswers = z.infer<ReturnType<typeof buildBriefAnswersSchema>>

/** Whether every answer is blank — nothing worth saving as a brief row. */
export function briefAnswersAreEmpty(answers: BriefAnswers): boolean {
  return Object.values(answers).every((v) =>
    Array.isArray(v) ? v.length === 0 : !String(v ?? '').trim()
  )
}
