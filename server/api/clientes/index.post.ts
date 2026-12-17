import { z } from 'zod'

import { useDatabase } from '../../database'
import { clientes, profiles } from '../../database/schema'
import { defineApiHandler, Errors, inviteClientContact } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  empresa: z.string().min(1),
  contacto: z.string().min(1),
  correo: z.string().email(),
  iniciales: z.string().min(1).max(3),
  tipo: z.string().min(1),
  linea: z.number().int().positive(),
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
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [cliente] = await db.insert(clientes).values(body).returning()
  if (!cliente) throw Errors.internal('Failed to create client')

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
