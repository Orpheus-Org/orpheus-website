/**
 * Sidebar nav item lists for the client workspace and admin console — kept
 * here (not as local consts inside ClientWorkspace.vue/AdminConsole.vue) so
 * the parent page's `WorkspaceShell` sidebar can render the nav list on the
 * very first SSR pass, without waiting on a child-component template ref
 * (which stays null until client-side hydration).
 */
export interface WorkspaceNavItemDef {
  id: string
  label: string
  icon?: string
}

export const CLIENT_TABS: WorkspaceNavItemDef[] = [
  { id: 'inicio', label: 'Inicio', icon: 'ojo' },
  { id: 'tareas', label: 'Mis tareas', icon: 'sello' },
  { id: 'documentos', label: 'Documentos', icon: 'doc' },
  { id: 'aprobaciones', label: 'Aprobaciones', icon: 'sello' },
  { id: 'brief', label: 'Brief', icon: 'form' },
  { id: 'facturacion', label: 'Membresía y facturación', icon: 'libro' },
]

export const ADMIN_SECTIONS: WorkspaceNavItemDef[] = [
  { id: 'espacio', label: 'Mi espacio' },
  { id: 'clientes', label: 'Clientes y proyectos' },
  { id: 'invitar', label: 'Invitar cliente' },
]
