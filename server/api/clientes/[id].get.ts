import { eq } from 'drizzle-orm'

import { useDatabase } from '../../database'
import { clientes } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'

/** Single client detail — used by `/preview/[clienteId]`'s banner
 * (empresa/contacto) and by a client's own session to read their own row. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const id = getRouterParam(event, 'id')
  if (!id) throw Errors.badRequest('id is required')
  requireClienteAccess(profile, id)

  const [cliente] = await useDatabase().select().from(clientes).where(eq(clientes.id, id)).limit(1)
  if (!cliente) throw Errors.notFound('Client not found')
  return cliente
})
