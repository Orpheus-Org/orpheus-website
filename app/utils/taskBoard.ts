/**
 * The team task board's rules, as pure functions: which column state a task
 * shows, when it is late, and which tasks a filter keeps. Shared by the board
 * and its tests.
 */

export const TASK_STATUSES = [
  'todo',
  'in_progress',
  'in_review',
  'blocked',
  'waiting_on_client',
  'done',
] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]
export const TASK_PRIORITIES = ['high', 'medium', 'low'] as const
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

/** The states a team member can give one of the team's own tasks. A task being
 * "with the client" is not chosen by hand: it is what an open client task shows. */
export const TEAM_TASK_STATUSES = ['todo', 'in_progress', 'in_review', 'blocked', 'done'] as const

export interface BoardTask {
  id: string
  clienteId: string
  owner: 'cliente' | 'equipo'
  title: string
  detail: string | null
  dueDate: string | null
  linea: number | null
  assignedTo: string | null
  status: TaskStatus
  priority: TaskPriority
  internalOnly: boolean
}

/** What the board shows as a task's state: a client's task is either with the
 * client or done, whatever finer state its row holds. */
export function boardStatus(task: Pick<BoardTask, 'owner' | 'status'>): TaskStatus {
  if (task.owner === 'cliente') return task.status === 'done' ? 'done' : 'waiting_on_client'
  return task.status
}

/** `dueDate` as the calendar day it names (`YYYY-MM-DD`). */
export const dueDay = (task: Pick<BoardTask, 'dueDate'>) => task.dueDate?.slice(0, 10) ?? null

/** Late = not done and due before `today` (`YYYY-MM-DD`). */
export function isOverdue(task: Pick<BoardTask, 'owner' | 'status' | 'dueDate'>, today: string) {
  const day = dueDay(task)
  return !!day && day < today && boardStatus(task) !== 'done'
}

export interface BoardFilter {
  /** `todos`, `mias` (assigned to me), `cliente` (the clients' own tasks), or a team member's id. */
  persona: string
  estado: 'todos' | TaskStatus
  atrasadas: boolean
  buscar: string
}
export const EMPTY_FILTER: BoardFilter = {
  persona: 'todos',
  estado: 'todos',
  atrasadas: false,
  buscar: '',
}

export function matchesFilter(
  task: BoardTask,
  empresa: string,
  filter: BoardFilter,
  context: { me: string; today: string }
): boolean {
  const assignee =
    filter.persona === 'mias'
      ? context.me
      : filter.persona !== 'todos' && filter.persona !== 'cliente'
        ? filter.persona
        : null
  if (assignee && !(task.owner === 'equipo' && task.assignedTo === assignee)) return false
  if (filter.persona === 'cliente' && task.owner !== 'cliente') return false
  if (filter.estado !== 'todos' && boardStatus(task) !== filter.estado) return false
  if (filter.atrasadas && !isOverdue(task, context.today)) return false
  const needle = filter.buscar.trim().toLowerCase()
  if (needle && !`${task.title} ${empresa}`.toLowerCase().includes(needle)) return false
  return true
}
