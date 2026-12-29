import { and, asc, desc, eq, isNotNull } from 'drizzle-orm'

import { BILLING_ROLES } from '../../../../app/config/workspaceNav'
import { accessIsOpen, toDay } from '../../../../app/utils/collections'
import { useDatabase } from '../../../database'
import {
  activityLog,
  changeRequests,
  clientBillingStatus,
  clientes,
} from '../../../database/schema'
import { env } from '../../../env'
import { defineApiHandler } from '../../../lib'
import { requireProfile, requireTeamRole } from '../../../utils/auth'
import { loadStandings } from '../../../utils/collections'

const NOTICES_SHOWN = 10

/**
 * Everything the "Cobranza y cierres" panel shows (prototype `panelCobranza`):
 * clients with overdue invoices and the step each one is at, change requests
 * waiting for an answer, canceled services with their closing hand-over, and
 * the last notices sent.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...BILLING_ROLES)

  const db = useDatabase()
  const now = new Date()
  const clienteRows = await db
    .select({ id: clientes.id, empresa: clientes.empresa, correo: clientes.correo })
    .from(clientes)
    .orderBy(asc(clientes.createdAt))
  const empresaOf = new Map(clienteRows.map((c) => [c.id, c.empresa]))

  const [standings, pendingChanges, closures, notices] = await Promise.all([
    loadStandings(
      db,
      clienteRows.map((c) => c.id),
      now
    ),
    db
      .select()
      .from(changeRequests)
      .where(eq(changeRequests.status, 'submitted'))
      .orderBy(asc(changeRequests.createdAt)),
    db
      .select()
      .from(clientBillingStatus)
      .where(isNotNull(clientBillingStatus.canceledAt))
      .orderBy(desc(clientBillingStatus.canceledAt)),
    db
      .select({
        id: activityLog.id,
        clienteId: activityLog.clienteId,
        payload: activityLog.payload,
        createdAt: activityLog.createdAt,
      })
      .from(activityLog)
      .where(and(eq(activityLog.eventType, 'notice.sent')))
      .orderBy(desc(activityLog.createdAt))
      .limit(NOTICES_SHOWN),
  ])

  return {
    hoy: toDay(now),
    /** Whether notices are emailed (Make is connected) or only recorded here. */
    avisosPorCorreo: !!env.MAKE_WEBHOOK_URL,
    vencidos: clienteRows.flatMap((cliente) => {
      const { standing, overdue } = standings.get(cliente.id)!
      if (standing.stage === 'ok' || standing.stage === 'cancelado') return []
      return [
        {
          clienteId: cliente.id,
          empresa: cliente.empresa,
          stage: standing.stage,
          maxDays: standing.maxDays,
          daysToCancel: standing.daysToCancel,
          invoices: overdue.map(({ invoice, days }) => ({
            id: invoice.id,
            folio: invoice.folio,
            concept: invoice.concept,
            dueDate: invoice.dueDate,
            days,
          })),
        },
      ]
    }),
    cambios: pendingChanges.map((request) => ({
      id: request.id,
      clienteId: request.clienteId,
      empresa: empresaOf.get(request.clienteId) ?? '',
      type: request.type,
      title: request.title,
      detail: request.detail,
      createdAt: request.createdAt,
    })),
    cierres: closures.map((status) => ({
      clienteId: status.clienteId,
      empresa: empresaOf.get(status.clienteId) ?? '',
      canceledAt: status.canceledAt,
      cancelReason: status.cancelReason,
      accessUntil: status.accessUntil,
      accessOpen: accessIsOpen(status, now),
      checklist: status.offboardingChecklist as Record<string, boolean>,
      offboardedAt: status.offboardedAt,
    })),
    comunicaciones: notices.map((notice) => ({
      id: notice.id,
      empresa: empresaOf.get(notice.clienteId) ?? '',
      ...(notice.payload as { tipo: string; asunto: string; para: string; entregado: boolean }),
      createdAt: notice.createdAt,
    })),
  }
})
