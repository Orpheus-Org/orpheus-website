/**
 * Who sees which section of the portal — the sidebar's item lists for a client
 * and for each team role, plus the two vocabularies they are built from (team
 * roles, optional client modules).
 *
 * Plain TypeScript with no Vue/Nuxt imports on purpose: the server imports the
 * same lists (`server/database/schema.ts` for the `team_role` enum,
 * `server/api/clientes/[id].patch.ts` to validate `modulos`), so the page and
 * the API can never disagree about what a role or a module is.
 *
 * The lists live here rather than inside `ClientWorkspace.vue`/`AdminConsole.vue`
 * so the parent page's `WorkspaceShell` can render the sidebar on the very first
 * SSR pass, without waiting on a child-component template ref.
 *
 * Labels are not data here: an item's label is the `workspace.nav.<id>` i18n key,
 * resolved where it is rendered (`WorkspaceShell.vue`).
 */

/** What a team member does at Orpheus, which decides what they can open. Named by
 * function, not by person (the prototype's `ana`/`socio`/`prod`/`ventas`). */
export const TEAM_ROLES = ['direccion', 'desarrollo', 'produccion', 'ventas'] as const
export type TeamRole = (typeof TEAM_ROLES)[number]

/** Sections a client only gets when the team turns them on for their project
 * (`clientes.modulos`). Every other client section is always there. */
export const OPTIONAL_MODULES = ['campanas', 'flujos', 'pruebas', 'documentacion'] as const
export type OptionalModule = (typeof OPTIONAL_MODULES)[number]

/** The service line each optional module belongs to — its numbered bullet. */
export const OPTIONAL_MODULE_LINE: Record<OptionalModule, number> = {
  campanas: 2,
  flujos: 4,
  pruebas: 3,
  documentacion: 5,
}

/** Starting sets of optional modules by kind of project — only a shortcut when a
 * client is created; what a client actually has is `clientes.modulos`. */
export const MODULE_TEMPLATES: Record<string, readonly OptionalModule[]> = {
  marketing: ['campanas'],
  automatizacion: ['flujos', 'pruebas', 'documentacion'],
  marca: [],
}

/** Optional modules whose client view exists today. A module the team has turned
 * on stays out of the client's sidebar until its view ships (each one is added
 * here by the change that builds it), so a client never lands on an empty page. */
export const SHIPPED_OPTIONAL_MODULES: readonly OptionalModule[] = [
  'campanas',
  'flujos',
  'pruebas',
  'documentacion',
]

export interface WorkspaceNavItemDef {
  id: string
  icon?: string
  /** Service-line number shown as a bullet next to the item. */
  linea?: number
}

/** A collapsible set of items under one numbered heading (`workspace.navGroups.<id>`). */
export interface WorkspaceNavGroupDef {
  id: string
  items: WorkspaceNavItemDef[]
}

export interface WorkspaceNav {
  /** Top-level items, numbered 01, 02, … */
  items: WorkspaceNavItemDef[]
  /** Numbered after `items`; a group with no items is left out. */
  groups: WorkspaceNavGroupDef[]
}

/** Every id in a nav, in order — for "is this a section this person can open". */
export function navIds(nav: WorkspaceNav): string[] {
  return [...nav.items, ...nav.groups.flatMap((g) => g.items)].map((i) => i.id)
}

/**
 * A client's sidebar: the sections every client has, then "Tu proyecto a detalle"
 * with the optional modules turned on for this client, then "Resultados y cuenta".
 * Former ids `tareas`/`documentos`/`aprobaciones` resolve to `solicitudes` inside
 * `ClientWorkspace`.
 */
export function clientNav(modulos: readonly string[] = []): WorkspaceNav {
  const detalle = SHIPPED_OPTIONAL_MODULES.filter((id) => modulos.includes(id)).map((id) => ({
    id,
    linea: OPTIONAL_MODULE_LINE[id],
  }))
  return {
    items: [
      { id: 'inicio', icon: 'ojo' },
      { id: 'progreso', icon: 'ruta' },
      { id: 'entregables', icon: 'doc' },
      { id: 'solicitudes', icon: 'sello' },
    ],
    groups: [
      { id: 'detalle', items: detalle },
      {
        id: 'cuenta',
        items: [{ id: 'reportes' }, { id: 'soporte' }, { id: 'brief' }, { id: 'facturacion' }],
      },
    ].filter((g) => g.items.length > 0),
  }
}

/** Team sections that exist today, per role, in the prototype's order. Sales has
 * its own workspace (pipeline, agenda, price list, commissions), of which
 * Dirección sees the pipeline and commissions. Production has its own too
 * (shooting calendar, scripts, material, content calendar), ahead of the
 * sections it shares with the rest of the team. */
const TEAM_SECTIONS: Record<TeamRole, string[]> = {
  direccion: [
    'espacio',
    'tablero',
    'clientes',
    'modulos',
    'aprobaciones',
    'invitar',
    'documentos',
    'cobranza',
    'pipeline',
    'comisiones',
  ],
  desarrollo: [
    'espacio',
    'tablero',
    'clientes',
    'modulos',
    'aprobaciones',
    'invitar',
    'documentos',
  ],
  produccion: [
    'espacio',
    'rodajes',
    'guiones',
    'material',
    'calendario',
    'tablero',
    'aprobaciones',
    'documentos',
  ],
  ventas: ['espacio', 'pipeline', 'briefs', 'agenda', 'tarifas', 'comisiones'],
}

/** Content and production's sections, which Dirección reaches from a group of
 * its own ("Contenido") under its already long list. */
const CONTENT_SECTIONS = ['rodajes', 'guiones', 'material', 'calendario']

/** A team member's sidebar. An unknown or missing role gets the smallest one. */
export function teamNav(teamRole: TeamRole | null | undefined): WorkspaceNav {
  const sections = (teamRole && TEAM_SECTIONS[teamRole]) || ['espacio']
  return {
    items: sections.map((id) => ({ id })),
    groups:
      teamRole === 'direccion'
        ? [{ id: 'contenido', items: CONTENT_SECTIONS.map((id) => ({ id })) }]
        : [],
  }
}

/** Roles that manage client projects: create clients, choose their modules. */
export const PROJECT_MANAGER_ROLES: readonly TeamRole[] = ['direccion', 'desarrollo']
/** Roles that work the cross-client task board and approvals list. */
export const TASK_BOARD_ROLES: readonly TeamRole[] = ['direccion', 'desarrollo', 'produccion']
/** Roles that keep a client's results up to date (indicators, weekly chart,
 * recommendations) and answer it in Soporte. */
export const CLIENT_RESULTS_ROLES: readonly TeamRole[] = ['direccion', 'desarrollo', 'produccion']
/** Roles that work the document library: who has each client's documents and
 * where each one stands. Which documents a role may change is narrower
 * (`canWriteDoc` in docCatalog.ts). */
export const DOC_LIBRARY_ROLES: readonly TeamRole[] = ['direccion', 'desarrollo', 'produccion']
/** Roles that run collections and service closure (notices, cancellations,
 * offboarding, reactivating access). */
export const BILLING_ROLES: readonly TeamRole[] = ['direccion']
/** Roles that decide who is on the team and what each person can open. */
export const TEAM_ADMIN_ROLES: readonly TeamRole[] = ['direccion']
