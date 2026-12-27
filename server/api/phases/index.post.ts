import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'

import { PROJECT_MANAGER_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { clientes, projectMilestones, projectPhases } from '../../database/schema'
import { defineApiHandler, Errors } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { loadRoute, settleRoute } from '../../utils/phases'
import { validateBody } from '../../utils/validation'

const phaseSchema = z.object({
  nombre: z.string().trim().min(1).max(80),
  /** Milestone names to create with the phase. */
  hitos: z.array(z.string().trim().min(1).max(160)).max(30).optional(),
})
const bodySchema = z.object({
  clienteId: z.string().uuid(),
  /** One or more phases, appended to the end of the route in this order. */
  phases: z.array(phaseSchema).min(1).max(20),
})

/**
 * Adds phases to the end of a client's route (several at once, so adopting the
 * suggested route is one request). The first phase of an empty route becomes the
 * current one. Returns the whole route.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...PROJECT_MANAGER_ROLES)
  const body = await validateBody(event, bodySchema)

  const db = useDatabase()
  const [cliente] = await db
    .select({ id: clientes.id })
    .from(clientes)
    .where(eq(clientes.id, body.clienteId))
    .limit(1)
  if (!cliente) throw Errors.notFound('Client not found')

  await db.transaction(async (tx) => {
    const [{ next } = { next: 0 }] = await tx
      .select({ next: sql<number>`coalesce(max(${projectPhases.orden}) + 1, 0)::int` })
      .from(projectPhases)
      .where(eq(projectPhases.clienteId, body.clienteId))

    for (const [i, phase] of body.phases.entries()) {
      const [created] = await tx
        .insert(projectPhases)
        .values({ clienteId: body.clienteId, nombre: phase.nombre, orden: next + i })
        .returning({ id: projectPhases.id })
      if (phase.hitos?.length)
        await tx
          .insert(projectMilestones)
          .values(phase.hitos.map((nombre, orden) => ({ phaseId: created!.id, nombre, orden })))
    }
    await settleRoute(tx, body.clienteId)
  })

  setResponseStatus(event, 201)
  return loadRoute(db, body.clienteId)
})
