import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'

import type { Campaign } from '../../../app/config/production'
import { useDatabase } from '../../database'
import { campaigns, clientes } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { validateQuery } from '../../utils/validation'

const querySchema = z.object({ clienteId: z.string().uuid().optional() })

/**
 * One client's campaigns (prototype `VISTAS.campanas`). The team always can
 * read them; a client only its own, and only when Campañas is turned on for its
 * project: otherwise the section does not exist for it.
 */
export default defineApiHandler(async (event): Promise<Campaign[]> => {
  const profile = await requireProfile(event)
  const { clienteId: queryClienteId } = validateQuery(event, querySchema)
  const clienteId = queryClienteId ?? profile.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')
  requireClienteAccess(profile, clienteId)

  const db = useDatabase()
  const [cliente] = await db
    .select({ modulos: clientes.modulos })
    .from(clientes)
    .where(eq(clientes.id, clienteId))
  if (!cliente) throw Errors.notFound('Client not found')
  if (profile.role === 'cliente' && !cliente.modulos.includes('campanas'))
    throw Errors.notFound('This module is not part of the project')

  return db
    .select({
      id: campaigns.id,
      clienteId: campaigns.clienteId,
      nombre: campaigns.nombre,
      canal: campaigns.canal,
      estado: campaigns.estado,
      inicio: campaigns.inicio,
      resultado: campaigns.resultado,
    })
    .from(campaigns)
    .where(eq(campaigns.clienteId, clienteId))
    .orderBy(asc(campaigns.createdAt))
})
