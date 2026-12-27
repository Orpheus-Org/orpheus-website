<script setup lang="ts">
/**
 * A client's campaigns (portal mock, `VISTAS.campanas`): what is running, in
 * design and planned, with the result so far. Read-only here; the team keeps
 * them from its content calendar.
 */
import type { Campaign, CampaignState } from '~/config/production'
import { OPTIONAL_MODULE_LINE } from '~/config/workspaceNav'
import { shortDay } from '~/utils/salesFormat'

const props = defineProps<{ clienteId: string }>()

const { t } = useLocale()
const tc = (key: string) => t(`workspace.client.campanas.${key}`) as string

const campaigns = ref<Campaign[] | null>(null)
const loadFailed = ref(false)
onMounted(async () => {
  try {
    campaigns.value = (
      await $fetch<{ data: Campaign[] }>(`/api/campaigns?clienteId=${props.clienteId}`)
    ).data
  } catch {
    loadFailed.value = true
  }
})

const VARIANT: Record<CampaignState, 'curso' | 'pend' | 'prox' | 'hecho'> = {
  activa: 'curso',
  diseno: 'pend',
  planeada: 'prox',
  terminada: 'hecho',
}
</script>

<template>
  <div class="campanas">
    <PageHeader
      :title="t('workspace.nav.campanas') as string"
      :description="tc('description')"
    >
      <template #actions><LineBullet :n="OPTIONAL_MODULE_LINE.campanas" /></template>
    </PageHeader>
    <p
      v-if="loadFailed"
      class="error"
      role="alert"
    >
      {{ tc('loadFailed') }}
    </p>
    <p
      v-else-if="!campaigns"
      class="suave"
    >
      {{ t('workspace.common.loading') }}
    </p>
    <BaseCard v-else>
      <div
        v-if="campaigns.length"
        class="tabla-wrap"
      >
        <table>
          <thead>
            <tr>
              <th>{{ tc('name') }}</th>
              <th>{{ tc('channel') }}</th>
              <th>{{ tc('state') }}</th>
              <th>{{ tc('start') }}</th>
              <th class="num">{{ tc('result') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="campaign in campaigns"
              :key="campaign.id"
            >
              <td>
                <b>{{ campaign.nombre }}</b>
              </td>
              <td>{{ campaign.canal }}</td>
              <td>
                <StatusChip :variant="VARIANT[campaign.estado]">{{
                  t(`workspace.produccion.campaignState.${campaign.estado}`)
                }}</StatusChip>
              </td>
              <td class="dato">
                {{ campaign.inicio ? shortDay(campaign.inicio) : tc('noStart') }}
              </td>
              <td class="num">{{ campaign.resultado || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p
        v-else
        class="suave"
      >
        {{ tc('empty') }}
      </p>
    </BaseCard>
  </div>
</template>

<style scoped>
.campanas {
  display: grid;
  gap: clamp(16px, 2vw, 24px);
}
.suave {
  color: var(--ws-gray);
  margin: 0;
}
.error {
  color: var(--ws-rojo);
  margin: 0;
}
.tabla-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  min-width: 520px;
}
th {
  text-align: left;
  font: 700 10.5px var(--font-headers);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ws-gray);
  padding: 0 10px 10px;
  border-bottom: 1.5px solid var(--ws-ink);
}
td {
  padding: 12px 10px;
  border-bottom: 1px solid var(--ws-hairline);
  font-size: 14px;
}
tr:last-child td {
  border-bottom: 0;
}
.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.dato {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
</style>
