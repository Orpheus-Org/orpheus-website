import { desc, eq } from 'drizzle-orm'

import { TASK_BOARD_ROLES } from '../../../app/config/workspaceNav'
import { useDatabase } from '../../database'
import { approvals, clientes } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'

/** Every client's approvals in one list, newest first — the team's
 * "Aprobaciones" section (prototype `aprobaciones(cs)`). */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...TASK_BOARD_ROLES)

  return useDatabase()
    .select({
      id: approvals.id,
      clienteId: approvals.clienteId,
      empresa: clientes.empresa,
      title: approvals.title,
      status: approvals.status,
      comment: approvals.comment,
      createdAt: approvals.createdAt,
    })
    .from(approvals)
    .innerJoin(clientes, eq(clientes.id, approvals.clienteId))
    .orderBy(desc(approvals.createdAt))
})
