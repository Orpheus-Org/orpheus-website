import { asc } from 'drizzle-orm'

import { DOC_CATALOG } from '../../../app/config/docCatalog'
import { useDatabase } from '../../database'
import { clientDocForms, clientes } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'
import { loadDocTeam, mergeClientDocs } from '../../utils/docForms'

/**
 * The document library's front page: every client with how many of its
 * documents are ready, and the caller's own open documents across clients (the
 * ones assigned to them, plus unassigned ones their role prepares).
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)

  const db = useDatabase()
  const [clienteRows, rows, team] = await Promise.all([
    db
      .select({
        id: clientes.id,
        empresa: clientes.empresa,
        contacto: clientes.contacto,
        contratado: clientes.contratado,
        docsExtra: clientes.docsExtra,
      })
      .from(clientes)
      .orderBy(asc(clientes.createdAt)),
    db.select().from(clientDocForms),
    loadDocTeam(db),
  ])
  const names = new Map(team.map((m) => [m.id, m.corto]))

  const mios: { clienteId: string; empresa: string; kind: string; estado: string }[] = []
  const summary = clienteRows.map((cliente) => {
    const docs = mergeClientDocs(
      cliente,
      rows.filter((r) => r.clienteId === cliente.id),
      names
    )
    for (const doc of docs) {
      if (doc.estado === 'listo') continue
      const mine = doc.assignedTo
        ? doc.assignedTo === profile.userId
        : DOC_CATALOG[doc.kind].owner === profile.teamRole
      if (mine)
        mios.push({
          clienteId: cliente.id,
          empresa: cliente.empresa,
          kind: doc.kind,
          estado: doc.estado,
        })
    }
    return {
      id: cliente.id,
      empresa: cliente.empresa,
      contratado: cliente.contratado,
      listos: docs.filter((d) => d.estado === 'listo').length,
      total: docs.length,
    }
  })
  // What is closest to done first: in review, then drafts, then not started.
  const order = { revision: 0, borrador: 1, pendiente: 2 } as Record<string, number>
  mios.sort((a, b) => order[a.estado]! - order[b.estado]!)
  return { clientes: summary, mios }
})
