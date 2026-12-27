/**
 * Collections and closure on the server: reading where each client stands and
 * the state changes the Terms and Conditions define. The rules themselves are
 * pure functions in app/utils/collections.ts.
 */
import { and, eq, inArray } from 'drizzle-orm'

import {
  accountState,
  addDays,
  addMonth,
  CANCEL_AFTER_NOTICE_DAYS,
  collectionStanding,
  overdueDays,
  toDay,
} from '../../app/utils/collections'
import type { useDatabase } from '../database'
import { logActivity } from './activity'
import { clientBillingStatus, clientes, invoices } from '../database/schema'
import { Errors } from '../lib'
import { sendNotice } from '../lib/make'

type Db = ReturnType<typeof useDatabase>

export type BillingStatusRow = typeof clientBillingStatus.$inferSelect

export async function loadCliente(db: Db, clienteId: string) {
  const [cliente] = await db
    .select({
      id: clientes.id,
      empresa: clientes.empresa,
      contacto: clientes.contacto,
      correo: clientes.correo,
    })
    .from(clientes)
    .where(eq(clientes.id, clienteId))
    .limit(1)
  if (!cliente) throw Errors.notFound('Client not found')
  return cliente
}

/** Each client's overdue invoices (oldest first), billing status row and stage. */
export async function loadStandings(db: Db, clienteIds: string[], now = new Date()) {
  const today = toDay(now)
  const [statusRows, openInvoices] = clienteIds.length
    ? await Promise.all([
        db
          .select()
          .from(clientBillingStatus)
          .where(inArray(clientBillingStatus.clienteId, clienteIds)),
        db
          .select()
          .from(invoices)
          .where(and(inArray(invoices.clienteId, clienteIds), eq(invoices.status, 'open'))),
      ])
    : [[], []]

  return new Map(
    clienteIds.map((clienteId) => {
      const status = statusRows.find((row) => row.clienteId === clienteId) ?? null
      const overdue = openInvoices
        .filter((invoice) => invoice.clienteId === clienteId)
        .map((invoice) => ({ invoice, days: overdueDays(invoice, today) }))
        .filter((row): row is { invoice: typeof row.invoice; days: number } => row.days !== null)
        .sort((a, b) => b.days - a.days)
      const standing = collectionStanding(
        {
          canceledAt: status?.canceledAt ?? null,
          firstNoticeAt: status?.firstNoticeAt ?? null,
          overdue: overdue.map((row) => row.days),
        },
        today
      )
      return [clienteId, { status, overdue, standing }] as const
    })
  )
}

/** Each client's account state, for the chip next to its name in team lists. */
export async function loadAccountStates(db: Db, clienteIds: string[]) {
  const rows = clienteIds.length
    ? await db
        .select({
          clienteId: clientBillingStatus.clienteId,
          suspendedAt: clientBillingStatus.suspendedAt,
          canceledAt: clientBillingStatus.canceledAt,
        })
        .from(clientBillingStatus)
        .where(inArray(clientBillingStatus.clienteId, clienteIds))
    : []
  return new Map(rows.map((row) => [row.clienteId, accountState(row)] as const))
}

export async function loadStanding(db: Db, clienteId: string, now = new Date()) {
  return (await loadStandings(db, [clienteId], now)).get(clienteId)!
}

async function setStatus(db: Db, clienteId: string, values: Partial<BillingStatusRow>) {
  await db
    .insert(clientBillingStatus)
    .values({ clienteId, ...values })
    .onConflictDoUpdate({ target: clientBillingStatus.clienteId, set: values })
}

/** First notice: the client is told, and its activities are suspended. */
export async function sendFirstNotice(db: Db, clienteId: string, actorId: string) {
  const cliente = await loadCliente(db, clienteId)
  const { overdue } = await loadStanding(db, clienteId)
  const now = new Date()
  await setStatus(db, clienteId, { firstNoticeAt: now, suspendedAt: now })
  await logActivity(db, { clienteId, actorId, eventType: 'billing.suspended', payload: {} })
  return sendNotice(db, {
    cliente,
    actorId,
    tipo: 'cobranza.aviso1',
    asunto: 'Aviso de pago vencido y suspensión de actividades',
    extra: {
      facturas: overdue.map((row) => row.invoice.folio ?? row.invoice.concept),
      cancelacion: addDays(toDay(now), CANCEL_AFTER_NOTICE_DAYS),
    },
  })
}

/**
 * Ends a client's service: access stays open one month, the suspension (if any)
 * is replaced by the cancellation, and the closing hand-over starts empty.
 */
export async function cancelService(
  db: Db,
  clienteId: string,
  actorId: string,
  reason: 'falta de pago' | 'solicitud del cliente',
  detail?: string | null
) {
  const cliente = await loadCliente(db, clienteId)
  const now = new Date()
  const accessUntil = addMonth(now)
  await setStatus(db, clienteId, {
    canceledAt: now,
    cancelReason: reason,
    cancelDetail: detail ?? null,
    accessUntil,
    suspendedAt: null,
    offboardingChecklist: {},
    offboardedAt: null,
    ...(reason === 'falta de pago' ? { secondNoticeAt: now } : {}),
  })
  await logActivity(db, {
    clienteId,
    actorId,
    eventType: 'service.canceled',
    payload: { motivo: reason, accesoHasta: toDay(accessUntil) },
  })
  return sendNotice(db, {
    cliente,
    actorId,
    tipo: reason === 'falta de pago' ? 'cobranza.cancelacion' : 'servicio.cancelado',
    asunto:
      reason === 'falta de pago'
        ? 'Cancelación del servicio por falta de pago'
        : 'Confirmación de cancelación de tu membresía',
    extra: { motivo: reason, accesoHasta: toDay(accessUntil) },
  })
}

/**
 * Registers a payment received outside Stripe (a transfer, for example). When it
 * was the last overdue invoice of a suspended client, the work resumes.
 */
export async function registerPayment(db: Db, invoiceId: string, actorId: string) {
  const [invoice] = await db.select().from(invoices).where(eq(invoices.id, invoiceId)).limit(1)
  if (!invoice) throw Errors.notFound('Invoice not found')
  if (invoice.status !== 'open') throw Errors.conflict('Only an open invoice can be marked as paid')

  await db.update(invoices).set({ status: 'paid' }).where(eq(invoices.id, invoice.id))
  await logActivity(db, {
    clienteId: invoice.clienteId,
    actorId,
    eventType: 'payment.registered',
    payload: { concept: invoice.concept },
  })

  const { status, overdue } = await loadStanding(db, invoice.clienteId)
  let resumed = false
  if (
    !overdue.length &&
    status &&
    !status.canceledAt &&
    (status.suspendedAt || status.firstNoticeAt)
  ) {
    resumed = !!status.suspendedAt
    await setStatus(db, invoice.clienteId, {
      firstNoticeAt: null,
      secondNoticeAt: null,
      suspendedAt: null,
    })
    if (resumed) {
      await logActivity(db, {
        clienteId: invoice.clienteId,
        actorId,
        eventType: 'billing.resumed',
        payload: {},
      })
      await sendNotice(db, {
        cliente: await loadCliente(db, invoice.clienteId),
        actorId,
        tipo: 'cobranza.reanudado',
        asunto: 'Recibimos tu pago: reanudamos tus actividades',
      })
    }
  }
  return { clienteId: invoice.clienteId, resumed }
}

export { setStatus as setBillingStatus }
