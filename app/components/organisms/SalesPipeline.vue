<script setup lang="ts">
/**
 * The interest board (portal mock, `panelPipeline`): every prospect in the
 * column of its stage, with what it is worth, what the seller would earn, and
 * what comes next. Cards move by dragging or from their own stage menu; a won
 * card takes the amount collected, and Dirección can give it a portal.
 */
import {
  annualAmount,
  CATALOG_CODES,
  catalogItem,
  hasMembership,
  isOpenStage,
  type Lead,
  LEAD_INTERESTS,
  LEAD_ORIGINS,
  LEAD_STAGES,
  leadCommission,
  type LeadInterest,
  type LeadStage,
  leadValue,
  type SalesState,
} from '~/config/sales'
import { mxn, rango, shortDay } from '~/utils/salesFormat'

const props = defineProps<{
  state: SalesState
  canConvert: boolean
  canSchedule: boolean
}>()
const emit = defineEmits<{
  update: [state: SalesState]
  brief: [leadId: string]
  schedule: [leadId: string]
}>()

const { t } = useLocale()
const tv = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.ventas.pipeline.${key}`, params) as string
const stageName = (stage: LeadStage) => t(`workspace.ventas.stage.${stage}`) as string

const today = mexicoToday()
const scheme = computed(() => props.state.esquema)

// --- filters ---
const interest = ref<LeadInterest | 'todos'>('todos')
const search = ref('')
const passes = (lead: Lead) =>
  (interest.value === 'todos' || lead.interes === interest.value) &&
  (!search.value.trim() ||
    `${lead.empresa} ${lead.contacto}`.toLowerCase().includes(search.value.trim().toLowerCase()))
const columns = computed(() =>
  LEAD_STAGES.map((stage) => {
    const leads = props.state.leads.filter((lead) => lead.etapa === stage && passes(lead))
    const [min, max] = leads.reduce<[number, number]>(
      (sum, lead) => {
        const [a, b] = leadValue(lead)
        return [sum[0] + a, sum[1] + b]
      },
      [0, 0]
    )
    return { stage, leads, value: leads.length ? rango(min, max) : '—' }
  })
)
const closeRate = computed(() => {
  const closed = props.state.leads.filter((lead) => !isOpenStage(lead.etapa))
  const won = closed.filter((lead) => lead.etapa === 'ganado').length
  return closed.length
    ? tv('closeRate', {
        pct: Math.round((won / closed.length) * 100),
        ganados: won,
        cerrados: closed.length,
      })
    : tv('closeRateNone')
})

// --- saving ---
const busy = ref<string | null>(null)
const notice = ref('')
const error = ref('')
function failed(err: unknown, key = 'workspace.ventas.saveError') {
  const reason =
    (err as { data?: { error?: { message?: string } } })?.data?.error?.message ?? undefined
  error.value =
    reason && key !== 'workspace.ventas.saveError'
      ? (t(key, { reason }) as string)
      : (t(key) as string)
}
async function patch(lead: Lead, body: Partial<Lead>, message = '') {
  busy.value = lead.id
  error.value = ''
  notice.value = ''
  try {
    const res = await $fetch<{ data: SalesState }>(`/api/leads/${lead.id}`, {
      method: 'PATCH',
      body,
    })
    emit('update', res.data)
    notice.value = message
  } catch (err) {
    failed(err)
  } finally {
    busy.value = null
  }
}
const moveTo = (lead: Lead, etapa: LeadStage) =>
  lead.etapa === etapa
    ? undefined
    : patch(lead, { etapa }, tv('moved', { empresa: lead.empresa, etapa: stageName(etapa) }))
function setCollected(lead: Lead, raw: string) {
  const amount = raw.trim() === '' ? null : Math.max(0, Math.round(Number(raw)))
  if (amount !== null && Number.isNaN(amount)) return
  void patch(lead, { cobrado: amount })
}
function setPayment(lead: Lead, pago: Lead['pago']) {
  // A year paid ahead is twelve months of the membership, when that is all that
  // was sold; otherwise the seller types what was collected.
  const year = pago === 'anual' && lead.cobrado ? annualAmount(lead) : null
  void patch(lead, year ? { pago, cobrado: year } : { pago })
}

// --- what the prospect is interested in ---
const picking = ref<string | null>(null)
const picked = ref<string[]>([])
function startPicking(lead: Lead) {
  picking.value = lead.id
  picked.value = [...lead.items]
}
async function saveItems(lead: Lead) {
  await patch(lead, { items: picked.value })
  if (!error.value) picking.value = null
}

// --- dragging between columns ---
const dragging = ref<string | null>(null)
const over = ref<LeadStage | null>(null)
function onDragStart(event: DragEvent, lead: Lead) {
  dragging.value = lead.id
  event.dataTransfer?.setData('text/plain', lead.id)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}
function onDrop(event: DragEvent, stage: LeadStage) {
  over.value = null
  const id = dragging.value ?? event.dataTransfer?.getData('text/plain')
  dragging.value = null
  const lead = props.state.leads.find((l) => l.id === id)
  if (lead) void moveTo(lead, stage)
}

// --- a new prospect ---
const showNew = ref(false)
const blank = () => ({
  empresa: '',
  contacto: '',
  correo: '',
  whatsapp: '',
  origen: LEAD_ORIGINS[0] as (typeof LEAD_ORIGINS)[number],
  interes: 'tibio' as LeadInterest,
  items: [] as string[],
  accion: '',
  fechaAccion: '',
  notas: '',
})
const draft = reactive(blank())
async function addLead() {
  busy.value = 'nuevo'
  error.value = ''
  notice.value = ''
  try {
    const res = await $fetch<{ data: SalesState }>('/api/leads', { method: 'POST', body: draft })
    emit('update', res.data)
    Object.assign(draft, blank())
    showNew.value = false
    notice.value = tv('added')
  } catch (err) {
    failed(err)
  } finally {
    busy.value = null
  }
}

// --- a won prospect becomes a client (Dirección) ---
const converting = ref<string | null>(null)
const account = reactive({ correo: '', iniciales: '', tipo: '', linea: 1 })
function startConvert(lead: Lead) {
  converting.value = lead.id
  const first = lead.items.map(catalogItem).find(Boolean)
  Object.assign(account, {
    correo: lead.correo ?? '',
    iniciales: lead.empresa
      .split(/\s+/)
      .map((word) => word[0] ?? '')
      .join('')
      .slice(0, 3)
      .toUpperCase(),
    tipo: first?.nombre ?? '',
    linea: 1,
  })
}
async function convert(lead: Lead) {
  busy.value = lead.id
  error.value = ''
  notice.value = ''
  try {
    const res = await $fetch<{
      data: SalesState & { inviteSent: boolean; inviteError: string | null }
    }>(`/api/leads/${lead.id}/convert`, {
      method: 'POST',
      body: { ...account, linea: Number(account.linea) },
    })
    emit('update', res.data)
    converting.value = null
    notice.value = res.data.inviteSent
      ? tv('convert.done', { empresa: lead.empresa })
      : tv('convert.doneNoInvite', {
          empresa: lead.empresa,
          reason: res.data.inviteError ?? '—',
        })
  } catch (err) {
    failed(err, 'workspace.ventas.pipeline.convert.failed')
  } finally {
    busy.value = null
  }
}

function commissionLine(lead: Lead): string {
  const earned = leadCommission(lead, scheme.value)
  if (lead.etapa === 'ganado' && earned != null)
    return tv(
      hasMembership(lead) && lead.pago !== 'anual' ? 'card.commissionMonthly' : 'card.commission',
      { monto: mxn(earned) }
    )
  const [min, max] = leadValue(lead)
  return tv('card.commissionEst', {
    rango: rango((min * scheme.value.mensual) / 100, (max * scheme.value.mensual) / 100),
  })
}
</script>

<template>
  <div class="v-panel">
    <div class="filtros">
      <div
        class="tipos"
        role="group"
        :aria-label="tv('interestGroup')"
      >
        <button
          v-for="option in ['todos', ...LEAD_INTERESTS] as const"
          :key="option"
          type="button"
          :aria-pressed="interest === option"
          @click="interest = option"
        >
          {{ option === 'todos' ? tv('all') : t(`workspace.ventas.interest.${option}`) }}
        </button>
      </div>
      <div class="der">
        <input
          v-model="search"
          type="search"
          :placeholder="tv('search')"
          :aria-label="tv('search')"
        />
        <button
          type="button"
          class="btn-chico btn-prim"
          :aria-expanded="showNew"
          @click="showNew = !showNew"
        >
          + {{ tv('new') }}
        </button>
      </div>
    </div>

    <BaseCard v-if="showNew">
      <div class="t-head">
        <h2 class="v-titulo">{{ tv('form.title') }}</h2>
        <button
          type="button"
          class="btn-chico btn-link"
          @click="showNew = false"
        >
          {{ tv('close') }}
        </button>
      </div>
      <form
        class="form-grid"
        data-form="lead"
        @submit.prevent="addLead"
      >
        <label class="campo"
          ><span>{{ tv('form.empresa') }}</span>
          <input
            v-model="draft.empresa"
            required
            maxlength="120"
        /></label>
        <label class="campo"
          ><span>{{ tv('form.contacto') }}</span>
          <input
            v-model="draft.contacto"
            maxlength="120"
        /></label>
        <label class="campo"
          ><span>{{ tv('form.correo') }}</span>
          <input
            v-model="draft.correo"
            type="email"
            maxlength="200"
        /></label>
        <label class="campo"
          ><span>{{ tv('form.whatsapp') }}</span>
          <input
            v-model="draft.whatsapp"
            maxlength="40"
        /></label>
        <label class="campo"
          ><span>{{ tv('form.origen') }}</span>
          <select v-model="draft.origen">
            <option
              v-for="origin in LEAD_ORIGINS"
              :key="origin"
              :value="origin"
            >
              {{ t(`workspace.ventas.origin.${origin}`) }}
            </option>
          </select></label
        >
        <label class="campo"
          ><span>{{ tv('form.interes') }}</span>
          <select v-model="draft.interes">
            <option
              v-for="option in LEAD_INTERESTS"
              :key="option"
              :value="option"
            >
              {{ t(`workspace.ventas.interest.${option}`) }}
            </option>
          </select></label
        >
        <fieldset class="ancho checks">
          <legend>{{ tv('form.items') }}</legend>
          <label
            v-for="code in CATALOG_CODES"
            :key="code"
          >
            <input
              v-model="draft.items"
              type="checkbox"
              :value="code"
            />
            <span
              ><b>{{ code }}</b> {{ catalogItem(code)?.nombre }}</span
            >
          </label>
        </fieldset>
        <label class="campo"
          ><span>{{ tv('form.accion') }}</span>
          <input
            v-model="draft.accion"
            maxlength="200"
            :placeholder="tv('form.accionPlaceholder')"
        /></label>
        <label class="campo"
          ><span>{{ tv('form.fecha') }}</span>
          <input
            v-model="draft.fechaAccion"
            type="date"
        /></label>
        <label class="campo ancho"
          ><span>{{ tv('form.notas') }}</span>
          <textarea
            v-model="draft.notas"
            rows="2"
            maxlength="2000"
          />
        </label>
        <div class="ancho">
          <button
            type="submit"
            class="btn-chico btn-prim"
            :disabled="busy === 'nuevo'"
          >
            {{ tv('form.submit') }}
          </button>
        </div>
      </form>
    </BaseCard>

    <p class="suave chico">{{ closeRate }} · {{ tv('hint') }}</p>
    <p
      v-if="notice"
      class="aviso"
      role="status"
    >
      {{ notice }}
    </p>
    <p
      v-if="error"
      class="error"
      role="alert"
    >
      {{ error }}
    </p>

    <div class="kanban">
      <section
        v-for="column in columns"
        :key="column.stage"
        class="columna"
        :class="{ sobre: over === column.stage }"
        :data-etapa="column.stage"
        :aria-label="stageName(column.stage)"
        @dragover.prevent="over = column.stage"
        @dragleave="over = over === column.stage ? null : over"
        @drop.prevent="onDrop($event, column.stage)"
      >
        <div class="col-cab">
          <span class="label">{{ stageName(column.stage) }}</span>
          <span class="cuenta">{{ column.leads.length }}</span>
        </div>
        <span class="dato suave">{{ column.value }}</span>

        <article
          v-for="lead in column.leads"
          :key="lead.id"
          class="tcard"
          :class="[lead.interes, { arrastra: dragging === lead.id }]"
          :data-lead="lead.id"
          draggable="true"
          @dragstart="onDragStart($event, lead)"
          @dragend="dragging = null"
        >
          <div class="tcard-top">
            <b>{{ lead.empresa }}</b>
            <InterestChip :interes="lead.interes" />
          </div>
          <small
            >{{ lead.contacto ? `${lead.contacto} · ` : ''
            }}{{ t(`workspace.ventas.origin.${lead.origen}`) }}</small
          >
          <form
            v-if="picking === lead.id"
            class="elegir"
            data-form="items"
            @submit.prevent="saveItems(lead)"
          >
            <label
              v-for="code in CATALOG_CODES"
              :key="code"
            >
              <input
                v-model="picked"
                type="checkbox"
                :value="code"
              />
              <span
                ><b>{{ code }}</b> {{ catalogItem(code)?.nombre }}</span
              >
            </label>
            <div class="tcard-pie">
              <button
                type="submit"
                class="btn-chico btn-prim"
                :disabled="busy === lead.id"
              >
                {{ tv('card.saveItems') }}
              </button>
              <button
                type="button"
                class="btn-chico btn-link"
                @click="picking = null"
              >
                {{ tv('card.cancelItems') }}
              </button>
            </div>
          </form>
          <span
            v-else
            class="pills"
          >
            <CatalogPill
              v-for="code in lead.items"
              :key="code"
              :code="code"
            />
            <button
              type="button"
              class="btn-chico btn-link"
              data-accion="items"
              @click="startPicking(lead)"
            >
              {{ lead.items.length ? tv('card.editItems') : tv('card.pickItems') }}
            </button>
          </span>
          <!-- Nothing chosen yet (a prospect straight from the site) has no
               value to show: a row of zeros would read as "worth nothing". -->
          <template v-if="lead.items.length || lead.cobrado">
            <span class="valor">{{
              lead.etapa === 'ganado' && lead.cobrado
                ? tv('card.cobrado', { monto: mxn(lead.cobrado) })
                : rango(...leadValue(lead))
            }}</span>
            <small
              v-if="lead.etapa !== 'perdido'"
              class="num"
              >{{ commissionLine(lead) }}</small
            >
          </template>
          <small
            v-if="lead.accion && isOpenStage(lead.etapa)"
            :class="{ tarde: lead.fechaAccion && lead.fechaAccion < today }"
            >{{ lead.accion
            }}{{ lead.fechaAccion ? ` · ${shortDay(lead.fechaAccion)}` : '' }}</small
          >

          <template v-if="lead.etapa === 'ganado'">
            <label class="cierre"
              >{{
                hasMembership(lead) && lead.pago !== 'anual'
                  ? tv('card.amountMonth')
                  : tv('card.amount')
              }}
              <input
                type="number"
                min="0"
                step="500"
                data-campo="cobrado"
                :value="lead.cobrado ?? ''"
                :placeholder="tv('card.amountPlaceholder')"
                :disabled="busy === lead.id"
                @change="setCollected(lead, ($event.target as HTMLInputElement).value)"
            /></label>
            <label
              v-if="hasMembership(lead)"
              class="cierre"
              >{{ tv('card.payment') }}
              <select
                data-campo="pago"
                :value="lead.pago"
                :disabled="busy === lead.id"
                @change="
                  setPayment(lead, ($event.target as HTMLSelectElement).value as Lead['pago'])
                "
              >
                <option value="mensual">
                  {{ tv('card.payMonthly', { pct: scheme.mensual }) }}
                </option>
                <option value="anual">{{ tv('card.payAnnual', { pct: scheme.anual }) }}</option>
              </select></label
            >
          </template>

          <div class="tcard-pie">
            <select
              data-campo="etapa"
              :value="lead.etapa"
              :aria-label="tv('card.stageAria', { empresa: lead.empresa })"
              :disabled="busy === lead.id"
              @change="moveTo(lead, ($event.target as HTMLSelectElement).value as LeadStage)"
            >
              <option
                v-for="stage in LEAD_STAGES"
                :key="stage"
                :value="stage"
              >
                {{ stageName(stage) }}
              </option>
            </select>
            <select
              data-campo="interes"
              :value="lead.interes"
              :aria-label="tv('card.interestAria', { empresa: lead.empresa })"
              :disabled="busy === lead.id"
              @change="
                patch(lead, {
                  interes: ($event.target as HTMLSelectElement).value as LeadInterest,
                })
              "
            >
              <option
                v-for="option in LEAD_INTERESTS"
                :key="option"
                :value="option"
              >
                {{ t(`workspace.ventas.interest.${option}`) }}
              </option>
            </select>
          </div>
          <div class="tcard-pie">
            <button
              v-if="lead.brief"
              type="button"
              class="btn-chico btn-link"
              @click="emit('brief', lead.id)"
            >
              {{ tv('card.seeBrief') }}
            </button>
            <span
              v-else
              class="suave chico"
              >{{ tv('card.noBrief') }}</span
            >
            <button
              v-if="canSchedule && isOpenStage(lead.etapa)"
              type="button"
              class="btn-chico"
              @click="emit('schedule', lead.id)"
            >
              {{ tv('card.schedule') }}
            </button>
            <StatusChip
              v-else-if="lead.clienteId"
              variant="curso"
              >{{ tv('card.hasPortal') }}</StatusChip
            >
            <button
              v-else-if="canConvert && lead.etapa === 'ganado' && converting !== lead.id"
              type="button"
              class="btn-chico"
              data-accion="convertir"
              @click="startConvert(lead)"
            >
              {{ tv('card.convert') }}
            </button>
          </div>

          <form
            v-if="converting === lead.id"
            class="convertir"
            data-form="convertir"
            @submit.prevent="convert(lead)"
          >
            <b>{{ tv('convert.title', { empresa: lead.empresa }) }}</b>
            <p class="suave chico">{{ tv('convert.note') }}</p>
            <label class="cierre"
              >{{ tv('convert.correo') }}
              <input
                v-model="account.correo"
                type="email"
                required
            /></label>
            <label class="cierre"
              >{{ tv('convert.iniciales') }}
              <input
                v-model="account.iniciales"
                required
                maxlength="3"
            /></label>
            <label class="cierre"
              >{{ tv('convert.tipo') }}
              <input
                v-model="account.tipo"
                required
                maxlength="80"
            /></label>
            <label class="cierre"
              >{{ tv('convert.linea') }}
              <input
                v-model.number="account.linea"
                type="number"
                min="1"
                step="1"
                required
            /></label>
            <div class="tcard-pie">
              <button
                type="submit"
                class="btn-chico btn-prim"
                :disabled="busy === lead.id"
              >
                {{ tv('convert.submit') }}
              </button>
              <button
                type="button"
                class="btn-chico btn-link"
                @click="converting = null"
              >
                {{ tv('convert.cancel') }}
              </button>
            </div>
          </form>
        </article>
      </section>
    </div>
  </div>
</template>

<style scoped>
.filtros {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}
.tipos {
  display: inline-flex;
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  overflow: hidden;
}
.tipos button {
  border: 0;
  background: var(--ws-paper);
  color: var(--ws-ink);
  font: inherit;
  font-size: 13px;
  padding: 0 14px;
  min-height: 34px;
  cursor: pointer;
}
.tipos button[aria-pressed='true'] {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.der {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}
.der input {
  min-width: 200px;
  height: 36px;
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  padding: 0 12px;
  font: inherit;
  font-size: 14px;
  background: var(--ws-paper);
  color: var(--ws-ink);
}
.checks {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 8px;
  border: 0;
  padding: 0;
  margin: 0;
}
.checks legend {
  font-size: 13px;
  font-weight: 600;
  padding: 0;
  margin-bottom: 6px;
}
.checks label {
  display: flex;
  gap: 8px;
  align-items: baseline;
  font-size: 13.5px;
  padding: 8px 10px;
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  cursor: pointer;
}
.checks input {
  accent-color: var(--ws-ink);
  flex: none;
}
.kanban {
  max-width: 100%;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(250px, 1fr);
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 8px;
}
.columna {
  background: var(--ws-sheet);
  border-radius: 12px;
  padding: 10px;
  display: grid;
  gap: 8px;
  align-content: start;
  min-height: 220px;
  border: 2px dashed transparent;
  transition: border-color 0.2s;
}
.columna.sobre {
  border-color: var(--ws-ink);
}
.col-cab {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.cuenta {
  font: 600 12px var(--font-primary);
  background: var(--ws-paper);
  border-radius: 999px;
  padding: 3px 9px;
}
.tcard {
  background: var(--ws-paper);
  border: 1px solid var(--ws-hairline);
  border-left: 5px solid var(--ws-naranja);
  border-radius: 10px;
  padding: 10px;
  display: grid;
  gap: 6px;
  font-size: 13.5px;
  min-width: 0;
  cursor: grab;
}
.tcard.caliente {
  border-left-color: var(--ws-rojo);
}
.tcard.frio {
  border-left-color: var(--ws-aqua);
}
.tcard.arrastra {
  opacity: 0.4;
}
.tcard b {
  font-weight: 600;
  font-size: 14px;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
.tcard small {
  color: var(--ws-gray);
  font-size: 12px;
}
.tcard small.tarde {
  color: var(--ws-rojo);
  font-weight: 600;
}
.tcard-top,
.tcard-pie {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
}
.tcard-top {
  align-items: flex-start;
}
.tcard-pie {
  flex-wrap: wrap;
}
.tcard-pie select {
  border: 0;
  border-radius: 6px;
  padding: 4px 6px;
  font: 600 12px var(--font-primary);
  background: var(--ws-sheet);
  color: var(--ws-ink);
  max-width: 100%;
}
.pills {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  align-items: center;
}
.pills .btn-chico {
  min-height: 0;
  font-size: 12px;
}
.elegir {
  display: grid;
  gap: 4px;
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  padding: 8px;
}
.elegir label {
  display: flex;
  gap: 6px;
  align-items: baseline;
  font-size: 12.5px;
  cursor: pointer;
}
.elegir input {
  accent-color: var(--ws-ink);
  flex: none;
}
.valor {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.cierre {
  display: grid;
  gap: 4px;
  font-size: 12px;
  color: var(--ws-gray);
}
.cierre input,
.cierre select {
  border: 1px solid var(--ws-hairline);
  border-radius: 6px;
  padding: 6px 8px;
  font: inherit;
  font-size: 13.5px;
  color: var(--ws-ink);
  background: var(--ws-paper);
  min-width: 0;
}
.convertir {
  display: grid;
  gap: 8px;
  border-top: 1px solid var(--ws-hairline);
  padding-top: 8px;
}
.convertir p {
  margin: 0;
}
</style>
