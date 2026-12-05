/**
 * Writes one `activityLog` row — called from the task/approval/document
 * mutation endpoints right after the state change that's actually worth
 * surfacing in the admin "Clientes y proyectos" feed. `eventType` stays a
 * narrow union here (display text is rendered from `payload` client-side,
 * per schema.ts's own comment) so a new call site can't typo the string.
 */
import { useDatabase } from '../database'
import { activityLog } from '../database/schema'

export type ActivityEvent =
  | { eventType: 'task.completed'; payload: { title: string } }
  | { eventType: 'document.uploaded'; payload: { fileName: string } }
  | {
      eventType: 'approval.resolved'
      payload: { title: string; status: 'approved' | 'changes_requested' }
    }

export async function logActivity(
  db: ReturnType<typeof useDatabase>,
  params: { clienteId: string; actorId: string | null } & ActivityEvent
) {
  await db.insert(activityLog).values(params)
}
