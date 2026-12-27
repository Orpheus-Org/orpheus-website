import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { OPTIONAL_MODULES, PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { clientBriefs, clientes, profiles } from '../../database/schema'
import { defineApiHandler, Errors, inviteClientContact } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { briefAnswersAreEmpty, buildBriefAnswersSchema } from '../../utils/briefAnswers'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  empresa: z.string().min(1),
  contacto: z.string().min(1),
  correo: z.string().email(),
  iniciales: z.string().min(1).max(3),
  tipo: z.string().min(1),
  linea: z.number().int().positive(),
  /** Optional portal sections to turn on from the start; changeable later with
   * `PATCH /api/clientes/[id]`. */
  modulos: z.array(z.enum(OPTIONAL_MODULES)).optional(),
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
 * server/lib/supabaseAdmin.ts) is best-effort: whether the admin key is unset
 * OR the invite email actually fails to send, the `clientes` row is still
 * created and `inviteSent: false` (+ an `inviteError` reason) tells the admin
 * console to invite manually later — a failed email must never 500 the whole
 * request and orphan a half-created client.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const { answers, modulos, ...body } = await validateBody(event, bodySchema)

  const db = useDatabase()

  // `clientes.correo` is UNIQUE — guard it with a clean 409 so a duplicate
  // doesn't surface as a raw Postgres error (which the client swallowed into a
  // silent 500, the main reason "nothing happens" on the invite button).
  const [existing] = await db
    .select({ id: clientes.id })
    .from(clientes)
    .where(eq(clientes.correo, body.correo))
    .limit(1)
  if (existing) throw Errors.conflict(`Ya existe un cliente con el correo ${body.correo}`)

  const [cliente] = await db
    .insert(clientes)
    .values({ ...body, modulos: [...new Set(modulos ?? [])] })
    .returning()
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

  // Best-effort invite: a Supabase email/SMTP failure is caught and reported,
  // not thrown, so the client row we just created isn't orphaned.
  const redirectTo = `${getRequestURL(event).origin}/portal/activar`
  let invitedUserId: string | null = null
  let inviteError: string | null = null
  try {
    invitedUserId = await inviteClientContact(body.correo, redirectTo)
  } catch (err) {
    inviteError = err instanceof Error ? err.message : 'No se pudo enviar la invitación'
    console.error('[clientes.post] invite failed for', body.correo, inviteError)
  }

  if (invitedUserId) {
    // Supabase answers with an existing account when the address was invited
    // before and never activated. If it already has a profile (a pending team or
    // client invite), it is not this client's contact: report it, don't relink it.
    const [taken] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.id, invitedUserId))
      .limit(1)
    if (taken) {
      invitedUserId = null
      inviteError = `El correo ${body.correo} ya tiene una cuenta en el portal`
    } else {
      await db.insert(profiles).values({
        id: invitedUserId,
        role: 'cliente',
        clienteId: cliente.id,
      })
    }
  }

  return { cliente, inviteSent: invitedUserId !== null, inviteError }
})
