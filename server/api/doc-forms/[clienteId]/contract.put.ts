import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { CONTRACT_CODES } from '../../../../app/config/docCatalog'
import { PROJECT_MANAGER_ROLES } from '../../../../app/config/workspaceNav'
import { useDatabase } from '../../../database'
import { clientes } from '../../../database/schema'
import { defineApiHandler, Errors } from '../../../lib'
import { requireProfile, requireTeamRole } from '../../../utils/auth'
import { loadClientDocs } from '../../../utils/docForms'
import { validateBody } from '../../../utils/validation'

const paramsSchema = z.object({ clienteId: z.string().uuid() })
const bodySchema = z.object({
  /** Every service and membership the client has, not a delta. */
  contratado: z.array(z.enum(CONTRACT_CODES)),
})

/**
 * Records what a client contracted, which decides the documents its project
 * calls for. Adding a service brings its documents in; removing one only takes
 * out documents nobody has started. For the roles that manage client projects.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const params = paramsSchema.safeParse({ clienteId: getRouterParam(event, 'clienteId') })
  if (!params.success) throw Errors.badRequest('clienteId must be a client id')
  const body = await validateBody(event, bodySchema)

  // Catalog order, no repeats: the same choice always stores the same row.
  const contratado = CONTRACT_CODES.filter((code) => body.contratado.includes(code))
  const db = useDatabase()
  const [updated] = await db
    .update(clientes)
    .set({ contratado })
    .where(eq(clientes.id, params.data.clienteId))
    .returning({ id: clientes.id })
  if (!updated) throw Errors.notFound('Client not found')
  return loadClientDocs(db, params.data.clienteId)
})
