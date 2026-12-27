/**
 * Creating a client company and inviting its contact: the one way a client gets
 * a portal, shared by "Invitar cliente" (`POST /api/clientes`) and by turning a
 * won prospect into a client (`POST /api/leads/[id]/convert`).
 */
import { eq } from 'drizzle-orm'
import type { H3Event } from 'h3'

import { useDatabase } from '../database'
import { clientBriefs, clientes, profiles } from '../database/schema'
import { Errors, inviteClientContact } from '../lib'
import type { BriefAnswers } from './briefAnswers'
import { briefAnswersAreEmpty } from './briefAnswers'

export interface NewClientAccount {
  empresa: string
  contacto: string
  correo: string
  iniciales: string
  tipo: string
  linea: number
  modulos?: string[]
  /** Catalog codes the client contracted (`clientes.contratado`). */
  contratado?: string[]
  /** A Client Brief already answered, and who answered it (`clientBriefs.source`). */
  brief?: { answers: BriefAnswers; source: string }
}

/**
 * The invite (`inviteClientContact`, server/lib/supabaseAdmin.ts) is
 * best-effort: whether the admin key is unset OR the invite email actually fails
 * to send, the `clientes` row is still created and `inviteSent: false` (+ an
 * `inviteError` reason) tells the caller to invite manually later — a failed
 * email must never 500 the whole request and orphan a half-created client.
 */
export async function createClientAccount(event: H3Event, input: NewClientAccount) {
  const db = useDatabase()
  const { brief, modulos, contratado, ...body } = input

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
    .values({ ...body, modulos: [...new Set(modulos ?? [])], contratado: contratado ?? [] })
    .returning()
  if (!cliente) throw Errors.internal('Failed to create client')

  if (brief && !briefAnswersAreEmpty(brief.answers)) {
    await db.insert(clientBriefs).values({
      clienteId: cliente.id,
      answers: brief.answers,
      status: 'submitted',
      submittedAt: new Date(),
      source: brief.source,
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
    console.error('[clientAccounts] invite failed for', body.correo, inviteError)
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
}
