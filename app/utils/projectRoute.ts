/**
 * The project route: a client's project as an ordered line of phases ("etapas"),
 * each with its milestones ("hitos") — the prototype's `c.fases`. Pure functions
 * over that shape, shared by the pages and the server (`GET /api/clientes`
 * computes the same percentage for the team's client list), so "how far along is
 * this project" has one definition.
 */

/** `hecha` = finished, `actual` = where the project is now, `prox` = still ahead. */
export const PHASE_STATES = ['hecha', 'actual', 'prox'] as const
export type PhaseState = (typeof PHASE_STATES)[number]

export interface RouteMilestone {
  id: string
  nombre: string
  done: boolean
  /** `YYYY-MM-DD`, when the team has committed to a date. */
  fecha: string | null
}

export interface RoutePhase {
  id: string
  nombre: string
  estado: PhaseState
  milestones: RouteMilestone[]
}

/** A finished phase counts all its milestones as done, ticked or not. */
export function milestoneIsDone(
  phase: Pick<RoutePhase, 'estado'>,
  m: Pick<RouteMilestone, 'done'>
) {
  return phase.estado === 'hecha' || m.done
}

export function milestonesDone(phase: RoutePhase): number {
  return phase.milestones.filter((m) => milestoneIsDone(phase, m)).length
}

/** Percentage of milestones done across the route, or `null` when the route has no
 * milestones yet (the caller then falls back to another measure). */
export function routeProgress(phases: RoutePhase[]): number | null {
  const total = phases.reduce((sum, p) => sum + p.milestones.length, 0)
  if (!total) return null
  const done = phases.reduce((sum, p) => sum + milestonesDone(p), 0)
  return Math.round((done / total) * 100)
}

export function currentPhase(phases: RoutePhase[]): RoutePhase | null {
  return phases.find((p) => p.estado === 'actual') ?? null
}

/** True once every phase is finished. */
export function routeIsFinished(phases: RoutePhase[]): boolean {
  return phases.length > 0 && phases.every((p) => p.estado === 'hecha')
}

/** The next thing the client can expect: the first open milestone of the current
 * phase, or of the next phase that has one. */
export function nextMilestone(phases: RoutePhase[]): RouteMilestone | null {
  for (const phase of phases) {
    if (phase.estado === 'hecha') continue
    const open = phase.milestones.find((m) => !m.done)
    if (open) return open
  }
  return null
}

/**
 * The states a list of phases should have once `currentIndex` is where the
 * project is: everything before it finished, everything after it ahead.
 * `currentIndex >= length` means the whole route is finished.
 */
export function statesFor(length: number, currentIndex: number): PhaseState[] {
  return Array.from({ length }, (_, i) =>
    i < currentIndex ? 'hecha' : i === currentIndex ? 'actual' : 'prox'
  )
}

const calendarDay = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
})
/** A milestone's `YYYY-MM-DD` as "21 nov" — read as a calendar date, so it is the
 * same day in every time zone. */
export function routeDate(iso: string): string {
  return calendarDay.format(new Date(`${iso}T00:00:00Z`)).replace('.', '')
}

/** A starting route the team can adopt and then edit — the prototype's phases for
 * a newly created client. */
export const SUGGESTED_ROUTE: { nombre: string; hitos: string[] }[] = [
  {
    nombre: 'Diagnóstico',
    hitos: ['Brief del negocio', 'Sesión de diagnóstico', 'Reporte de diagnóstico'],
  },
  { nombre: 'Estrategia', hitos: ['Propuesta', 'Aprobación'] },
  { nombre: 'Ejecución', hitos: ['Primer entregable'] },
  { nombre: 'Resultados', hitos: ['Reporte mensual'] },
]
