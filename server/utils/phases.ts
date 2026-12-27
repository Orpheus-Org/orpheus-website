/**
 * Reading and keeping consistent a client's project route (`project_phases` +
 * `project_milestones`). Every endpoint under `/api/phases` and
 * `/api/milestones` goes through here, so the rule "finished phases first, then
 * at most one current phase, then the ones ahead" holds whatever was edited.
 */
import { asc, eq, inArray } from 'drizzle-orm'

import { type RoutePhase, statesFor } from '../../app/utils/projectRoute'
import type { useDatabase } from '../database'
import { projectMilestones, projectPhases } from '../database/schema'

type Db = ReturnType<typeof useDatabase>
/** `Db` or a transaction of it — both can run the queries below. */
type Queryable = Pick<Db, 'select' | 'update'>

/** Phases in route order, each with its milestones in order. */
export async function loadRoutes(db: Queryable, clienteIds: string[]) {
  const routes = new Map<string, RoutePhase[]>(clienteIds.map((id) => [id, []]))
  if (!clienteIds.length) return routes

  const phases = await db
    .select()
    .from(projectPhases)
    .where(inArray(projectPhases.clienteId, clienteIds))
    .orderBy(asc(projectPhases.orden), asc(projectPhases.createdAt))
  if (!phases.length) return routes

  const milestones = await db
    .select()
    .from(projectMilestones)
    .where(
      inArray(
        projectMilestones.phaseId,
        phases.map((p) => p.id)
      )
    )
    .orderBy(asc(projectMilestones.orden), asc(projectMilestones.createdAt))

  for (const phase of phases)
    routes.get(phase.clienteId)!.push({
      id: phase.id,
      nombre: phase.nombre,
      estado: phase.estado,
      milestones: milestones
        .filter((m) => m.phaseId === phase.id)
        .map((m) => ({ id: m.id, nombre: m.nombre, done: m.done, fecha: m.fecha })),
    })
  return routes
}

export async function loadRoute(db: Queryable, clienteId: string): Promise<RoutePhase[]> {
  return (await loadRoutes(db, [clienteId])).get(clienteId) ?? []
}

/**
 * Rewrites every phase's state so the route is consistent with `currentIndex`
 * being where the project is (`>= length` = everything finished). Without
 * `currentIndex`, keeps the phases already finished and makes the first
 * unfinished one current — what adding or removing a phase needs.
 * Returns the phase that became current by this call, if any.
 */
export async function settleRoute(db: Queryable, clienteId: string, currentIndex?: number) {
  const phases = await db
    .select()
    .from(projectPhases)
    .where(eq(projectPhases.clienteId, clienteId))
    .orderBy(asc(projectPhases.orden), asc(projectPhases.createdAt))

  const firstOpen = phases.findIndex((p) => p.estado !== 'hecha')
  const index = currentIndex ?? (firstOpen === -1 ? phases.length : firstOpen)
  const states = statesFor(phases.length, index)

  let becameCurrent: (typeof phases)[number] | null = null
  for (const [i, phase] of phases.entries()) {
    if (phase.estado === states[i] && phase.orden === i) continue
    if (states[i] === 'actual' && phase.estado !== 'actual') becameCurrent = phase
    await db
      .update(projectPhases)
      .set({ estado: states[i], orden: i })
      .where(eq(projectPhases.id, phase.id))
  }
  return becameCurrent
}
