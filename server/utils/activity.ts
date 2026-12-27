/**
 * Writes one `activityLog` row — called from the task/approval/document
 * mutation endpoints right after the state change that's actually worth
 * surfacing in the admin "Clientes y proyectos" feed. `eventType` stays a
 * narrow union here (display text is rendered from `payload` client-side,
 * per schema.ts's own comment) so a new call site can't typo the string.
 */
import { useDatabase } from '../database'
import { activityLog } from '../database/schema'

/** `visibleToClient` marks whether the event may appear in the client's own portal feed
 * (`GET /api/activity/cliente`). Rows written before this flag existed have no value and are
 * treated as team-only — the safe default. */
export type ActivityEvent =
  | { eventType: 'task.completed'; payload: { title: string; visibleToClient: boolean } }
  | { eventType: 'document.uploaded'; payload: { fileName: string; visibleToClient: boolean } }
  | {
      eventType: 'approval.resolved'
      payload: { title: string; status: 'approved' | 'changes_requested' }
    }
  /** The project reached a station of its route — always for the client to see. */
  | { eventType: 'phase.reached'; payload: { nombre: string } }
  | { eventType: 'milestone.completed'; payload: { nombre: string } }
  /** Collections and closure (server/utils/collections.ts) — for the client to see. */
  | { eventType: 'billing.suspended'; payload: Record<string, never> }
  | { eventType: 'billing.resumed'; payload: Record<string, never> }
  | { eventType: 'payment.registered'; payload: { concept: string } }
  | { eventType: 'service.canceled'; payload: { motivo: string; accesoHasta: string } }
  | { eventType: 'service.reactivated'; payload: Record<string, never> }
  | { eventType: 'offboarding.delivered'; payload: Record<string, never> }
  | { eventType: 'change.requested'; payload: { title: string } }
  /** A message in the client's Soporte thread. The client sees the team's
   * replies in its feed, not an echo of its own messages. */
  | {
      eventType: 'support.message'
      payload: { from: 'cliente' | 'equipo'; visibleToClient: boolean }
    }
  /** A notice sent to the client's contract email — the team's record of it
   * ("Comunicaciones enviadas"); never shown in the client's feed. */
  | {
      eventType: 'notice.sent'
      payload: { tipo: string; asunto: string; para: string; entregado: boolean }
    }

export async function logActivity(
  db: Pick<ReturnType<typeof useDatabase>, 'insert'>,
  params: { clienteId: string; actorId: string | null } & ActivityEvent
) {
  await db.insert(activityLog).values(params)
}

/** What happens to the client's own account is for the client to see. */
const CLIENT_VISIBLE_EVENTS = new Set([
  'billing.suspended',
  'billing.resumed',
  'payment.registered',
  'service.canceled',
  'service.reactivated',
  'offboarding.delivered',
  'change.requested',
])

/** Whether an `activityLog` row may appear in the client's own portal feed. Approvals are
 * always the client's own decision; task/document events need `visibleToClient === true`
 * (rows written before the flag existed are treated as team-only). */
export function isClientVisibleEvent(row: { eventType: string; payload: unknown }): boolean {
  if (row.eventType === 'approval.resolved') return true
  // The route is the client's own project map; its events are for the client.
  if (row.eventType === 'phase.reached' || row.eventType === 'milestone.completed') return true
  if (CLIENT_VISIBLE_EVENTS.has(row.eventType)) return true
  const payload = row.payload as { visibleToClient?: unknown } | null
  return payload?.visibleToClient === true
}
