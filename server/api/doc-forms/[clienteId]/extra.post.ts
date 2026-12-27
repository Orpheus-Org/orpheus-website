import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

import { canWriteDoc, DOC_KIND_IDS } from '../../../../app/config/docCatalog'
import { useDatabase } from '../../../database'
import { clientDocForms, clientes } from '../../../database/schema'
import { defineApiHandler, Errors } from '../../../lib'
import { requireProfile } from '../../../utils/auth'
import { loadClientDocs } from '../../../utils/docForms'
import { validateBody } from '../../../utils/validation'

const paramsSchema = z.object({ clienteId: z.string().uuid() })
const bodySchema = z.object({
  kind: z.enum(DOC_KIND_IDS),
  /** `true` adds the document to the client's project, `false` takes it back out. */
  include: z.boolean(),
})

/**
 * Adds a document to a client's project by hand (an optional one of a service,
 * or one from the library), or takes it back out while nobody has started it.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  const params = paramsSchema.safeParse({ clienteId: getRouterParam(event, 'clienteId') })
  if (!params.success) throw Errors.badRequest('clienteId must be a client id')
  const { clienteId } = params.data
  const { kind, include } = await validateBody(event, bodySchema)
  if (!canWriteDoc(profile.teamRole, kind))
    throw Errors.forbidden('Your role does not prepare this document')

  const db = useDatabase()
  const { cliente, docs } = await loadClientDocs(db, clienteId)
  if (include) {
    if (!cliente.docsExtra.includes(kind))
      await db
        .update(clientes)
        .set({ docsExtra: [...cliente.docsExtra, kind] })
        .where(eq(clientes.id, clienteId))
  } else {
    if (!cliente.docsExtra.includes(kind))
      throw Errors.conflict('This document was not added by hand')
    if (!docs.find((doc) => doc.kind === kind)?.removable)
      throw Errors.conflict('This document is already in progress, or the contract requires it')
    await db
      .update(clientes)
      .set({ docsExtra: cliente.docsExtra.filter((k) => k !== kind) })
      .where(eq(clientes.id, clienteId))
    // An untouched row may still carry an assignment; it goes with the document.
    await db
      .delete(clientDocForms)
      .where(and(eq(clientDocForms.clienteId, clienteId), eq(clientDocForms.kind, kind)))
  }
  return loadClientDocs(db, clienteId)
})
