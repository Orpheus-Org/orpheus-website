/**
 * The sales workspace's data: every prospect, every appointment and the
 * commission percentages, loaded together (the workspace is small and every
 * screen of it needs all three).
 */
import { asc, desc, eq } from 'drizzle-orm'

import {
  type AppointmentMode,
  type AppointmentType,
  type CommissionScheme,
  DEFAULT_SCHEME,
  type LeadOrigin,
  SALES_ROLES,
  type SalesState,
} from '../../app/config/sales'
import { toDay } from '../../app/utils/collections'
import type { useDatabase } from '../database'
import { appointments, clientBriefs, clientes, commissionScheme, leads } from '../database/schema'
import { Errors } from '../lib'
import type { AuthedProfile } from './auth'
import { requireTeamRole } from './auth'

type Db = ReturnType<typeof useDatabase>
type Answers = Record<string, string | string[]>

export const requireSales = (profile: AuthedProfile) => requireTeamRole(profile, ...SALES_ROLES)

export async function loadScheme(db: Db): Promise<CommissionScheme> {
  const [row] = await db.select().from(commissionScheme).where(eq(commissionScheme.id, 1))
  return row ? { mensual: row.mensual, anual: row.anual } : DEFAULT_SCHEME
}

export async function loadSales(db: Db): Promise<SalesState> {
  const [leadRows, citaRows, esquema, briefRows] = await Promise.all([
    db.select().from(leads).orderBy(desc(leads.createdAt)),
    db.select().from(appointments).orderBy(asc(appointments.fecha), asc(appointments.hora)),
    loadScheme(db),
    db
      .select({
        clienteId: clientes.id,
        empresa: clientes.empresa,
        contacto: clientes.contacto,
        submittedAt: clientBriefs.submittedAt,
        origen: clientBriefs.source,
        answers: clientBriefs.answers,
      })
      .from(clientBriefs)
      .innerJoin(clientes, eq(clientes.id, clientBriefs.clienteId))
      .where(eq(clientBriefs.status, 'submitted'))
      .orderBy(desc(clientBriefs.submittedAt)),
  ])
  return {
    leads: leadRows.map((row) => ({
      id: row.id,
      empresa: row.empresa,
      contacto: row.contacto,
      correo: row.correo,
      whatsapp: row.whatsapp,
      origen: row.origen as LeadOrigin,
      interes: row.interes,
      etapa: row.etapa,
      items: row.items,
      accion: row.accion,
      fechaAccion: row.fechaAccion,
      notas: row.notas,
      cobrado: row.cobrado,
      pago: row.pago,
      brief:
        row.briefAnswers && row.briefAt
          ? { fecha: toDay(row.briefAt), answers: row.briefAnswers as Answers }
          : null,
      clienteId: row.clienteId,
      createdAt: toDay(row.createdAt),
    })),
    citas: citaRows.map((row) => ({
      id: row.id,
      leadId: row.leadId,
      tipo: row.tipo as AppointmentType,
      modalidad: row.modalidad as AppointmentMode,
      fecha: row.fecha,
      hora: row.hora,
      duracion: row.duracion,
      notas: row.notas,
      hecha: row.hecha,
    })),
    esquema,
    briefsClientes: briefRows.map((row) => ({
      clienteId: row.clienteId,
      empresa: row.empresa,
      contacto: row.contacto,
      fecha: toDay(row.submittedAt ?? new Date()),
      origen: row.origen,
      answers: row.answers as Answers,
    })),
  }
}

export async function loadLead(db: Db, id: string) {
  const [lead] = await db.select().from(leads).where(eq(leads.id, id))
  if (!lead) throw Errors.notFound('Prospect not found')
  return lead
}
