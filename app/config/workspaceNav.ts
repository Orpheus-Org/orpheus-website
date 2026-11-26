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

export const CLIENT_TABS: WorkspaceNavItemDef[] = [
  { id: 'inicio', icon: 'ojo' },
  { id: 'tareas', icon: 'sello' },
  { id: 'documentos', icon: 'doc' },
  { id: 'aprobaciones', icon: 'sello' },
  { id: 'brief', icon: 'form' },
  { id: 'facturacion', icon: 'libro' },
]

export const ADMIN_SECTIONS: WorkspaceNavItemDef[] = [
  { id: 'espacio' },
  { id: 'clientes' },
  { id: 'invitar' },
]
