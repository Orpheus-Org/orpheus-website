import { desc } from 'drizzle-orm'

import { levelFor } from '../../../app/utils/clientLevel'
import { routeProgress } from '../../../app/utils/projectRoute'
import { useDatabase } from '../../database'
import { approvals, clientes, tasks } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'
import { loadAccountStates } from '../../utils/collections'
import { loadRoutes } from '../../utils/phases'

/**
 * Admin console's client list (`/portal` as `equipo`) — see `/preview/[id]`
 * for viewing any one of these as that client sees their own portal.
 * `progreso`/`pendientes` are computed here (not stored) so the "Clientes y
 * proyectos" table's Avance/Pendientes columns and the Mi espacio KPIs never
 * need a separate aggregate endpoint. `progreso` is the project route's
 * milestones done; a client whose route has no milestones yet falls back to
 * tasks done, the measure used before routes existed. `nivel` is the client's
 * level, from the points of the tasks it has completed. `cuenta` says whether
 * the account is working, suspended for an unpaid invoice, or canceled.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)

  const db = useDatabase()
  const [clienteRows, taskRows, approvalRows] = await Promise.all([
    db.select().from(clientes).orderBy(desc(clientes.createdAt)),
    db
      .select({
        clienteId: tasks.clienteId,
        status: tasks.status,
        owner: tasks.owner,
        points: tasks.points,
      })
      .from(tasks),
    db.select({ clienteId: approvals.clienteId, status: approvals.status }).from(approvals),
  ])

  const clienteIds = clienteRows.map((c) => c.id)
  const [routes, accounts] = await Promise.all([
    loadRoutes(db, clienteIds),
    loadAccountStates(db, clienteIds),
  ])

  return clienteRows.map((cliente) => {
    const clienteTasks = taskRows.filter((t) => t.clienteId === cliente.id)
    const done = clienteTasks.filter((t) => t.status === 'done').length
    const byTasks = clienteTasks.length ? Math.round((done / clienteTasks.length) * 100) : 0
    const progreso = routeProgress(routes.get(cliente.id) ?? []) ?? byTasks
    const openTasks = clienteTasks.length - done
    const pendingApprovals = approvalRows.filter(
      (a) => a.clienteId === cliente.id && a.status === 'pending'
    ).length
    // Points a client has earned: those of its own tasks it has completed.
    const puntos = clienteTasks
      .filter((t) => t.owner === 'cliente' && t.status === 'done')
      .reduce((sum, t) => sum + t.points, 0)
    return {
      ...cliente,
      progreso,
      pendientes: openTasks + pendingApprovals,
      puntos,
      nivel: levelFor(puntos),
      cuenta: accounts.get(cliente.id) ?? 'activa',
    }
  })
})
