import { asc, eq, sql } from 'drizzle-orm'

import { TEAM_ADMIN_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { profiles, teamMembers } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'

/**
 * Everyone with a team account and what each can open — for the people who
 * decide that. An account created before team cards existed has no
 * `team_members` row, so `corto`/`rol` can be null; the email always identifies it.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...TEAM_ADMIN_ROLES)

  const members = await useDatabase()
    .select({
      id: profiles.id,
      // `auth.users` is Supabase's table; read the one column we need without
      // declaring it in our schema.
      correo: sql<string | null>`(select u.email from auth.users u where u.id = ${profiles.id})`,
      teamRole: profiles.teamRole,
      corto: teamMembers.corto,
      rol: teamMembers.rol,
    })
    .from(profiles)
    .leftJoin(teamMembers, eq(teamMembers.id, profiles.id))
    .where(eq(profiles.role, 'equipo'))
    .orderBy(asc(profiles.createdAt))
  // `isSelf` marks the caller's own row: nobody changes their own role (see
  // `[id].patch.ts`), so the page shows it without a selector.
  return members.map((m) => ({ ...m, isSelf: m.id === profile.userId }))
})
