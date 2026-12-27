import { asc, eq } from 'drizzle-orm'

import { TASK_BOARD_ROLES } from '../../../app/config/workspaceNav'
import { currentPhase } from '../../../app/utils/projectRoute'
import { useDatabase } from '../../database'
import { clientes, profiles, tasks, teamMembers } from '../../database/schema'
import { defineApiHandler } from '../../lib'
import { requireProfile, requireTeamRole } from '../../utils/auth'
import { loadAccountStates } from '../../utils/collections'
import { loadRoutes } from '../../utils/phases'

/**
 * The team's task board (prototype `tablero`): every client with all of its
 * tasks, plus the team members a task can be assigned to. Unlike
 * `GET /api/tasks`, nothing is filtered or anonymized — this is the team's own
 * view, internal tasks included — so it is closed to clients and to team roles
 * that do not work the board.
 */
export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireTeamRole(profile, ...TASK_BOARD_ROLES)

  const db = useDatabase()
  const [clienteRows, taskRows, team] = await Promise.all([
    db
      .select({
        id: clientes.id,
        empresa: clientes.empresa,
        contacto: clientes.contacto,
        iniciales: clientes.iniciales,
        tipo: clientes.tipo,
        linea: clientes.linea,
      })
      .from(clientes)
      .orderBy(asc(clientes.createdAt)),
    db.select().from(tasks).orderBy(asc(tasks.dueDate), asc(tasks.createdAt)),
    db
      .select({ id: teamMembers.id, corto: teamMembers.corto, color: teamMembers.color })
      .from(teamMembers)
      .innerJoin(profiles, eq(profiles.id, teamMembers.id))
      .where(eq(profiles.role, 'equipo'))
      .orderBy(asc(teamMembers.createdAt)),
  ])
  const clienteIds = clienteRows.map((c) => c.id)
  const [routes, accounts] = await Promise.all([
    loadRoutes(db, clienteIds),
    loadAccountStates(db, clienteIds),
  ])

  return {
    me: profile.userId,
    team,
    clientes: clienteRows.map((cliente) => ({
      ...cliente,
      fase: currentPhase(routes.get(cliente.id) ?? [])?.nombre ?? null,
      cuenta: accounts.get(cliente.id) ?? 'activa',
      tasks: taskRows.filter((task) => task.clienteId === cliente.id),
    })),
  }
})
