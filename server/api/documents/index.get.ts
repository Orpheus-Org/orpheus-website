import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { documents } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireClienteAccess, requireProfile } from '../../utils/auth'
import { validateQuery } from '../../utils/validation'

const querySchema = z.object({ clienteId: z.string().uuid().optional() })

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const { clienteId: queryClienteId } = validateQuery(event, querySchema)

  const clienteId = queryClienteId ?? profile.clienteId
  if (!clienteId) throw Errors.badRequest('clienteId is required')
  requireClienteAccess(profile, clienteId)

  const rows = await useDatabase()
    .select()
    .from(documents)
    .where(eq(documents.clienteId, clienteId))
  // Team-only files (visibleToClient = false) never reach a client session — hiding them in
  // the UI alone would still ship their names and bucket paths to the browser.
  return profile.role === 'equipo' ? rows : rows.filter((doc) => doc.visibleToClient)
})
