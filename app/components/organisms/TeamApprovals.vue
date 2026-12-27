<script setup lang="ts">
/** "Aprobaciones" — every client's approvals in one list (portal mock,
 * `PANELES.aprobaciones`): what was sent, where it stands, what the client said. */
interface ApprovalRow {
  id: string
  clienteId: string
  empresa: string
  title: string
  status: 'pending' | 'approved' | 'changes_requested'
  comment: string | null
}

const { t } = useLocale()
const rows = ref<ApprovalRow[] | null>(null)
const loadError = ref('')

onMounted(async () => {
  try {
    rows.value = (await $fetch<{ data: ApprovalRow[] }>('/api/approvals/all')).data
  } catch {
    loadError.value = t('workspace.admin.aprobaciones.loadFailed') as string
  }
})

const VARIANT = { pending: 'pend', approved: 'hecho', changes_requested: 'rojo' } as const
</script>

<template>
  <BaseCard>
    <p
      v-if="loadError"
      class="error"
      role="alert"
    >
      {{ loadError }}
    </p>
    <p
      v-else-if="!rows"
      class="vacio"
    >
      {{ t('workspace.common.loading') }}
    </p>
    <p
      v-else-if="!rows.length"
      class="vacio"
    >
      {{ t('workspace.admin.aprobaciones.noneYet') }}
    </p>
    <div
      v-else
      class="tabla-wrap"
    >
      <table>
        <thead>
          <tr>
            <th>{{ t('workspace.admin.aprobaciones.colCliente') }}</th>
            <th>{{ t('workspace.admin.aprobaciones.colEntregable') }}</th>
            <th>{{ t('workspace.admin.aprobaciones.colEstado') }}</th>
            <th>{{ t('workspace.admin.aprobaciones.colComentarios') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="row.id"
          >
            <td>
              <NuxtLink :to="`/preview/${row.clienteId}`"
                ><b>{{ row.empresa }}</b></NuxtLink
              >
            </td>
            <td>{{ row.title }}</td>
            <td>
              <StatusChip :variant="VARIANT[row.status]">{{
                t(`workspace.admin.aprobaciones.status.${row.status}`)
              }}</StatusChip>
            </td>
            <td class="suave">{{ row.comment || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </BaseCard>
</template>

<style scoped>
.tabla-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14.5px;
}
th {
  text-align: left;
  font: 400 10.5px var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ws-gray);
  padding: 0 10px 10px;
  border-bottom: 1.5px solid var(--ws-ink);
}
td {
  padding: 14px 10px;
  border-bottom: 1px solid var(--ws-hairline);
  vertical-align: middle;
}
td a {
  color: inherit;
  text-decoration: none;
}
td a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.suave,
.vacio {
  color: var(--ws-gray);
}
.vacio {
  margin: 0;
}
.error {
  color: var(--ws-rojo);
  font-weight: 600;
  margin: 0;
}
</style>
