<script setup lang="ts">
/**
 * Role split, same deploy: `cliente` sessions get their own `ClientWorkspace`
 * (via `me.clienteId`); `equipo` sessions get `AdminConsole` — `/preview/[id]`
 * is where equipo actually manages a given client, reusing the same
 * `ClientWorkspace` with extra equipo-only controls (see that component).
 * The sidebar nav itself (`WorkspaceShell`) is shared by both roles; its item
 * list comes from `clientNav()`/`teamNav()` in `~/config/workspaceNav` (not the
 * child component's own exposed state) so it renders correctly on the first SSR
 * pass. What a team member sees depends on their team role; the server enforces
 * the same split (`requireTeamRole`).
 */
import { brandConfig, serviceLines } from '~/config/brand'
import { clientNav, navIds, teamNav, type TeamRole } from '~/config/workspaceNav'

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
  teamRole: TeamRole | null
  teamMember?: TeamMember | null
}
interface Cliente {
  empresa: string
  contacto: string
  iniciales: string
  tipo: string
  linea: number
  modulos: string[]
}
interface ClientWorkspaceExposed {
  activeTab: string
  loadTab: (tab: string) => Promise<void>
}
interface AdminConsoleExposed {
  activeSection: string
}

const tintaBg = brandConfig.dark.background
const tintaBase = brandConfig.dark.base

const supabase = useSupabaseClient()
const user = useSupabaseUser()
const route = useRoute()
const { t } = useLocale()

const { data: meResponse, error: meError } = await useFetch<{ data: Me }>('/api/me')
const me = computed(() => meResponse.value?.data ?? null)

// A client whose service was canceled more than a month ago can still sign in,
// but the API opens nothing for it (`requireProfile`): say so, with the day
// access closed, instead of leaving an empty page.
const accessExpiredOn = computed(() => {
  const body = meError.value?.data as { error?: { code?: string; message?: string } } | undefined
  return body?.error?.code === 'ACCESS_EXPIRED' ? (body.error.message ?? '') : null
})

// A client's sidebar depends on its own row (name, modules turned on for it).
const { data: clienteResponse } = await useFetch<{ data: Cliente }>(
  () => `/api/clientes/${me.value?.clienteId}`,
  { immediate: me.value?.role === 'cliente' && !!me.value.clienteId }
)
const cliente = computed(() => clienteResponse.value?.data ?? null)

const clientWorkspaceRef = ref<ClientWorkspaceExposed | null>(null)
const adminConsoleRef = ref<AdminConsoleExposed | null>(null)

const nav = computed(() => {
  if (me.value?.role === 'cliente') return clientNav(cliente.value?.modulos)
  if (me.value?.role === 'equipo') return teamNav(me.value.teamRole)
  return { items: [], groups: [] }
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
const validTabs = computed(() => new Set(navIds(nav.value)))

// The child mounts on its default section before the requested one is applied.
// Until that has happened the URL is the source of truth and must not be
// overwritten with the default — otherwise a deep link shows the right section
// under the wrong address, and a reload loses it.
const restored = ref(false)

onMounted(() => {
  nextTick(() => {
    const requested = route.query.tab
    if (
      typeof requested === 'string' &&
      validTabs.value.has(requested) &&
      requested !== activeId.value
    )
      onSelect(requested)
    restored.value = true
  })
})

watch([activeId, restored], ([id]) => {
  if (!import.meta.client || !restored.value || !id || route.query.tab === id) return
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
    :nav="nav"
    :active-id="activeId"
    :workspace-label="
      t(me.role === 'equipo' ? 'workspace.shell.teamOnly' : 'workspace.shell.yourSpace') as string
    "
    :workspace-name="
      me.role === 'equipo'
        ? (t('workspace.shell.agencyAdmin') as string)
        : (cliente?.empresa ?? user?.email ?? '')
    "
    :workspace-description="
      me.role === 'equipo'
        ? (t(`workspace.teamRoles.${me.teamRole}`) as string)
        : (cliente?.tipo ?? (t('workspace.shell.clientWorkspace') as string))
    "
    :user-label="
      me.role === 'equipo'
        ? (me.teamMember?.corto ?? user?.email ?? '')
        : (cliente?.contacto ?? user?.email ?? '')
    "
    :user-role="me.role === 'equipo' ? me.teamMember?.rol : cliente?.empresa"
    :user-initials="
      me.role === 'equipo'
        ? (me.teamMember?.corto ?? user?.email ?? '?').slice(0, 2).toUpperCase()
        : (cliente?.iniciales ?? (user?.email ?? '?').slice(0, 2).toUpperCase())
    "
    :user-color="me.role === 'equipo' ? (me.teamMember?.color ?? serviceLines.ia) : undefined"
    @select="onSelect"
    @logout="onLogout"
  >
    <ClientWorkspace
      v-if="me.role === 'cliente' && me.clienteId"
      ref="clientWorkspaceRef"
      :cliente-id="me.clienteId"
      :linea="cliente?.linea"
    />
    <AdminConsole
      v-else-if="me.role === 'equipo'"
      ref="adminConsoleRef"
      :team-role="me.teamRole"
    />
  </WorkspaceShell>
  <div
    v-else-if="accessExpiredOn !== null"
    class="acceso"
  >
    <AccesoArte />
    <AccessExpired
      :day="accessExpiredOn"
      @logout="onLogout"
    />
  </div>
</template>

<style scoped>
.acceso {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
}
@media (max-width: 820px) {
  .acceso {
    grid-template-columns: 1fr;
  }
}
</style>
