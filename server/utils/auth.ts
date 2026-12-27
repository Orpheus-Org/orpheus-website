/**
 * Caller resolution for `/api` routes under the client workspace/billing
 * surface — resolves a Supabase session to the matching `profiles` row and
 * enforces the same scoping the mock's own guard implies: `equipo` can touch
 * any cliente, `cliente` only their own.
 */
import { eq } from 'drizzle-orm'
import type { EventHandlerRequest, H3Event } from 'h3'

import type { TeamRole } from '../../app/config/workspaceNav'
import { accessIsOpen, toDay } from '../../app/utils/collections'
import { useDatabase } from '../database'
import { clientBillingStatus, profiles } from '../database/schema'
import { Errors } from '../lib'

import { serverSupabaseUser } from '#supabase/server'

export interface AuthedProfile {
  userId: string
  role: 'cliente' | 'equipo'
  clienteId: string | null
  /** Set exactly when `role` is `equipo` (a database check enforces it). */
  teamRole: TeamRole | null
}

/**
 * Throws 401 if unauthenticated, 403 if the session has no `profiles` row yet,
 * and 403 `ACCESS_EXPIRED` for a client whose service was canceled more than a
 * month ago: from then on its account opens nothing, until Dirección
 * reactivates it. The message carries the day access closed (`YYYY-MM-DD`).
 */
export async function requireProfile(event: H3Event<EventHandlerRequest>): Promise<AuthedProfile> {
  const user = await serverSupabaseUser(event)
  if (!user) throw Errors.unauthorized('Not authenticated')

  const db = useDatabase()
  const [profile] = await db.select().from(profiles).where(eq(profiles.id, user.sub)).limit(1)
  if (!profile) throw Errors.forbidden('No profile for this account')

  if (profile.role === 'cliente' && profile.clienteId) {
    const [status] = await db
      .select({
        canceledAt: clientBillingStatus.canceledAt,
        accessUntil: clientBillingStatus.accessUntil,
      })
      .from(clientBillingStatus)
      .where(eq(clientBillingStatus.clienteId, profile.clienteId))
      .limit(1)
    if (status && !accessIsOpen(status, new Date()))
      throw Errors.accessExpired(toDay(status.accessUntil!))
  }

  return {
    userId: profile.id,
    role: profile.role,
    clienteId: profile.clienteId,
    teamRole: profile.teamRole,
  }
}

/** Throws 403 unless `profile` is `equipo` or is that same `clienteId`. */
export function requireClienteAccess(profile: AuthedProfile, clienteId: string): void {
  if (profile.role === 'equipo' || profile.clienteId === clienteId) return
  throw Errors.forbidden('Not allowed to access this client')
}

/** Throws 403 unless `profile` is `equipo`. */
export function requireEquipo(profile: AuthedProfile): void {
  if (profile.role !== 'equipo') throw Errors.forbidden('Team members only')
}

/** Throws 403 unless `profile` is a team member with one of `roles` — for what
 * only part of the team may do (see the role lists in app/config/workspaceNav.ts). */
export function requireTeamRole(profile: AuthedProfile, ...roles: readonly TeamRole[]): void {
  requireEquipo(profile)
  if (!profile.teamRole || !roles.includes(profile.teamRole))
    throw Errors.forbidden('Not allowed for this team role')
}
