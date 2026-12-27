<script setup lang="ts">
/**
 * Admin preview of a client's own workspace — "Vista previa del portal de X.
 * Así lo ve Y", mirroring the mock's own preview banner. Equipo-only: reuses
 * `ClientWorkspace` (same component a client's own `/portal` renders), with
 * the equipo-only creation controls it already exposes for that role, inside
 * the same `WorkspaceShell` sidebar shell `/portal` uses.
 */
import { clientNav } from '~/config/workspaceNav'

definePageMeta({ layout: 'portal' })

interface Me {
  role: 'cliente' | 'equipo'
}
interface Cliente {
  id: string
  empresa: string
  contacto: string
  linea: number
  modulos: string[]
}
interface ClientWorkspaceExposed {
  activeTab: string
  loadTab: (tab: string) => Promise<void>
}

const route = useRoute()
const clienteId = route.params.clienteId as string
const supabase = useSupabaseClient()
const { t } = useLocale()

const { data: meResponse } = await useFetch<{ data: Me }>('/api/me')
if (meResponse.value?.data?.role !== 'equipo') {
  await navigateTo('/portal')
}

const { data: clienteResponse, error } = await useFetch<{ data: Cliente }>(
  `/api/clientes/${clienteId}`,
  { immediate: meResponse.value?.data?.role === 'equipo' }
)
const cliente = computed(() => clienteResponse.value?.data ?? null)

const clientWorkspaceRef = ref<ClientWorkspaceExposed | null>(null)

async function onLogout() {
  await supabase.auth.signOut()
  await navigateTo('/portal/login')
}
</script>

<template>
  <WorkspaceShell
    v-if="cliente"
    :nav="clientNav(cliente.modulos)"
    :active-id="clientWorkspaceRef?.activeTab ?? ''"
    :workspace-label="t('workspace.shell.yourSpace') as string"
    :workspace-name="cliente.empresa"
    :workspace-description="
      t('workspace.preview.descriptionPrefix', { contacto: cliente.contacto }) as string
    "
    :user-label="t('workspace.preview.userLabel') as string"
    :user-initials="t('workspace.preview.userInitials') as string"
    @select="(id: string) => clientWorkspaceRef?.loadTab(id)"
    @logout="onLogout"
  >
    <div class="banner">
      <span>{{
        t('workspace.preview.banner', { empresa: cliente.empresa, contacto: cliente.contacto })
      }}</span>
      <NuxtLink
        to="/portal"
        class="volver"
      >
        {{ t('workspace.preview.backLink') }}
      </NuxtLink>
    </div>
    <ClientWorkspace
      ref="clientWorkspaceRef"
      :cliente-id="clienteId"
      :linea="cliente.linea"
    />
  </WorkspaceShell>
  <div
    v-else-if="error"
    class="no-encontrado"
  >
    <p>{{ t('workspace.preview.notFound') }}</p>
    <NuxtLink to="/portal">{{ t('workspace.preview.backLink') }}</NuxtLink>
  </div>
</template>

<style scoped>
.banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 20px;
  background: var(--ws-sheet-2);
  border: 1px solid var(--ws-hairline);
  border-radius: 12px;
  font-size: 14px;
  flex-wrap: wrap;
}
.volver {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 32px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  color: inherit;
  text-decoration: none;
  font-size: 13px;
  white-space: nowrap;
}
.no-encontrado {
  min-height: 100vh;
  display: grid;
  place-items: center;
  gap: 12px;
}
</style>
