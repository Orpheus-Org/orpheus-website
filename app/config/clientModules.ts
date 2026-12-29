/**
 * The vocabularies of what plan block 3 adds to a client's portal: the states of
 * an automation, the results of a test case, what a support message can be.
 * Plain TypeScript, imported by the pages and by the API, so the two cannot
 * disagree. Labels are i18n keys (`workspace.modulos.*`, `workspace.soporte.*`).
 */

/** The automation modules that keep their rows in `module_items`. */
export const MODULE_KINDS = ['flujos', 'pruebas', 'documentacion'] as const
export type ModuleKind = (typeof MODULE_KINDS)[number]

/** An automation: running, being tested, or still a draft (mock: Activo, En prueba, Borrador). */
export const FLOW_STATES = ['activo', 'prueba', 'borrador'] as const
export type FlowState = (typeof FLOW_STATES)[number]

/** A test case's result. */
export const TEST_RESULTS = ['pasa', 'falla', 'pendiente'] as const
export type TestResult = (typeof TEST_RESULTS)[number]

/** What a client says its support message is (mock: duda, solicitud de cambio, acuerdo). */
export const SUPPORT_KINDS = ['duda', 'cambio', 'acuerdo'] as const
export type SupportKind = (typeof SUPPORT_KINDS)[number]

export interface FlowItem {
  id: string
  title: string
  estado: FlowState
  payload: { ejec: string; pasos: string[] }
}
export interface TestItem {
  id: string
  title: string
  estado: TestResult
  payload: { flujo: string }
}
export interface DocItem {
  id: string
  title: string
  estado: null
  payload: { desc: string }
}

export interface ReportKpi {
  id: string
  nombre: string
  valor: string
  delta: string | null
  serie: number[]
}
export interface WeeklySeries {
  titulo: string
  unidad: string
  datos: { etiqueta: string; valor: number }[]
}
export interface ClientReport {
  kpis: ReportKpi[]
  weekly: WeeklySeries | null
  recommendations: { id: string; body: string }[]
}

export interface SupportMessage {
  id: string
  author: 'cliente' | 'equipo'
  /** "Ana · Orpheus", or the client's contact name. */
  authorName: string
  kind: SupportKind | null
  body: string
  createdAt: string
}
