/**
 * Sidebar nav item lists for the client workspace and admin console — kept
 * here (not as local consts inside ClientWorkspace.vue/AdminConsole.vue) so
 * the parent page's `WorkspaceShell` sidebar can render the nav list on the
 * very first SSR pass, without waiting on a child-component template ref
 * (which stays null until client-side hydration).
 *
 * `label` is deliberately not data here — it's a `workspace.nav.<id>` i18n
 * key, resolved via `t()` where it's actually rendered (`WorkspaceShell.vue`),
 * not stored as a hardcoded string.
 */
export interface WorkspaceNavItemDef {
  id: string
  icon?: string
}

/** Client portal (redesign, Dec 2026): three main sections answer how the project is going,
 * what we need from the client and what it can see; Brief and billing stay as account
 * sections. Former ids `tareas`/`documentos`/`aprobaciones` now resolve to `solicitudes`
 * inside `ClientWorkspace`. */
export const CLIENT_TABS: WorkspaceNavItemDef[] = [
  { id: 'inicio', icon: 'ojo' },
  { id: 'entregables', icon: 'doc' },
  { id: 'solicitudes', icon: 'sello' },
  { id: 'brief', icon: 'form' },
  { id: 'facturacion', icon: 'libro' },
]

export const ADMIN_SECTIONS: WorkspaceNavItemDef[] = [
  { id: 'espacio' },
  { id: 'clientes' },
  { id: 'invitar' },
]
