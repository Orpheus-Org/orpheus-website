import { z } from 'zod'

import { useDatabase } from '../../database'
import { clientBriefs, clientes, profiles } from '../../database/schema'
import { defineApiHandler, Errors, inviteClientContact } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'
import { briefAnswersAreEmpty, buildBriefAnswersSchema } from '../../utils/briefAnswers'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  empresa: z.string().min(1),
  contacto: z.string().min(1),
  correo: z.string().email(),
  iniciales: z.string().min(1).max(3),
  tipo: z.string().min(1),
  linea: z.number().int().positive(),
  /**
   * Optional — an admin can fill the client's own Client Brief on their
   * behalf right when creating the account (e.g. transcribing answers a lead
   * already gave through the public `/brief` wizard, which only reaches an
   * external webhook today, not this database). `correo` above stays the
   * single "email the client will use to access the portal" — independent of
   * whatever `answers.correo` the brief itself records, which may be a
   * different contact.
   */
  answers: buildBriefAnswersSchema().optional(),
})

/**
 * Creates a client company and invites its contact — the only way to onboard
 * a real client today (previously raw SQL). The invite (`inviteClientContact`,
 * server/lib/supabaseAdmin.ts) is best-effort: if `SUPABASE_SECRET_KEY` isn't
 * configured yet, the `clientes` row is still created and `inviteSent: false`
 * tells the admin console to invite manually later.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)
  const { answers, ...body } = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [cliente] = await db.insert(clientes).values(body).returning()
  if (!cliente) throw Errors.internal('Failed to create client')

  if (answers && !briefAnswersAreEmpty(answers)) {
    await db.insert(clientBriefs).values({
      clienteId: cliente.id,
      answers,
      status: 'submitted',
      submittedAt: new Date(),
      source: 'admin',
    })
  }

  const redirectTo = `${getRequestURL(event).origin}/portal/activar`
  const invitedUserId = await inviteClientContact(body.correo, redirectTo)
  if (invitedUserId) {
    await db.insert(profiles).values({
      id: invitedUserId,
      role: 'cliente',
      clienteId: cliente.id,
    })
  }

  return { cliente, inviteSent: invitedUserId !== null }
})
