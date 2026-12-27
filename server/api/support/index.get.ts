import { desc, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'

import type { SupportMessage } from '../../../app/config/clientModules'
import { useDatabase } from '../../database'
import { clientes, supportMessages, teamMembers } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { validateQuery } from '../../utils/validation'

const querySchema = z.object({ clienteId: z.string().uuid().optional() })

/** The most recent messages of a thread a page shows. */
const THREAD_LIMIT = 200

/**
 * A client's Soporte thread, oldest first (prototype `VISTAS.soporte`). Each
 * message carries the name to show: the team member's short name, or the
 * client's contact. A client reads its own thread.
 */
export default defineApiHandler(async (event): Promise<SupportMessage[]> => {
  const profile = await requireProfile(event)
  const { clienteId: queryClienteId } = validateQuery(event, querySchema)
  const clienteId = queryClienteId ?? profile.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')
  requireClienteAccess(profile, clienteId)

  const db = useDatabase()
  const [[cliente], rows] = await Promise.all([
    db
      .select({ contacto: clientes.contacto })
      .from(clientes)
      .where(eq(clientes.id, clienteId))
      .limit(1),
    db
      .select()
      .from(supportMessages)
      .where(eq(supportMessages.clienteId, clienteId))
      .orderBy(desc(supportMessages.createdAt))
      .limit(THREAD_LIMIT),
  ])
  if (!cliente) throw Errors.notFound('Client not found')

  const teamIds = [
    ...new Set(rows.filter((m) => m.author === 'equipo' && m.authorId).map((m) => m.authorId!)),
  ]
  const team = teamIds.length
    ? await db
        .select({ id: teamMembers.id, corto: teamMembers.corto })
        .from(teamMembers)
        .where(inArray(teamMembers.id, teamIds))
    : []
  const shortName = new Map(team.map((member) => [member.id, member.corto]))

  return rows.reverse().map((message) => ({
    id: message.id,
    author: message.author,
    authorName:
      message.author === 'cliente'
        ? cliente.contacto
        : [message.authorId && shortName.get(message.authorId), 'Orpheus']
            .filter(Boolean)
            .join(' · '),
    kind: message.kind,
    body: message.body,
    createdAt: message.createdAt.toISOString(),
  }))
})
