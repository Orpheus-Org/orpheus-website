/**
 * Client Brief wizard — field catalog ported from orpheus-mocks' `PASOS` array,
 * mirrored by `locales/es.json`'s `brief.steps.*` copy (see app/types/locale.ts).
 */

export type BriefStepId = 'contact' | 'business' | 'situation' | 'needs' | 'goals' | 'investment'

/** One screen before the 6 form steps, one after the scheduling step. */
export type BriefScreen = 'intro' | BriefStepId | 'schedule' | 'thanks'

export interface BriefState {
  // contact
  nombre: string
  puesto: string
  empresa: string
  ciudad: string
  correo: string
  whatsapp: string
  web: string
  // business
  giro: string
  anios: string
  equipo: string
  ticket: string
  productos: string
  cliente_ideal: string
  // situation
  motivo: string
  canales: string[]
  herramientas: string
  // needs
  servicios: string[]
  problema: string
  intentado: string
  // goals
  obj_3m: string
  obj_12m: string
  exito: string
  // investment
  inversion: string
  arranque: string
  decision: string
}

export function createEmptyBriefState(): BriefState {
  return {
    nombre: '',
    puesto: '',
    empresa: '',
    ciudad: '',
    correo: '',
    whatsapp: '',
    web: '',
    giro: '',
    anios: '',
    equipo: '',
    ticket: '',
    productos: '',
    cliente_ideal: '',
    motivo: '',
    canales: [],
    herramientas: '',
    servicios: [],
    problema: '',
    intentado: '',
    obj_3m: '',
    obj_12m: '',
    exito: '',
    inversion: '',
    arranque: '',
    decision: '',
  }
}

export interface BriefCita {
  dia: Date | null
  hora: string | null
}

/**
 * The payload shape a future `server/api/brief` route (or, as the mock itself
 * does, a direct-from-browser POST to an external Make.com webhook — no backend
 * route required at all) would receive. Mirrors the mock's `plano()` output:
 * array fields are flattened to a comma-joined string, `cita` is `YYYYMMDD HH:MM`.
 * This type exists now per the landing-page plan ("typing interface for an API if
 * needed") — no route or DB table is implemented yet.
 */
/** `brief_enviado`: the brief is done (no date yet). `cita_agendada`: the client
 * picked a day/hour and opened the Google Calendar event. */
export type BriefEvento = 'brief_enviado' | 'cita_agendada'

export interface BriefSubmissionPayload {
  formulario: 'client_brief'
  evento: BriefEvento
  enviado: string
  zona: string
  /** Orpheus's address, added as a guest on the client's calendar event. */
  invitado_orpheus: string
  nombre: string
  puesto: string
  empresa: string
  ciudad: string
  correo: string
  whatsapp: string
  web: string
  giro: string
  anios: string
  equipo: string
  ticket: string
  productos: string
  cliente_ideal: string
  motivo: string
  canales: string
  herramientas: string
  servicios: string
  problema: string
  intentado: string
  obj_3m: string
  obj_12m: string
  exito: string
  inversion: string
  arranque: string
  decision: string
  /** "YYYYMMDD HH:MM", plus ISO-like local start/end for Make's calendar module. */
  cita?: string
  cita_inicio?: string
  cita_fin?: string
  duracion_min?: number
  /** Readable summary of every answer — the calendar event's description. */
  resumen: string
}
