import { eq } from 'drizzle-orm'

import { useDatabase } from '../database'
import { teamMembers } from '../database/schema'
import { defineApiHandler } from '../lib'
import { requireProfile } from '../utils/auth'

/** Which `profiles` row the current Supabase session resolves to — pages
 * use this to decide whether to render the client workspace or the admin
 * console for `equipo`. Includes the `teamMembers` display name for `equipo`
 * sessions (e.g. the admin console's "Hola, {corto}"). */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  if (profile.role !== 'equipo') return profile

  const [teamMember] = await useDatabase()
    .select()
    .from(teamMembers)
    .where(eq(teamMembers.id, profile.userId))
    .limit(1)
  return { ...profile, teamMember: teamMember ?? null }
})
