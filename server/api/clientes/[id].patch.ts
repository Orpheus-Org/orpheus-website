import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { OPTIONAL_MODULES, PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { clientes } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

const paramsSchema = z.object({ id: z.string().uuid() })
const bodySchema = z.object({
  /** The full set of optional sections this client should have, not a delta. */
  modulos: z.array(z.enum(OPTIONAL_MODULES)),
})

/**
 * Chooses which optional portal sections a client's project has — the team's
 * "Módulos por proyecto" panel. Only the roles that manage client projects may
 * change it; a client can never change its own.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)

  const params = paramsSchema.safeParse({ id: getRouterParam(event, 'id') })
  if (!params.success) throw Errors.badRequest('id must be a client id')
  const body = await validateBody(event, bodySchema)

  // Stored in the catalog's order, without repeats, so two saves of the same
  // choice give the same row.
  const modulos = OPTIONAL_MODULES.filter((id) => body.modulos.includes(id))
  const [cliente] = await useDatabase()
    .update(clientes)
    .set({ modulos })
    .where(eq(clientes.id, params.data.id))
    .returning()
  if (!cliente) throw Errors.notFound('Client not found')
  return cliente
})
