/**
 * Collections and service closure, as the Terms and Conditions define them
 * (prototype: "Términos y condiciones: cobranza, cambios, cancelación,
 * offboarding y acceso"):
 *
 * - an invoice more than a month overdue → first notice by email and the
 *   client's activities are suspended;
 * - three weeks after that notice → formal notice of cancellation, and the
 *   client's closing hand-over (Client Offboarding) starts;
 * - paying does not happen by itself: registering the payment resumes the work;
 * - portal access stays open one month after a cancellation, then closes, and
 *   reactivating it is a decision someone makes, never automatic.
 *
 * Pure functions over days (`YYYY-MM-DD`, UTC), shared by the server, the team
 * panel and the client's notices.
 */

/** Days an invoice must be overdue before the first notice is due. */
export const FIRST_NOTICE_AFTER_DAYS = 30
/** Days between the first notice and the cancellation notice. */
export const CANCEL_AFTER_NOTICE_DAYS = 21

/** The closing hand-over's checklist, in order. */
export const OFFBOARDING_ITEMS = ['resumen', 'estado', 'accesos', 'documentacion', 'otra'] as const
export type OffboardingItem = (typeof OFFBOARDING_ITEMS)[number]

export const toDay = (date: Date | string) =>
  (typeof date === 'string' ? date : date.toISOString()).slice(0, 10)

export function daysBetween(fromDay: string, toDayValue: string): number {
  return Math.round(
    (Date.parse(`${toDayValue}T00:00:00Z`) - Date.parse(`${fromDay}T00:00:00Z`)) / 86_400_000
  )
}

export function addDays(day: string, n: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + n)
  return toDay(date)
}

export function addMonth(date: Date): Date {
  const next = new Date(date)
  next.setUTCMonth(next.getUTCMonth() + 1)
  return next
}

/** Days an invoice is overdue, or `null` when it is not: only an open invoice
 * whose due day has passed is overdue. */
export function overdueDays(
  invoice: { status: string; dueDate: Date | string | null },
  today: string
): number | null {
  if (invoice.status !== 'open' || !invoice.dueDate) return null
  const days = daysBetween(toDay(invoice.dueDate), today)
  return days > 0 ? days : null
}

/**
 * Where a client stands:
 * `ok` nothing overdue · `vencida` overdue, not yet a month · `aviso1` the first
 * notice is due · `espera` suspended, waiting out the three weeks · `aviso2`
 * the cancellation notice is due · `cancelado` the service has ended.
 */
export type CollectionStage = 'ok' | 'vencida' | 'aviso1' | 'espera' | 'aviso2' | 'cancelado'

export interface CollectionStanding {
  stage: CollectionStage
  /** Days overdue of the oldest overdue invoice (0 when none). */
  maxDays: number
  /** While `espera`: days left before the cancellation notice is due. */
  daysToCancel: number | null
}

export function collectionStanding(
  input: {
    canceledAt: Date | string | null
    firstNoticeAt: Date | string | null
    /** `overdueDays()` of each overdue invoice. */
    overdue: number[]
  },
  today: string
): CollectionStanding {
  const maxDays = input.overdue.length ? Math.max(...input.overdue) : 0
  if (input.canceledAt) return { stage: 'cancelado', maxDays, daysToCancel: null }
  if (!input.overdue.length) return { stage: 'ok', maxDays: 0, daysToCancel: null }
  if (input.firstNoticeAt) {
    const since = daysBetween(toDay(input.firstNoticeAt), today)
    return since >= CANCEL_AFTER_NOTICE_DAYS
      ? { stage: 'aviso2', maxDays, daysToCancel: 0 }
      : { stage: 'espera', maxDays, daysToCancel: CANCEL_AFTER_NOTICE_DAYS - since }
  }
  return {
    stage: maxDays > FIRST_NOTICE_AFTER_DAYS ? 'aviso1' : 'vencida',
    maxDays,
    daysToCancel: null,
  }
}

/** One client's standing as its portal reads it (`GET /api/billing/standing`). */
export interface AccountStanding {
  stage: CollectionStage
  /** The oldest overdue invoice. */
  overdue: { folio: string | null; concept: string; dueDate: string | null } | null
  suspendedSince: string | null
  cancelOn: string | null
  canceled: {
    at: string
    reason: string | null
    accessUntil: string | null
    offboarded: boolean
  } | null
}

/** Whether a client may still open the portal: always, unless its service was
 * canceled and the month of access after that has run out. */
export function accessIsOpen(
  status: { canceledAt: Date | string | null; accessUntil: Date | string | null } | null,
  now: Date
): boolean {
  if (!status?.canceledAt || !status.accessUntil) return true
  return now.getTime() <= new Date(status.accessUntil).getTime()
}

/** A client's account at a glance: working, paused for an unpaid invoice, or ended. */
export type AccountState = 'activa' | 'suspendido' | 'cancelado'

export function accountState(
  status: { suspendedAt: Date | string | null; canceledAt: Date | string | null } | null | undefined
): AccountState {
  if (status?.canceledAt) return 'cancelado'
  return status?.suspendedAt ? 'suspendido' : 'activa'
}

const longDayFormat = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
/** "13 nov 2026" for a day or timestamp; "—" when there is none. */
export function longDay(value: Date | string | null | undefined): string {
  return value ? longDayFormat.format(new Date(`${toDay(value)}T00:00:00Z`)) : '—'
}

/**
 * What happens to a client's account, as it reads in an activity feed: the
 * text key (under the feed's own i18n prefix) and the service-line color of its
 * dot. The payload's values go into the text as `concept`, `motivo`, `title`
 * and `fecha` (the day access closes).
 */
export const ACCOUNT_EVENTS = {
  'billing.suspended': { key: 'billingSuspended', line: 'estrategia' },
  'billing.resumed': { key: 'billingResumed', line: 'ia' },
  'payment.registered': { key: 'paymentRegistered', line: 'automatizacion' },
  'service.canceled': { key: 'serviceCanceled', line: 'estrategia' },
  'service.reactivated': { key: 'serviceReactivated', line: 'ia' },
  'offboarding.delivered': { key: 'offboardingDelivered', line: 'ia' },
  'change.requested': { key: 'changeRequested', line: 'contenido' },
  // Not about the account, but it reads the same way in a feed: one fixed line.
  'support.message': { key: 'supportMessage', line: 'desarrollo' },
} as const
export type AccountEventType = keyof typeof ACCOUNT_EVENTS

export interface AccountEventRow {
  eventType: AccountEventType
  payload: { concept?: string; motivo?: string; title?: string; accesoHasta?: string }
}

export function isAccountEvent<T extends { eventType: string }>(
  row: T
): row is T & AccountEventRow {
  return row.eventType in ACCOUNT_EVENTS
}

/** The text parameters of an account event; `escape` guards values shown as HTML. */
export function accountEventParams(row: AccountEventRow, escape: (value: string) => string) {
  const { concept = '', motivo = '', title = '', accesoHasta } = row.payload ?? {}
  return {
    concept: escape(concept),
    motivo: escape(motivo),
    title: escape(title),
    fecha: longDay(accesoHasta),
  }
}

export function offboardingReady(checklist: unknown): boolean {
  const done = (checklist ?? {}) as Record<string, unknown>
  return OFFBOARDING_ITEMS.every((item) => done[item] === true)
}
