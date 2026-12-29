import { and, asc, eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { moduleItems } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { parseModuleKind, requireModuleRead } from '../../utils/modules'
import { validateQuery } from '../../utils/validation'

const querySchema = z.object({ clienteId: z.string().uuid().optional() })

/** One client's rows of an automation module: Flujos, Pruebas or Documentación
 * técnica (prototype `VISTAS.flujos` / `.pruebas` / `.documentacion`). */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const modulo = parseModuleKind(getRouterParam(event, 'modulo'))
  const { clienteId: queryClienteId } = validateQuery(event, querySchema)
  const clienteId = queryClienteId ?? profile.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')

  const db = useDatabase()
  await requireModuleRead(db, profile, clienteId, modulo)

  return db
    .select({
      id: moduleItems.id,
      title: moduleItems.title,
      estado: moduleItems.estado,
      payload: moduleItems.payload,
    })
    .from(moduleItems)
    .where(and(eq(moduleItems.clienteId, clienteId), eq(moduleItems.modulo, modulo)))
    .orderBy(asc(moduleItems.orden), asc(moduleItems.createdAt))
})
