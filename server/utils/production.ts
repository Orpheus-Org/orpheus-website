/**
 * The content and production workspace's data: every client's content calendar,
 * scripts, shooting dates, campaigns and production files, loaded together (the
 * studio is small and the screens cross-reference each other).
 */
import { and, asc, desc, eq, inArray, isNotNull } from 'drizzle-orm'
import { z } from 'zod'

import {
  type ContentChannel,
  type ContentFormat,
  type ContentOwner,
  isMaterialFolder,
  PRODUCTION_ROLES,
  type ProductionState,
} from '../../app/config/production'
import { toDay } from '../../app/utils/collections'
import type { useDatabase } from '../database'
import {
  campaigns,
  clientes,
  contentPieces,
  documents,
  scripts,
  shoots,
  shootScripts,
} from '../database/schema'
import { Errors } from '../lib'
import type { AuthedProfile } from './auth'
import { requireTeamRole } from './auth'

type Db = ReturnType<typeof useDatabase>
type H3Event = Parameters<typeof getRouterParam>[0]

export const requireProduction = (profile: AuthedProfile) =>
  requireTeamRole(profile, ...PRODUCTION_ROLES)

export const daySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
export const hourSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM')

/** The route's `id`, which must be a row id (400 otherwise). */
export function idParam(event: H3Event): string {
  const parsed = z.string().uuid().safeParse(getRouterParam(event, 'id'))
  if (!parsed.success) throw Errors.badRequest('id must be a row id')
  return parsed.data
}

export async function requireClient(db: Db, clienteId: string) {
  const [cliente] = await db
    .select({ id: clientes.id, empresa: clientes.empresa })
    .from(clientes)
    .where(eq(clientes.id, clienteId))
  if (!cliente) throw Errors.notFound('Client not found')
  return cliente
}

const isMedia = (mimeType: string | null) => /^(image|video)\//.test(mimeType ?? '')

export async function loadProduction(db: Db): Promise<ProductionState> {
  const [clienteRows, pieceRows, scriptRows, shootRows, linkRows, campaignRows, fileRows] =
    await Promise.all([
      db
        .select({
          id: clientes.id,
          empresa: clientes.empresa,
          contacto: clientes.contacto,
          correo: clientes.correo,
          linea: clientes.linea,
        })
        .from(clientes)
        .orderBy(asc(clientes.empresa)),
      db.select().from(contentPieces).orderBy(asc(contentPieces.fecha)),
      db.select().from(scripts).orderBy(desc(scripts.createdAt)),
      db.select().from(shoots).orderBy(asc(shoots.fecha), asc(shoots.hora)),
      db.select().from(shootScripts),
      db.select().from(campaigns).orderBy(asc(campaigns.createdAt)),
      db
        .select()
        .from(documents)
        .where(isNotNull(documents.bucketPath))
        .orderBy(desc(documents.createdAt)),
    ])
  return {
    clientes: clienteRows,
    piezas: pieceRows.map((row) => ({
      id: row.id,
      clienteId: row.clienteId,
      titulo: row.titulo,
      formato: row.formato as ContentFormat,
      canal: row.canal as ContentChannel,
      etapa: row.etapa,
      fecha: row.fecha,
      responsable: row.responsable as ContentOwner,
    })),
    guiones: scriptRows.map((row) => ({
      id: row.id,
      clienteId: row.clienteId,
      pieceId: row.pieceId,
      titulo: row.titulo,
      formato: row.formato as ContentFormat,
      canal: row.canal as ContentChannel,
      estado: row.estado,
      duracion: row.duracion,
      gancho: row.gancho,
      cta: row.cta,
      notas: row.notas,
      escenas: row.escenas,
    })),
    rodajes: shootRows.map((row) => ({
      id: row.id,
      clienteId: row.clienteId,
      tipo: row.tipo,
      titulo: row.titulo,
      fecha: row.fecha,
      hora: row.hora,
      duracion: row.duracion,
      lugar: row.lugar,
      notas: row.notas,
      hecho: row.hecho,
      guiones: linkRows.filter((link) => link.shootId === row.id).map((link) => link.scriptId),
    })),
    campanas: campaignRows.map((row) => ({
      id: row.id,
      clienteId: row.clienteId,
      nombre: row.nombre,
      canal: row.canal,
      estado: row.estado,
      inicio: row.inicio,
      resultado: row.resultado,
    })),
    // Production's files: what sits in its four folders, plus the photos and
    // video that reached the client's folder some other way (the client's own
    // uploads, deliverables shared from the client's page).
    material: fileRows
      .filter((row) =>
        row.direction === 'team_upload'
          ? isMaterialFolder(row.category) || (row.visibleToClient && isMedia(row.mimeType))
          : isMedia(row.mimeType)
      )
      .map((row) => ({
        id: row.id,
        clienteId: row.clienteId,
        deCliente: row.direction === 'client_upload',
        carpeta: row.category,
        nombre: row.fileName ?? row.category,
        mimeType: row.mimeType,
        bucketPath: row.bucketPath!,
        visible: row.visibleToClient,
        status: row.status === 'requested' ? 'uploaded' : row.status,
        scriptId: row.scriptId,
        fecha: toDay(row.createdAt),
      })),
  }
}

export async function loadScript(db: Db, id: string) {
  const [script] = await db.select().from(scripts).where(eq(scripts.id, id))
  if (!script) throw Errors.notFound('Script not found')
  return script
}

/** A recorded script moves its calendar piece along, if the piece was not
 * that far yet. */
export async function markPiecesRecorded(db: Pick<Db, 'update'>, pieceIds: string[]) {
  if (!pieceIds.length) return
  await db
    .update(contentPieces)
    .set({ etapa: 'grabado' })
    .where(
      and(inArray(contentPieces.id, pieceIds), inArray(contentPieces.etapa, ['idea', 'guion']))
    )
}
