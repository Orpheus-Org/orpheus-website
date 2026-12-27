/**
 * The sales workspace's vocabulary and arithmetic (portal prototype, `V()` and
 * its helpers): the stages of a prospect, how warm it is, where it came from,
 * the kinds of appointment, and how a prospect's value and the seller's
 * commission are worked out.
 *
 * Plain TypeScript with no Vue/Nuxt imports: the server validates against the
 * same lists and the tests exercise the same functions.
 */
import { TARIFAS } from './tarifas'
import type { TeamRole } from './workspaceNav'

/** A prospect's path, in order. The last two are where it ends. */
export const LEAD_STAGES = [
  'nuevo',
  'contactado',
  'diagnostico',
  'propuesta',
  'negociacion',
  'ganado',
  'perdido',
] as const
export type LeadStage = (typeof LEAD_STAGES)[number]
export const isOpenStage = (stage: LeadStage) => stage !== 'ganado' && stage !== 'perdido'

export const LEAD_INTERESTS = ['caliente', 'tibio', 'frio'] as const
export type LeadInterest = (typeof LEAD_INTERESTS)[number]

export const LEAD_ORIGINS = [
  'sitio',
  'instagram',
  'referido',
  'whatsapp',
  'evento',
  'otro',
] as const
export type LeadOrigin = (typeof LEAD_ORIGINS)[number]

/** How a won membership is paid, which decides the commission rate. */
export const LEAD_PAYMENTS = ['mensual', 'anual'] as const
export type LeadPayment = (typeof LEAD_PAYMENTS)[number]

export const APPOINTMENT_TYPES = ['diagnostico', 'seguimiento', 'propuesta', 'cierre'] as const
export type AppointmentType = (typeof APPOINTMENT_TYPES)[number]
export const APPOINTMENT_MODES = ['videollamada', 'presencial', 'llamada'] as const
export type AppointmentMode = (typeof APPOINTMENT_MODES)[number]
export const APPOINTMENT_DURATIONS = [30, 60, 90] as const
/** Names as the team reads them, here and not in the locale file because the
 * server writes them too (an appointment becomes its prospect's next action). */
export const APPOINTMENT_TYPE_LABELS: Record<AppointmentType, string> = {
  diagnostico: 'Diagnóstico',
  seguimiento: 'Seguimiento',
  propuesta: 'Presentación de propuesta',
  cierre: 'Cierre',
}
export const APPOINTMENT_MODE_LABELS: Record<AppointmentMode, string> = {
  videollamada: 'Videollamada',
  presencial: 'Presencial',
  llamada: 'Llamada',
}

/** The sales workspace's screens, as sidebar ids (`TEAM_SECTIONS`). */
export type SalesSection = 'espacio' | 'pipeline' | 'briefs' | 'agenda' | 'tarifas' | 'comisiones'

/** Roles that work the pipeline, the agenda and commissions. */
export const SALES_ROLES: readonly TeamRole[] = ['ventas', 'direccion']
/** Roles that turn a won prospect into a client with a portal. */
export const LEAD_CONVERT_ROLES: readonly TeamRole[] = ['direccion']
/** Roles that set the commission percentages. */
export const COMMISSION_ADMIN_ROLES: readonly TeamRole[] = ['direccion']

/** Percent of each collected amount that goes to the seller. */
export interface CommissionScheme {
  mensual: number
  anual: number
}
export const DEFAULT_SCHEME: CommissionScheme = { mensual: 10, anual: 15 }
/** What is left after the commission is split this way (percent of the rest). */
export const REMAINDER_SPLIT = [
  { id: 'reserva', pct: 20 },
  { id: 'fundadora', pct: 40 },
  { id: 'cofundador', pct: 32 },
  { id: 'reinversion', pct: 8 },
] as const

export interface Lead {
  id: string
  empresa: string
  contacto: string
  correo: string | null
  whatsapp: string | null
  origen: LeadOrigin
  interes: LeadInterest
  etapa: LeadStage
  /** Catalog codes (services and memberships) the prospect is interested in. */
  items: string[]
  accion: string
  /** YYYY-MM-DD */
  fechaAccion: string | null
  notas: string
  /** What was actually collected, MXN before IVA. Only meaningful once won. */
  cobrado: number | null
  pago: LeadPayment
  /** The Client Brief it answered on the site, if it did. */
  brief: { fecha: string; answers: Record<string, string | string[]> } | null
  /** The client it became, once it has a portal. */
  clienteId: string | null
  createdAt: string
}
/** A Client Brief answered by a company that already is a client. */
export interface ClientBriefSummary {
  clienteId: string
  empresa: string
  contacto: string
  fecha: string
  /** `client` (from its portal), `admin` (the team typed it) or `sitio`. */
  origen: string | null
  answers: Record<string, string | string[]>
}
export interface Appointment {
  id: string
  leadId: string
  tipo: AppointmentType
  modalidad: AppointmentMode
  /** YYYY-MM-DD and HH:MM, wall clock in Mexico City. */
  fecha: string
  hora: string
  duracion: number
  notas: string
  hecha: boolean
}

/** Everything the sales workspace shows, as `GET /api/leads` answers it. */
export interface SalesState {
  leads: Lead[]
  citas: Appointment[]
  esquema: CommissionScheme
  /** Briefs answered by companies that already are clients. */
  briefsClientes: ClientBriefSummary[]
}

const PRICED = [...TARIFAS.servicios, ...TARIFAS.membresias]
export const catalogItem = (code: string) => PRICED.find((item) => item.cod === code)
export const isCatalogCode = (code: string) => PRICED.some((item) => item.cod === code)
export const CATALOG_CODES = PRICED.map((item) => item.cod) as [string, ...string[]]
export const isMembership = (code: string) => code.startsWith('MEM')
export const hasMembership = (lead: Pick<Lead, 'items'>) => lead.items.some(isMembership)

/**
 * What a prospect is worth, as a range: the sum of the price ranges of what it
 * is interested in; once won with an amount collected, that amount.
 */
export function leadValue(lead: Pick<Lead, 'etapa' | 'cobrado' | 'items'>): [number, number] {
  if (lead.etapa === 'ganado' && lead.cobrado) return [lead.cobrado, lead.cobrado]
  return lead.items.reduce<[number, number]>(
    (sum, code) => {
      const item = catalogItem(code)
      if (!item) return sum
      const [min, max] = 'precio' in item ? [item.precio, item.precio] : [item.min, item.max]
      return [sum[0] + min, sum[1] + max]
    },
    [0, 0]
  )
}

/** The rate that applies: the annual one only for a membership paid a year ahead. */
export function commissionPct(lead: Pick<Lead, 'items' | 'pago'>, scheme: CommissionScheme) {
  return hasMembership(lead) && lead.pago === 'anual' ? scheme.anual : scheme.mensual
}

/** The seller's commission on what was actually collected; `null` until an
 * amount is recorded. */
export function leadCommission(
  lead: Pick<Lead, 'items' | 'pago' | 'cobrado'>,
  scheme: CommissionScheme
): number | null {
  if (!lead.cobrado) return null
  return (lead.cobrado * commissionPct(lead, scheme)) / 100
}

/** A membership paid a year ahead: twelve months of its price, when it is the
 * only thing contracted (otherwise the seller types the amount). */
export function annualAmount(lead: Pick<Lead, 'items'>): number | null {
  if (lead.items.length !== 1) return null
  const item = catalogItem(lead.items[0]!)
  return item && 'precio' in item ? item.precio * 12 : null
}

/**
 * A Google Calendar link with the appointment filled in, for the seller to save
 * and invite the prospect. Times are Mexico City wall clock (`ctz`).
 */
export function calendarUrl(
  appointment: Pick<Appointment, 'fecha' | 'hora' | 'duracion' | 'notas'>,
  labels: { title: string; details: string }
): string {
  const [y, m, d] = appointment.fecha.split('-').map(Number) as [number, number, number]
  const [h, min] = appointment.hora.split(':').map(Number) as [number, number]
  const start = new Date(Date.UTC(y, m - 1, d, h, min))
  const end = new Date(start.getTime() + appointment.duracion * 60_000)
  const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').slice(0, 15)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: labels.title,
    dates: `${stamp(start)}/${stamp(end)}`,
    ctz: 'America/Mexico_City',
    details: labels.details,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}
