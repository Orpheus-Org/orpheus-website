/**
 * Notices to a client, through Make.
 *
 * Every notice the Terms and Conditions call for goes to the client's contract
 * email. The portal does not send email itself: it posts the event to one Make
 * webhook (the "Portal Orpheus → Central" scenario), which routes it. The URL is
 * a server-side secret (`MAKE_WEBHOOK_URL`) and never reaches the browser.
 *
 * A notice is always recorded in the portal ("Comunicaciones enviadas"), with
 * whether Make accepted it, so the team can see a notice that did not go out.
 */
import type { useDatabase } from '../database'
import { env } from '../env'
import { logActivity } from '../utils/activity'

export interface NoticeRecipient {
  id: string
  empresa: string
  contacto: string
  correo: string
}

const TIMEOUT_MS = 5000

/** Posts one event to Make. Never throws: a notice that cannot be delivered
 * must not undo the change it reports. */
async function postToMake(body: Record<string, unknown>): Promise<boolean> {
  if (!env.MAKE_WEBHOOK_URL) return false
  try {
    const response = await fetch(env.MAKE_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return response.ok
  } catch {
    return false
  }
}

/**
 * Tells the team something happened in a client's portal (a support message,
 * for example). Not a notice to the client, so nothing is recorded under
 * "Comunicaciones enviadas". Only who and what kind: the text itself stays in
 * the portal.
 */
export function notifyTeam(
  evento: string,
  cliente: Pick<NoticeRecipient, 'id' | 'empresa'>,
  extra?: Record<string, unknown>
): Promise<boolean> {
  return postToMake({
    evento,
    fecha: new Date().toISOString().slice(0, 10),
    cliente,
    ...extra,
  })
}

export async function sendNotice(
  db: Pick<ReturnType<typeof useDatabase>, 'insert'>,
  params: {
    cliente: NoticeRecipient
    actorId: string | null
    /** Event name Make routes on, e.g. `cobranza.aviso1`. */
    tipo: string
    asunto: string
    extra?: Record<string, unknown>
  }
): Promise<{ entregado: boolean }> {
  const { cliente, tipo, asunto } = params
  const entregado = await postToMake({
    evento: tipo,
    fecha: new Date().toISOString().slice(0, 10),
    cliente,
    asunto,
    ...params.extra,
  })
  await logActivity(db, {
    clienteId: cliente.id,
    actorId: params.actorId,
    eventType: 'notice.sent',
    payload: { tipo, asunto, para: cliente.correo, entregado },
  })
  return { entregado }
}
