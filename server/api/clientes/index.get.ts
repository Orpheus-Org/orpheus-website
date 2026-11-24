import { desc } from 'drizzle-orm'

import { useDatabase } from '../../database'
import { clientes } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'

/** Admin console's client list (`/portal` as `equipo`) — see `/preview/[id]`
 * for viewing any one of these as that client sees their own portal. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)

  return useDatabase().select().from(clientes).orderBy(desc(clientes.createdAt))
})
