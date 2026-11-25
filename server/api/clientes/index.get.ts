import { desc } from 'drizzle-orm'

import { useDatabase } from '../../database'
import { approvals, clientes, tasks } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireEquipo, requireProfile } from '../../utils/auth'

/**
 * Admin console's client list (`/portal` as `equipo`) — see `/preview/[id]`
 * for viewing any one of these as that client sees their own portal.
 * `progreso`/`pendientes` are computed here (not stored) so the "Clientes y
 * proyectos" table's Avance/Pendientes columns and the Mi espacio KPIs never
 * need a separate aggregate endpoint.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)

  const db = useDatabase()
  const [clienteRows, taskRows, approvalRows] = await Promise.all([
    db.select().from(clientes).orderBy(desc(clientes.createdAt)),
    db.select({ clienteId: tasks.clienteId, status: tasks.status }).from(tasks),
    db.select({ clienteId: approvals.clienteId, status: approvals.status }).from(approvals),
  ])

  return clienteRows.map((cliente) => {
    const clienteTasks = taskRows.filter((t) => t.clienteId === cliente.id)
    const done = clienteTasks.filter((t) => t.status === 'done').length
    const progreso = clienteTasks.length ? Math.round((done / clienteTasks.length) * 100) : 0
    const openTasks = clienteTasks.length - done
    const pendingApprovals = approvalRows.filter(
      (a) => a.clienteId === cliente.id && a.status === 'pending'
    ).length
    return { ...cliente, progreso, pendientes: openTasks + pendingApprovals }
  })
})
