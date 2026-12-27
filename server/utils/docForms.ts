/**
 * A client's documents (`client_doc_forms`): the list its project calls for,
 * merged with what the team has started.
 */
import { asc, eq } from 'drizzle-orm'

import {
  type ClientDoc,
  type DocKindId,
  isDocKind,
  requiredDocKinds,
} from '../../app/config/docCatalog'
import { toDay } from '../../app/utils/collections'
import type { useDatabase } from '../database'
import { clientDocForms, clientes, profiles, teamMembers } from '../database/schema'
import { Errors } from '../lib'

type Db = ReturnType<typeof useDatabase>
type DocRow = typeof clientDocForms.$inferSelect

export interface DocClient {
  id: string
  empresa: string
  contacto: string
  contratado: string[]
  docsExtra: string[]
}

/** Team members who can be given a document, with the role that decides which.
 * An account created before team cards existed has no short name (`corto`). */
export function loadDocTeam(db: Db) {
  return db
    .select({ id: profiles.id, corto: teamMembers.corto, teamRole: profiles.teamRole })
    .from(profiles)
    .leftJoin(teamMembers, eq(teamMembers.id, profiles.id))
    .where(eq(profiles.role, 'equipo'))
    .orderBy(asc(profiles.createdAt))
}

/** A row counts once someone moved it past "nobody has started it". */
const started = (row: DocRow) => row.estado !== 'pendiente'

/**
 * The documents of one client: everything its contract and the team's additions
 * call for, plus anything already started even if no longer required (work is
 * never hidden by a contract change).
 */
export function mergeClientDocs(
  cliente: DocClient,
  rows: DocRow[],
  names: Map<string, string | null>
): ClientDoc[] {
  const byKind = new Map(rows.filter((r) => isDocKind(r.kind)).map((r) => [r.kind, r]))
  const required = requiredDocKinds(cliente.contratado, cliente.docsExtra)
  const withoutExtras = new Set(requiredDocKinds(cliente.contratado))
  const kinds = [
    ...required,
    ...rows.filter((r) => started(r) && isDocKind(r.kind)).map((r) => r.kind as DocKindId),
  ]
  return [...new Set(kinds)].map((kind) => {
    const row = byKind.get(kind)
    return {
      kind,
      estado: row?.estado ?? 'pendiente',
      assignedTo: row?.assignedTo ?? null,
      authorName: (row?.authorId && names.get(row.authorId)) || null,
      fecha: row?.stateAt ? toDay(row.stateAt) : null,
      removable: !withoutExtras.has(kind) && (!row || !started(row)),
    }
  })
}

export async function loadDocClient(db: Db, clienteId: string): Promise<DocClient> {
  const [cliente] = await db
    .select({
      id: clientes.id,
      empresa: clientes.empresa,
      contacto: clientes.contacto,
      contratado: clientes.contratado,
      docsExtra: clientes.docsExtra,
    })
    .from(clientes)
    .where(eq(clientes.id, clienteId))
  if (!cliente) throw Errors.notFound('Client not found')
  return cliente
}

export async function loadClientDocs(db: Db, clienteId: string) {
  const [cliente, rows, team] = await Promise.all([
    loadDocClient(db, clienteId),
    db.select().from(clientDocForms).where(eq(clientDocForms.clienteId, clienteId)),
    loadDocTeam(db),
  ])
  const names = new Map(team.map((m) => [m.id, m.corto]))
  return { cliente, docs: mergeClientDocs(cliente, rows, names), team }
}
