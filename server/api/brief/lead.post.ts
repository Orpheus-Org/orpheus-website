import { and, count, eq, gt, isNull, sql } from 'drizzle-orm'
import { z } from 'zod'

import {
  APPOINTMENT_MODE_LABELS,
  APPOINTMENT_TYPE_LABELS,
  LEAD_STAGES,
} from '../../../app/config/sales'
import { BRIEF_DURACION_MIN, BRIEF_ZONA } from '../../../app/utils/clientBrief'
import { useDatabase } from '../../database'
import { appointments, leads } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { buildBriefAnswersSchema } from '../../utils/briefAnswers'
import { validateBody } from '../../utils/validation'

/** Anonymous visitors write here, so everything is bounded. */
const bodySchema = z.object({
  answers: buildBriefAnswersSchema({ text: 3000, options: 30 }),
  /** The slot the visitor picked for the diagnosis, Mexico City wall clock. */
  cita: z
    .object({
      fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    })
    .optional(),
})

/** New prospects the site may create per hour, all visitors together. A flood
 * past this is refused instead of filling the sales board. */
const HOURLY_CAP = 40
/** A second submission from the same contact within this window updates the
 * prospect it already made (the visitor went back and changed an answer, or
 * picked a slot after sending). */
const SAME_VISIT_MS = 24 * 60 * 60 * 1000

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: BRIEF_ZONA }).format(new Date())
const addDays = (day: string, n: number) =>
  new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

/**
 * The public Client Brief ("agenda tu diagnóstico") lands on the sales board as
 * a prospect, with its answers; picking a slot books the diagnosis. No session:
 * the answer never says whether the contact was already known.
 */
export default defineApiHandler(async (event) => {
  const { answers, cita } = await validateBody(event, bodySchema)
  const text = (key: string) => String((answers as Record<string, unknown>)[key] ?? '').trim()
  const empresa = text('empresa').slice(0, 120)
  const contacto = text('nombre').slice(0, 120)
  const correo = text('correo').toLowerCase().slice(0, 200)
  const whatsapp = text('whatsapp').slice(0, 40)
  if (!empresa || !contacto || (!correo && !whatsapp))
    throw Errors.validation('A name, a company and an email or WhatsApp are required')
  if (correo && !z.string().email().safeParse(correo).success)
    throw Errors.validation('That email does not look right')
  if (cita && (cita.fecha < today() || cita.fecha > addDays(today(), 60)))
    throw Errors.validation('Pick a day within the next two months')

  const db = useDatabase()
  const since = new Date(Date.now() - SAME_VISIT_MS)
  const [known] = await db
    .select()
    .from(leads)
    .where(
      and(
        eq(leads.origen, 'sitio'),
        isNull(leads.clienteId),
        gt(leads.briefAt, since),
        sql`lower(${leads.empresa}) = ${empresa.toLowerCase()}`,
        correo ? eq(leads.correo, correo) : eq(leads.whatsapp, whatsapp)
      )
    )
    .limit(1)

  if (!known) {
    const [recent] = await db
      .select({ n: count() })
      .from(leads)
      .where(and(eq(leads.origen, 'sitio'), gt(leads.createdAt, new Date(Date.now() - 3_600_000))))
    if ((recent?.n ?? 0) >= HOURLY_CAP) throw Errors.serviceUnavailable('Try again in a while')
  }

  await db.transaction(async (tx) => {
    const now = new Date()
    const contact = { contacto, correo: correo || null, whatsapp: whatsapp || null }
    let lead = known
    if (lead) {
      await tx
        .update(leads)
        .set({ ...contact, briefAnswers: answers, briefAt: now, updatedAt: now })
        .where(eq(leads.id, lead.id))
    } else {
      ;[lead] = await tx
        .insert(leads)
        .values({
          empresa,
          ...contact,
          origen: 'sitio',
          accion: 'Revisar su brief y hacer la primera llamada',
          fechaAccion: today(),
          briefAnswers: answers,
          briefAt: now,
        })
        .returning()
    }
    if (!cita || !lead) return

    // One slot per visitor: picking again moves it. Appointments the team booked
    // (`createdBy` set) are never touched from here.
    await tx
      .delete(appointments)
      .where(
        and(
          eq(appointments.leadId, lead.id),
          isNull(appointments.createdBy),
          eq(appointments.hecha, false)
        )
      )
    await tx.insert(appointments).values({
      leadId: lead.id,
      tipo: 'diagnostico',
      modalidad: 'videollamada',
      fecha: cita.fecha,
      hora: cita.hora,
      duracion: BRIEF_DURACION_MIN,
      notas: 'Agendada por el prospecto desde el sitio.',
    })
    const early = LEAD_STAGES.indexOf(lead.etapa) < LEAD_STAGES.indexOf('diagnostico')
    await tx
      .update(leads)
      .set({
        accion: `${APPOINTMENT_TYPE_LABELS.diagnostico} · ${APPOINTMENT_MODE_LABELS.videollamada}`,
        fechaAccion: cita.fecha,
        ...(early && { etapa: 'diagnostico' }),
        updatedAt: now,
      })
      .where(eq(leads.id, lead.id))
  })

  setResponseStatus(event, 201)
  return { received: true }
})
