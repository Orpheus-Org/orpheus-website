import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { serviceLines } from '../../../app/config/brand'
import { TEAM_ADMIN_ROLES, TEAM_ROLES, type TeamRole } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { profiles, teamMembers } from '../../database/schema'
import { defineApiHandler, deleteInvitedUser, Errors, inviteClientContact } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  correo: z.string().email(),
  /** Short name shown in greetings and next to assigned work ("Ana Sofía"). */
  corto: z.string().trim().min(1).max(40),
  /** Title shown under the name ("Edición y contenido") — not a permission. */
  rol: z.string().trim().min(1).max(80),
  /** What this person can open and change. */
  teamRole: z.enum(TEAM_ROLES),
})

/** Avatar color per role — the prototype's one color per team persona. */
const ROLE_COLOR: Record<TeamRole, string> = {
  direccion: serviceLines.ia,
  desarrollo: serviceLines.desarrollo,
  produccion: serviceLines.contenido,
  ventas: serviceLines.marca,
}

/**
 * Invites a new team member: Supabase Auth creates the account and emails the
 * activation link, then the account gets its role and display card. Unlike a
 * client, a team member is nothing without the account, so an invite that cannot
 * be sent is an error here and not a "created, invite later".
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...TEAM_ADMIN_ROLES)
  const body = await validateBody(event, bodySchema)

  const redirectTo = `${getRequestURL(event).origin}/portal/activar`
  let userId: string | null
  try {
    userId = await inviteClientContact(body.correo, redirectTo)
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'unknown error'
    // GoTrue answers 422 `email_exists` for an address that already has an account.
    if (/already (been )?registered|email_exists/i.test(reason))
      throw Errors.conflict(`Ya existe una cuenta con el correo ${body.correo}`)
    console.error('[team.post] invite failed for', body.correo, reason)
    throw Errors.serviceUnavailable(`No se pudo enviar la invitación: ${reason}`)
  }
  if (!userId) throw Errors.serviceUnavailable('La invitación automática no está configurada')

  // Supabase re-sends the invite and answers with the SAME account when the
  // address was invited before but never activated. If that account already has
  // a profile it is someone's pending invite (team or client): leave it alone.
  const db = useDatabase()
  const [existing] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1)
  if (existing) throw Errors.conflict(`Ya existe una cuenta con el correo ${body.correo}`)

  try {
    await db.transaction(async (tx) => {
      await tx.insert(profiles).values({ id: userId, role: 'equipo', teamRole: body.teamRole })
      await tx.insert(teamMembers).values({
        id: userId,
        corto: body.corto,
        rol: body.rol,
        color: ROLE_COLOR[body.teamRole],
      })
    })
  } catch (err) {
    // Don't leave an invited account that can sign in to nothing and blocks a retry.
    await deleteInvitedUser(userId)
    throw err
  }

  return {
    id: userId,
    correo: body.correo,
    corto: body.corto,
    rol: body.rol,
    teamRole: body.teamRole,
  }
})
