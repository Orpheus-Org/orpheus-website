<script setup lang="ts">
/**
 * Admin preview of a client's own workspace — "Vista previa del portal de X.
 * Así lo ve Y", mirroring the mock's own preview banner. Equipo-only: reuses
 * `ClientWorkspace` (same component a client's own `/portal` renders), with
 * the equipo-only creation controls it already exposes for that role.
 */
definePageMeta({ layout: 'portal' })

interface Me {
  role: 'cliente' | 'equipo'
}
interface Cliente {
  id: string
  empresa: string
  contacto: string
}

const route = useRoute()
const clienteId = route.params.clienteId as string

const { data: meResponse } = await useFetch<{ data: Me }>('/api/me')
if (meResponse.value?.data?.role !== 'equipo') {
  await navigateTo('/portal')
}

const { data: clienteResponse, error } = await useFetch<{ data: Cliente }>(
  `/api/clientes/${clienteId}`,
  { immediate: meResponse.value?.data?.role === 'equipo' }
)
const cliente = computed(() => clienteResponse.value?.data ?? null)
</script>

<template>
  <div class="preview">
    <div class="banner">
      <span v-if="cliente">
        Vista previa del portal de <b>{{ cliente.empresa }}</b
        >. Así lo ve {{ cliente.contacto }}.
      </span>
      <span v-else-if="error">Cliente no encontrado.</span>
      <NuxtLink
        to="/portal"
        class="volver"
      >
        volver al panel
      </NuxtLink>
    </div>

    <div class="workspace">
      <ClientWorkspace
        v-if="cliente"
        :cliente-id="clienteId"
      />
    </div>
  </div>
</template>

<style scoped>
.preview {
  min-height: 100vh;
  background: var(--color-brand-background);
  color: var(--color-brand-base);
  font-family: var(--font-primary);
}
.banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 24px;
  background: color-mix(in srgb, var(--color-brand-base) 10%, transparent);
  border-bottom: 1px solid color-mix(in srgb, var(--color-brand-base) 20%, transparent);
  font-size: 14px;
  flex-wrap: wrap;
}
.volver {
  border: 1.5px solid var(--color-brand-base);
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
.workspace {
  padding: 24px;
}
</style>
