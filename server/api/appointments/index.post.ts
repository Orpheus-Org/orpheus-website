import { eq } from 'drizzle-orm'
import { z } from 'zod'

import {
  APPOINTMENT_DURATIONS,
  APPOINTMENT_MODE_LABELS,
  APPOINTMENT_MODES,
  APPOINTMENT_TYPE_LABELS,
  APPOINTMENT_TYPES,
  isOpenStage,
  LEAD_STAGES,
} from '../../../app/config/sales'
import { useDatabase } from '../../database'
import { appointments, leads } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile } from '../../utils/auth'
import { loadLead, loadSales, requireSales } from '../../utils/sales'
import { validateBody } from '../../utils/validation'

const bodySchema = z.object({
  leadId: z.string().uuid(),
  tipo: z.enum(APPOINTMENT_TYPES),
  modalidad: z.enum(APPOINTMENT_MODES),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM'),
  duracion: z
    .number()
    .int()
    .refine((n) => (APPOINTMENT_DURATIONS as readonly number[]).includes(n), {
      message: 'Use 30, 60 or 90 minutes',
    })
    .default(60),
  notas: z.string().trim().max(1000).default(''),
})

/**
 * Books an appointment with an open prospect. The appointment becomes the
 * prospect's next action, and a diagnosis moves it to "diagnóstico agendado" if
 * it was not that far yet. Answers with the whole workspace plus the new
 * appointment's id.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireSales(profile)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const lead = await loadLead(db, body.leadId)
  if (!isOpenStage(lead.etapa)) throw Errors.conflict('This prospect is already closed')

  const id = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(appointments)
      .values({ ...body, createdBy: profile.userId })
      .returning({ id: appointments.id })
    const before = (stage: (typeof LEAD_STAGES)[number]) =>
      LEAD_STAGES.indexOf(lead.etapa) < LEAD_STAGES.indexOf(stage)
    await tx
      .update(leads)
      .set({
        accion: `${APPOINTMENT_TYPE_LABELS[body.tipo]} · ${APPOINTMENT_MODE_LABELS[body.modalidad]}`,
        fechaAccion: body.fecha,
        ...(body.tipo === 'diagnostico' && before('diagnostico') && { etapa: 'diagnostico' }),
        updatedAt: new Date(),
      })
      .where(eq(leads.id, lead.id))
    return created!.id
  })
  setResponseStatus(event, 201)
  return { ...(await loadSales(db)), citaId: id }
})
