import { desc, eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { invoices } from '../../database/schema'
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

  // IVA/retención are computed at render time from `subtotal` + the client's
  // fiscal `personType`, exactly like the mock — never stored, so they're not
  // returned here either.
  return useDatabase()
    .select()
    .from(invoices)
    .where(eq(invoices.clienteId, clienteId))
    .orderBy(desc(invoices.createdAt))
})
