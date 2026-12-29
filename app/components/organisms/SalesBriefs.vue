<script setup lang="ts">
/**
 * Client briefs (portal mock, `panelBriefs`): what prospects answered on the
 * public site and what clients answered in their portal, newest first, with the
 * answers of the one that is open.
 */
import { isOpenStage, type Lead, type SalesState } from '~/config/sales'
import { shortDay } from '~/utils/salesFormat'

const props = defineProps<{
  state: SalesState
  /** `lead:<id>` or `cliente:<id>`; `null` when none is open. */
  selected: string | null
  canSchedule: boolean
}>()
const emit = defineEmits<{ select: [key: string | null]; schedule: [leadId: string] }>()

const { t } = useLocale()
const tv = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.ventas.briefs.${key}`, params) as string

interface BriefRow {
  key: string
  empresa: string
  contacto: string
  fecha: string
  origen: string
  answers: Record<string, string | string[]>
  lead: Lead | null
}
/** `clientBriefs.source` → how the card says where the answers came from. Rows
 * older than the column have none. */
const ORIGIN_KEY: Record<string, string> = {
  client: 'fromPortal',
  admin: 'fromTeam',
  sitio: 'fromSite',
}
const rows = computed<BriefRow[]>(() =>
  [
    ...props.state.leads
      // Once a prospect is a client its brief is listed as the client's.
      .filter((lead) => lead.brief && !lead.clienteId)
      .map((lead) => ({
        key: `lead:${lead.id}`,
        empresa: lead.empresa,
        contacto: lead.contacto,
        fecha: lead.brief!.fecha,
        origen: tv('fromSite'),
        answers: lead.brief!.answers,
        lead,
      })),
    ...props.state.briefsClientes.map((brief) => ({
      key: `cliente:${brief.clienteId}`,
      empresa: brief.empresa,
      contacto: brief.contacto,
      fecha: brief.fecha,
      origen: ORIGIN_KEY[brief.origen ?? ''] ? tv(ORIGIN_KEY[brief.origen ?? '']!) : '',
      answers: brief.answers,
      lead: null,
    })),
  ].sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
)
const open = computed(() => rows.value.find((row) => row.key === props.selected) ?? null)
const answer = (row: BriefRow, key: string) => {
  const value = row.answers[key]
  return Array.isArray(value) ? value.join(', ') : (value ?? '')
}

const detail = ref<HTMLElement | null>(null)
watch(
  open,
  async (row) => {
    if (!row) return
    await nextTick()
    detail.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  },
  { flush: 'post' }
)
</script>

<template>
  <div class="v-panel">
    <p class="suave">{{ tv('description') }}</p>
    <div class="cards">
      <BaseCard
        v-for="row in rows"
        :key="row.key"
        class="brief-card"
        :class="{ abierto: open === row }"
        :data-brief="row.key"
      >
        <div class="t-head">
          <span class="label suave"
            >{{ row.lead ? tv('prospect') : tv('client')
            }}{{ row.origen ? ` · ${row.origen}` : '' }}</span
          >
          <InterestChip
            v-if="row.lead"
            :interes="row.lead.interes"
          />
          <StatusChip
            v-else
            variant="curso"
            >{{ tv('clientChip') }}</StatusChip
          >
        </div>
        <div>
          <h3 class="v-titulo">{{ row.empresa }}</h3>
          <p class="suave">{{ row.contacto }} · {{ shortDay(row.fecha) }}</p>
          <p class="motivo">{{ answer(row, 'problema') || answer(row, 'motivo') }}</p>
        </div>
        <div class="pie">
          <span class="suave">{{ answer(row, 'inversion') }}</span>
          <button
            type="button"
            class="btn-chico btn-prim"
            @click="emit('select', row.key)"
          >
            {{ tv('see') }}
          </button>
        </div>
      </BaseCard>
      <p
        v-if="!rows.length"
        class="vacio"
      >
        {{ tv('none') }}
      </p>
    </div>

    <BaseCard v-if="open">
      <div
        ref="detail"
        class="t-head detalle-cab"
      >
        <h2 class="v-titulo">{{ tv('detailTitle', { empresa: open.empresa }) }}</h2>
        <span class="acciones">
          <button
            v-if="canSchedule && open.lead && isOpenStage(open.lead.etapa)"
            type="button"
            class="btn-chico btn-prim"
            @click="emit('schedule', open.lead.id)"
          >
            {{ tv('scheduleDiagnosis') }}
          </button>
          <button
            type="button"
            class="btn-chico btn-link"
            @click="emit('select', null)"
          >
            {{ tv('close') }}
          </button>
        </span>
      </div>
      <LeadBrief :answers="open.answers" />
    </BaseCard>
  </div>
</template>

<style scoped>
.brief-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.brief-card.abierto {
  border-color: var(--ws-ink);
}
.motivo {
  font-size: 13.5px;
  margin: 8px 0 0;
}
.pie {
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.detalle-cab {
  scroll-margin-top: 80px;
  margin-bottom: 14px;
}
</style>
