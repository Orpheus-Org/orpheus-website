import type { BriefCita, BriefEvento, BriefState, BriefSubmissionPayload } from '~/types/brief'

/**
 * Client Brief pure logic — ported from orpheus-mocks' Client Brief script
 * (`diasHabiles`, `finHora`, `linkCalendario`, `resumen`, validation). Kept as
 * plain functions (not store methods) so they're independently testable and so
 * the reactive state in useBriefStore stays thin.
 */

export const BRIEF_HORARIOS = ['10:00', '11:00', '12:00', '13:00', '16:00', '17:00']
export const BRIEF_DURACION_MIN = 60
export const BRIEF_DIAS_A_MOSTRAR = 10
export const BRIEF_ZONA = 'America/Mexico_City'

/** Next `BRIEF_DIAS_A_MOSTRAR` weekdays (Mon–Fri), computed in `BRIEF_ZONA` via
 * Intl.DateTimeFormat to avoid local-timezone drift, exactly like the mock. */
export function diasHabiles(): Date[] {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: BRIEF_ZONA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = formatter.formatToParts(new Date())
  const y = Number(parts.find((p) => p.type === 'year')!.value)
  const m = Number(parts.find((p) => p.type === 'month')!.value)
  const d = Number(parts.find((p) => p.type === 'day')!.value)
  // Noon UTC, not midnight: midnight UTC for a given calendar date is already
  // the *previous* calendar day in any negative-UTC-offset zone (Mexico City
  // included), which silently shifts every date (and its weekday) back by
  // one once formatted with `timeZone: BRIEF_ZONA` — noon UTC stays within
  // the same calendar day for every real-world timezone offset.
  const today = new Date(Date.UTC(y, m - 1, d, 12))

  const dias: Date[] = []
  const cursor = new Date(today)
  while (dias.length < BRIEF_DIAS_A_MOSTRAR) {
    cursor.setUTCDate(cursor.getUTCDate() + 1)
    const weekday = cursor.getUTCDay()
    if (weekday !== 0 && weekday !== 6) dias.push(new Date(cursor))
  }
  return dias
}

/** `"HH:MM"` + `BRIEF_DURACION_MIN` minutes, string arithmetic (no Date object),
 * matching the mock exactly. */
export function finHora(hora: string): string {
  const [h, m] = hora.split(':').map(Number)
  const total = h! * 60 + m! + BRIEF_DURACION_MIN
  const hh = Math.floor(total / 60) % 24
  const mm = total % 60
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

function iso(d: Date): string {
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`
}

/** `es-MX` short weekday + day + month, trailing periods stripped.
 * `diasHabiles()` builds each `Date` as UTC midnight representing a calendar
 * day in `BRIEF_ZONA` — formatting must pin that same `timeZone`, or a
 * negative-UTC-offset browser/system timezone renders the previous day (and,
 * since weekday shifts too, can surface a weekend `diasHabiles()` already
 * excluded). */
export function fmtCorto(d: Date): string {
  return new Intl.DateTimeFormat('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: BRIEF_ZONA,
  })
    .format(d)
    .replace(/\./g, '')
}

/** `es-MX` long weekday + day + month. See `fmtCorto` on why `timeZone` matters. */
export function fmtLargo(d: Date): string {
  return new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: BRIEF_ZONA,
  }).format(d)
}

const ETIQ: Record<keyof BriefState, string> = {
  nombre: 'Nombre completo',
  puesto: 'Puesto',
  empresa: 'Empresa',
  ciudad: 'Ciudad',
  correo: 'Correo',
  whatsapp: 'WhatsApp',
  web: 'Sitio web o redes',
  giro: 'Giro o industria',
  anios: 'Años operando',
  equipo: 'Tamaño del equipo',
  ticket: 'Ticket promedio',
  productos: 'Productos o servicios principales',
  cliente_ideal: 'Cliente ideal',
  motivo: 'Qué te trajo con nosotros',
  canales: 'Canales que usas hoy',
  herramientas: 'Herramientas que ya usas',
  servicios: 'En qué te podemos ayudar',
  problema: 'Problema principal',
  intentado: 'Qué has intentado antes',
  obj_3m: 'Objetivo a 3 meses',
  obj_12m: 'Objetivo a 12 meses',
  exito: 'Cómo sabremos que funcionó',
  inversion: 'Rango de inversión mensual',
  arranque: 'Fecha ideal de arranque',
  decision: 'Quién toma la decisión',
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/** Brief answers -> calendar-event description text, matching the mock's
 * line/block truncation (280 chars per line, 1800 chars total). */
export function resumen(respuestas: BriefState): string {
  const lines: string[] = []
  for (const key of Object.keys(ETIQ) as Array<keyof BriefState>) {
    const raw = respuestas[key]
    const value = Array.isArray(raw) ? raw.join(', ') : raw
    if (!value) continue
    lines.push(truncate(`${ETIQ[key]}: ${value}`, 280))
  }
  return truncate(lines.join('\n'), 1800)
}

export interface BriefRuntimeConfig {
  webhookUrl: string
  agendaUrl: string
  correoOrpheus: string
}

/** Google Calendar "create event" template URL. Deliberately keeps the mock's
 * naive-local-time + separate `ctz` param quirk rather than "fixing" it — that's
 * the format Google Calendar's template API actually expects. */
export function linkCalendario(
  respuestas: BriefState,
  cita: BriefCita,
  config: Pick<BriefRuntimeConfig, 'correoOrpheus'>
): string {
  if (!cita.dia || !cita.hora) return ''
  const d = iso(cita.dia)
  const ini = `${cita.hora.replace(':', '')}00`
  const fin = `${finHora(cita.hora).replace(':', '')}00`
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Diagnóstico · Orpheus Studio${respuestas.empresa ? ` × ${respuestas.empresa}` : ''}`,
    dates: `${d}T${ini}/${d}T${fin}`,
    ctz: BRIEF_ZONA,
    details: `Sesión de diagnóstico con Orpheus Studio. Te enviamos el enlace de la videollamada.\n\n— Client Brief —\n${resumen(respuestas)}`,
    location: 'Videollamada',
  })
  if (config.correoOrpheus) params.set('add', config.correoOrpheus)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Only the contact step has real validation in the mock — every other field is
 * optional/free-form. Returns the Spanish error sentence, or null if valid. */
export type BriefContactValidation =
  | { kind: 'missing'; fieldLabels: string[] }
  | { kind: 'email' }
  | null

/** Returns which locale-translated field labels are missing / whether the email
 * looks malformed — formatting the actual Spanish sentence (`brief.requiredError`
 * / `brief.emailError`) is the caller's job via `t()`, so this stays i18n-agnostic
 * like the rest of this file. `fieldLabels` are already-translated strings (passed
 * in by the caller) rather than raw field ids, since "Correo o WhatsApp" isn't a
 * single field — it's the mock's own OR-condition phrasing. */
export function validarContacto(
  respuestas: BriefState,
  fieldLabels: { nombre: string; empresa: string; correoOWhatsapp: string }
): BriefContactValidation {
  const faltan: string[] = []
  if (!respuestas.nombre.trim()) faltan.push(fieldLabels.nombre)
  if (!respuestas.empresa.trim()) faltan.push(fieldLabels.empresa)
  if (!respuestas.correo.trim() && !respuestas.whatsapp.trim())
    faltan.push(fieldLabels.correoOWhatsapp)
  if (faltan.length) return { kind: 'missing', fieldLabels: faltan }
  if (respuestas.correo.trim() && !EMAIL_RE.test(respuestas.correo.trim())) {
    return { kind: 'email' }
  }
  return null
}

/** Flattens BriefState into the payload shape the Make webhook receives (array
 * fields comma-joined, `cita` as "YYYYMMDD HH:MM"), matching the artifact's
 * `plano()`. Sent twice: `brief_enviado` when the brief is done, `cita_agendada`
 * once the client books a day — the second carries start/end in local time
 * (`BRIEF_ZONA`) so the Make scenario can create the event on Orpheus's calendar. */
export function toSubmissionPayload(
  respuestas: BriefState,
  cita: BriefCita,
  evento: BriefEvento,
  correoOrpheus: string
): BriefSubmissionPayload {
  const conCita = cita.dia && cita.hora
  const fecha = cita.dia
    ? `${cita.dia.getFullYear()}-${String(cita.dia.getMonth() + 1).padStart(2, '0')}-${String(cita.dia.getDate()).padStart(2, '0')}`
    : ''
  return {
    formulario: 'client_brief',
    evento,
    enviado: new Date().toISOString(),
    zona: BRIEF_ZONA,
    invitado_orpheus: correoOrpheus,
    nombre: respuestas.nombre,
    puesto: respuestas.puesto,
    empresa: respuestas.empresa,
    ciudad: respuestas.ciudad,
    correo: respuestas.correo,
    whatsapp: respuestas.whatsapp,
    web: respuestas.web,
    giro: respuestas.giro,
    anios: respuestas.anios,
    equipo: respuestas.equipo,
    ticket: respuestas.ticket,
    productos: respuestas.productos,
    cliente_ideal: respuestas.cliente_ideal,
    motivo: respuestas.motivo,
    canales: respuestas.canales.join(', '),
    herramientas: respuestas.herramientas,
    servicios: respuestas.servicios.join(', '),
    problema: respuestas.problema,
    intentado: respuestas.intentado,
    obj_3m: respuestas.obj_3m,
    obj_12m: respuestas.obj_12m,
    exito: respuestas.exito,
    inversion: respuestas.inversion,
    arranque: respuestas.arranque,
    decision: respuestas.decision,
    ...(conCita
      ? {
          cita: `${iso(cita.dia!)} ${cita.hora}`,
          cita_inicio: `${fecha}T${cita.hora}:00`,
          cita_fin: `${fecha}T${finHora(cita.hora!)}:00`,
          duracion_min: BRIEF_DURACION_MIN,
        }
      : {}),
    resumen: resumen(respuestas),
  }
}

/** POSTs to the configured Make.com webhook if one is set — fire-and-forget,
 * `no-cors`, errors swallowed, exactly like the mock. No-ops (resolves
 * immediately) when no webhook is configured, which is the current default. */
export async function submitBrief(
  payload: BriefSubmissionPayload,
  webhookUrl: string
): Promise<void> {
  if (!webhookUrl) return
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      body: new URLSearchParams(payload as unknown as Record<string, string>),
    })
  } catch {
    // Fire-and-forget — the mock swallows webhook errors too.
  }
}
