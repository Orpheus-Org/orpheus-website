import { and, eq, max } from 'drizzle-orm'
import { z } from 'zod'

import { PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { clientes, moduleItems } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { parseModuleItem, parseModuleKind } from '../../utils/modules'

const clienteSchema = z.object({ clienteId: z.string().uuid() })

/** Adds a row to a client's module: an automation, a test case, a technical
 * note. The team that manages projects writes these. */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const modulo = parseModuleKind(getRouterParam(event, 'modulo'))
  const raw = await readBody(event)
  const cliente = clienteSchema.safeParse(raw)
  if (!cliente.success) throw Errors.validation('clienteId must be a client id')
  const item = parseModuleItem(modulo, raw)
  const { clienteId } = cliente.data

  const db = useDatabase()
  const [exists] = await db
    .select({ id: clientes.id })
    .from(clientes)
    .where(eq(clientes.id, clienteId))
    .limit(1)
  if (!exists) throw Errors.notFound('Client not found')

  const [last] = await db
    .select({ orden: max(moduleItems.orden) })
    .from(moduleItems)
    .where(and(eq(moduleItems.clienteId, clienteId), eq(moduleItems.modulo, modulo)))
  const [created] = await db
    .insert(moduleItems)
    .values({ clienteId, modulo, ...item, orden: (last?.orden ?? -1) + 1 })
    .returning({
      id: moduleItems.id,
      title: moduleItems.title,
      estado: moduleItems.estado,
      payload: moduleItems.payload,
    })

  setResponseStatus(event, 201)
  return created
})
