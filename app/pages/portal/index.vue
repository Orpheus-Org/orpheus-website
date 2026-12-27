<script
  setup
  lang="ts"
>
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
const route = useRoute()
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

// --- Deep-linkable sections via `?tab=` -------------------------------------
// The active section lives inside the child component (ClientWorkspace /
// AdminConsole), so we bridge it to a `tab` query param here: read it on mount
// to restore the requested section, and mirror the active id back to the URL so
// e.g. /portal?tab=invitar lands straight on "Invitar cliente" and is
// shareable. Invalid/foreign-role tabs are ignored.
const validTabs = computed(() => new Set(navItems.value.map((n) => n.id)))

onMounted(() => {
  nextTick(() => {
    const requested = route.query.tab
    if (
      typeof requested === 'string' &&
      validTabs.value.has(requested) &&
      requested !== activeId.value
    )
      onSelect(requested)
  })
})

watch(activeId, (id) => {
  if (!import.meta.client || !id || route.query.tab === id) return
  void navigateTo({ query: { ...route.query, tab: id } }, { replace: true })
})

async function onLogout() {
  // Wipe any saved portal drafts before signing out — these hold client data and
  // must not linger in localStorage on a shared machine past the session.
  if (import.meta.client) {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('orpheus:portal-draft:'))
        .forEach((k) => localStorage.removeItem(k))
    } catch {
      /* localStorage unavailable — nothing to clear */
    }
  }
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
