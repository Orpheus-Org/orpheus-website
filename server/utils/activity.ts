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

export async function logActivity(
  db: ReturnType<typeof useDatabase>,
  params: { clienteId: string; actorId: string | null } & ActivityEvent
) {
  await db.insert(activityLog).values(params)
}

/** Whether an `activityLog` row may appear in the client's own portal feed. Approvals are
 * always the client's own decision; task/document events need `visibleToClient === true`
 * (rows written before the flag existed are treated as team-only). */
export function isClientVisibleEvent(row: { eventType: string; payload: unknown }): boolean {
  if (row.eventType === 'approval.resolved') return true
  // The route is the client's own project map; its events are for the client.
  if (row.eventType === 'phase.reached' || row.eventType === 'milestone.completed') return true
  const payload = row.payload as { visibleToClient?: unknown } | null
  return payload?.visibleToClient === true
}
