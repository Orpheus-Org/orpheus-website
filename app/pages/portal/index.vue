<script setup lang="ts">
/**
 * Role split, same deploy: `cliente` sessions get their own `ClientWorkspace`
 * (via `me.clienteId`); `equipo` sessions get `AdminConsole` — `/preview/[id]`
 * is where equipo actually manages a given client, reusing the same
 * `ClientWorkspace` with extra equipo-only controls (see that component).
 * The sidebar nav itself (`WorkspaceShell`) is shared by both roles; its item
 * list comes from `~/config/workspaceNav` (not the child component's own
 * exposed state) so it renders correctly on the first SSR pass.
 */
import { ADMIN_SECTIONS, CLIENT_TABS } from '~/config/workspaceNav'

definePageMeta({ layout: 'portal' })

interface TeamMember {
  corto: string
  rol: string
  color: string
}
interface Me {
  userId: string
  role: 'cliente' | 'equipo'
  clienteId: string | null
  teamMember?: TeamMember | null
}
interface ClientWorkspaceExposed {
  activeTab: string
  loadTab: (tab: string) => Promise<void>
}
interface AdminConsoleExposed {
  activeSection: string
}

const supabase = useSupabaseClient()
const user = useSupabaseUser()
const { t } = useLocale()

const { data: meResponse } = await useFetch<{ data: Me }>('/api/me')
const me = computed(() => meResponse.value?.data ?? null)

const clientWorkspaceRef = ref<ClientWorkspaceExposed | null>(null)
const adminConsoleRef = ref<AdminConsoleExposed | null>(null)

const navItems = computed(() => {
  if (me.value?.role === 'cliente') return CLIENT_TABS
  if (me.value?.role === 'equipo') return ADMIN_SECTIONS
  return []
})
const activeId = computed(() => {
  if (me.value?.role === 'cliente') return clientWorkspaceRef.value?.activeTab ?? ''
  if (me.value?.role === 'equipo') return adminConsoleRef.value?.activeSection ?? ''
  return ''
})
function onSelect(id: string) {
  if (me.value?.role === 'cliente') void clientWorkspaceRef.value?.loadTab(id)
  else if (me.value?.role === 'equipo' && adminConsoleRef.value)
    adminConsoleRef.value.activeSection = id
}

async function onLogout() {
  await supabase.auth.signOut()
  await navigateTo('/portal/login')
}
</script>

<template>
  <WorkspaceShell
    v-if="me"
    :nav-items="navItems"
    :active-id="activeId"
    :workspace-name="
      me.role === 'equipo' ? (t('workspace.shell.agencyAdmin') as string) : (user?.email ?? '')
    "
    :workspace-description="
      me.role === 'equipo'
        ? me.teamMember
          ? `${me.teamMember.rol}`
          : (t('workspace.shell.teamPanel') as string)
        : (t('workspace.shell.clientWorkspace') as string)
    "
    :user-label="user?.email ?? ''"
    :user-role="me.teamMember?.corto"
    :user-initials="(me.teamMember?.corto ?? user?.email ?? '?').slice(0, 2).toUpperCase()"
    @select="onSelect"
    @logout="onLogout"
  >
    <ClientWorkspace
      v-if="me.role === 'cliente' && me.clienteId"
      ref="clientWorkspaceRef"
      :cliente-id="me.clienteId"
    />
    <AdminConsole
      v-else-if="me.role === 'equipo'"
      ref="adminConsoleRef"
    />
  </WorkspaceShell>
</template>
